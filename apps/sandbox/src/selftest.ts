/**
 * Auto-test des labs : monte le vrai environnement, joue chaque question comme un
 * apprenant et vérifie que le lab est faisable.
 *
 *   pnpm lab:test                 tous les labs (hors playgrounds)
 *   pnpm lab:test k8s-premier-pod un ou plusieurs labs
 *   pnpm lab:test --keep …        garde le cluster en cas d'échec (pour déboguer)
 *
 * Pour chaque question :
 * - tâche   : le check doit échouer avant (sinon il ne vérifie rien), puis passer
 *             après la solution (on réessaie quelques minutes, le temps qu'un Pod démarre ou qu'une règle Wazuh passe) ;
 * - QCM     : la bonne réponse doit figurer parmi les options ; elle est acceptée,
 *             une autre option est refusée ;
 * - réponse : la bonne réponse est non vide et acceptée, une réponse fausse est refusée.
 *
 * La solution jouée est `solve` si présent, sinon `solution`. Une solution
 * interactive (kubectl edit, -w, vim…) demande un champ `solve`.
 */
import { setTimeout as sleep } from "node:timers/promises";
import { runScript } from "./docker.ts";
import { getLab, listLabIds, type LabDefinition, type LabTask } from "./labs.ts";
import { normalize, sessions } from "./sessions.ts";

const args = process.argv.slice(2);
const keep = args.includes("--keep");
const ids = args.filter((a) => !a.startsWith("--"));

const c = {
  ok: (s: string) => `\x1b[32m${s}\x1b[0m`,
  ko: (s: string) => `\x1b[31m${s}\x1b[0m`,
  warn: (s: string) => `\x1b[33m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
};

const INTERACTIVE = /(^|\s)(-w|--watch)(\s|$)|\bkubectl\s+edit\b|(^|[\s;&|])(vi|vim|nano|less|top)(\s|$)/m;
/** Temps laissé à un check pour passer : un Pod qui démarre ; avec Wazuh, un détecteur qui tourne toutes les 2 min. */
const CHECK_RETRY_MS: Record<LabDefinition["environment"], number> = { kubernetes: 120_000, wazuh: 240_000 };
const READY_MS: Record<LabDefinition["environment"], number> = { kubernetes: 240_000, wazuh: 420_000 };

type Outcome = { status: "ok" | "warn" | "fail"; detail?: string; output?: string };

const indent = (text: string) =>
  text
    .trim()
    .split("\n")
    .slice(-6)
    .map((l) => `       ${c.dim(l)}`)
    .join("\n");

async function waitReady(id: string, timeoutMs: number) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const s = sessions.get(id);
    if (s.status === "ready") return;
    if (s.status === "error") throw new Error(s.error ?? "échec du provisionnement");
    if (Date.now() > deadline) throw new Error(`environnement pas prêt après ${timeoutMs / 60_000} min`);
    await sleep(1000);
  }
}

async function testTask(sessionId: string, workspace: string, task: LabTask, index: number, retryMs: number): Promise<Outcome> {
  const run = (script: string, timeoutMs = 30_000) => runScript(workspace, script, { timeoutMs });

  const script = task.solve ?? task.solution;
  const warnings: string[] = [];

  // Pour une tâche, le check ne doit pas déjà passer avant toute action.
  if (task.type === "task" && (await run(task.check)).exitCode === 0) {
    warnings.push("le check passe déjà avant la solution : il ne vérifie peut-être rien");
  }

  if (!script) {
    if (task.type === "task") return { status: "fail", detail: "ni `solve` ni `solution` : impossible de résoudre la tâche" };
    warnings.push("pas de `solution` à montrer à l'apprenant");
  } else if (!task.solve && INTERACTIVE.test(script)) {
    if (task.type === "task") return { status: "fail", detail: "solution interactive : ajoute un champ `solve` non interactif" };
  } else {
    const res = await run(script, 90_000);
    if (res.exitCode !== 0) {
      const msg = `la solution échoue (code ${res.exitCode})`;
      if (task.type === "task") return { status: "fail", detail: msg, output: res.stderr || res.stdout };
      warnings.push(msg);
    }
  }

  if (task.type === "task") {
    const deadline = Date.now() + retryMs;
    let last;
    do {
      last = await run(task.check);
      if (last.exitCode === 0) break;
      await sleep(3000);
    } while (Date.now() < deadline);
    if (last.exitCode !== 0) return { status: "fail", detail: `le check échoue encore après ${retryMs / 1000} s`, output: last.stderr || last.stdout };
    // Le service doit lui aussi valider la tâche (même chemin que le bouton « Vérifier »).
    const { passed } = await sessions.checkTask(sessionId, index);
    if (!passed) return { status: "fail", detail: "le service refuse la tâche alors que le check passe" };
  } else {
    let expected = task.answer;
    if (task.answerCmd) {
      const res = await run(task.answerCmd);
      if (res.exitCode !== 0) return { status: "fail", detail: "`answer_cmd` échoue", output: res.stderr || res.stdout };
      expected = res.stdout.trim();
    }
    if (!expected) return { status: "fail", detail: "la bonne réponse est vide" };

    let wrong = "réponse-volontairement-fausse";
    if (task.type === "choice") {
      const match = task.options.find((o) => normalize(o) === normalize(expected!));
      if (!match) return { status: "fail", detail: `la bonne réponse « ${expected} » ne figure pas parmi les options` };
      wrong = task.options.find((o) => normalize(o) !== normalize(expected!))!;
    }
    if (!(await sessions.checkTask(sessionId, index, expected)).passed) return { status: "fail", detail: `« ${expected} » est refusée` };
    if ((await sessions.checkTask(sessionId, index, wrong)).passed) return { status: "fail", detail: `une réponse fausse (« ${wrong} ») est acceptée` };
    warnings.unshift(`réponse : ${expected}`);
    return { status: warnings.length > 1 ? "warn" : "ok", detail: warnings.join(" · ") };
  }

  return warnings.length ? { status: "warn", detail: warnings.join(" · ") } : { status: "ok" };
}

async function testLab(lab: LabDefinition) {
  console.log(`\n${c.bold(lab.id)} ${c.dim(`· ${lab.title}`)}`);
  const started = Date.now();
  const session = await sessions.create(lab.id);
  let failed = false;
  try {
    await waitReady(session.id, READY_MS[lab.environment]);
    console.log(c.dim(`  environnement prêt en ${Math.round((Date.now() - started) / 1000)} s`));
    const workspace = sessions.workspaceOf(session.id);

    for (const [i, task] of lab.tasks.entries()) {
      const t0 = Date.now();
      const r = await testTask(session.id, workspace, task, i, CHECK_RETRY_MS[lab.environment]);
      const mark = r.status === "ok" ? c.ok("✓") : r.status === "warn" ? c.warn("!") : c.ko("✗");
      const secs = c.dim(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
      console.log(`  ${mark} ${String(i + 1).padStart(2)} ${c.dim(task.type.padEnd(6))} ${task.title} ${secs}`);
      if (r.detail) console.log(`       ${r.status === "fail" ? c.ko(r.detail) : r.status === "warn" ? c.warn(r.detail) : c.dim(r.detail)}`);
      if (r.output) console.log(indent(r.output));
      if (r.status === "fail") failed = true;
    }
  } catch (e) {
    failed = true;
    console.log(`  ${c.ko("✗")} ${c.ko((e as Error).message)}`);
  } finally {
    if (failed && keep) console.log(c.warn(`  cluster gardé : session ${session.id} (docker ps --filter label=cursus.sandbox.session=${session.id})`));
    else await sessions.destroy(session.id);
  }
  return !failed;
}

const targets = (ids.length ? ids : listLabIds()).map((id) => {
  let lab;
  try {
    lab = getLab(id);
  } catch (e) {
    console.error(c.ko(`Lab illisible : ${(e as Error).message} (voir pnpm content:check)`));
    process.exit(2);
  }
  if (!lab) {
    console.error(c.ko(`Lab inconnu : ${id}`));
    process.exit(2);
  }
  return lab;
});
const labs = targets.filter((l) => !l.playground);
if (!labs.length) {
  console.log("Aucun lab à tester (les playgrounds n'ont pas de questions).");
  process.exit(0);
}

process.on("SIGINT", async () => {
  console.log(c.warn("\nInterrompu : suppression des clusters…"));
  for (const s of sessions.list()) await sessions.destroy(s.id);
  process.exit(130);
});

let ok = 0;
for (const lab of labs) if (await testLab(lab)) ok++;
const summary = `${ok}/${labs.length} lab${labs.length > 1 ? "s" : ""} faisable${labs.length > 1 ? "s" : ""}`;
console.log(`\n${ok === labs.length ? c.ok(summary) : c.ko(summary)}`);
process.exit(ok === labs.length ? 0 : 1);
