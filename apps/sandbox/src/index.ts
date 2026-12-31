import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { config } from "./config.ts";
import { defaultNode, getLab } from "./labs.ts";
import { docker } from "./docker.ts";
import { dashboardProxy } from "./dashboard.ts";
import { editorProxy } from "./editor.ts";
import { HttpError } from "./errors.ts";
import { ensureImages, ENVIRONMENTS, sessions } from "./sessions.ts";
import { BrowseError, errorPage, fetchInCluster, listNodePorts, matchService, parseTarget, proxyPath, rewriteHtml } from "./web.ts";
import { attachTerminal } from "./terminal.ts";
import { environmentSnapshot } from "./snapshot.ts";

const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? "info" } });

// Corps JSON vide accepté (DELETE, POST sans données) : Fastify le refuse par défaut.
app.addContentTypeParser("application/json", { parseAs: "string" }, (_req, body, done) => {
  if (!body) return done(null, undefined);
  try {
    done(null, JSON.parse(body as string));
  } catch {
    done(new HttpError(400, "JSON invalide."), undefined);
  }
});

await app.register(cors, { origin: config.allowedOrigins, methods: ["GET", "POST", "PUT", "DELETE"] });
await app.register(websocket);

app.setErrorHandler((error, _req, reply) => {
  const err = error as Error & { statusCode?: number };
  const status = err instanceof HttpError ? err.statusCode : (err.statusCode ?? 500);
  if (status >= 500) app.log.error(err);
  reply.status(status).send({ error: err.message });
});

app.get("/health", async () => {
  const dockerOk = await docker.ping().then(() => true, () => false);
  return { ok: dockerOk, docker: dockerOk, sessions: sessions.list().length };
});

app.get("/sessions", async () => sessions.list());

app.post<{ Body: { labId?: string } }>("/sessions", async (req, reply) => {
  const labId = req.body?.labId;
  if (typeof labId !== "string") throw new HttpError(400, "`labId` requis.");
  const session = await sessions.create(labId);
  reply.status(201);
  return sessions.toPublic(session);
});

app.get<{ Params: { id: string } }>("/sessions/:id", async (req) => sessions.toPublic(sessions.get(req.params.id)));

// Signe de vie de la page du lab (toutes les 20 s) : sans lui, le lab est détruit (config.leaseMs).
app.post<{ Params: { id: string } }>("/sessions/:id/heartbeat", async (req, reply) => {
  sessions.heartbeat(req.params.id);
  reply.status(204);
});

// La page part : envoyé par navigator.sendBeacon (fermeture d'onglet) ou fetch keepalive (navigation).
// Requête « simple » (POST text/plain, sans en-tête particulier) : pas de pré-vol CORS.
app.post<{ Params: { id: string } }>("/sessions/:id/release", async (req, reply) => {
  sessions.release(req.params.id);
  reply.status(204);
});

app.delete<{ Params: { id: string } }>("/sessions/:id", async (req, reply) => {
  await sessions.destroy(req.params.id);
  reply.status(204);
});

app.post<{ Params: { id: string; index: string }; Body: { answer?: string } | undefined }>("/sessions/:id/tasks/:index/check", async (req) => {
  const index = Number(req.params.index);
  if (!Number.isInteger(index) || index < 0) throw new HttpError(400, "Index de question invalide.");
  const answer = typeof req.body?.answer === "string" ? req.body.answer.slice(0, 500) : undefined;
  return sessions.checkTask(req.params.id, index, answer);
});

// --- Onglet « Navigateur » : applis exposées en NodePort dans le cluster ---
app.get<{ Params: { id: string } }>("/sessions/:id/services", async (req) => listNodePorts(sessions.workspaceOf(req.params.id)));

// Instantané en lecture seule de l'environnement (commandes fixes), lu par l'assistant IA.
app.get<{ Params: { id: string } }>("/sessions/:id/snapshot", async (req) =>
  environmentSnapshot(sessions.workspaceOf(req.params.id), getLab(sessions.get(req.params.id).labId)?.environment ?? "kubernetes"),
);

// Navigateur du poste : /sessions/<id>/browse/<http|https>/<hôte[:port]>/<chemin>
app.get<{ Params: { id: string; scheme: string; authority: string } }>("/sessions/:id/browse/:scheme/:authority", async (req, reply) => {
  const t = parseTarget(req.params.scheme, req.params.authority);
  reply.redirect(`/sessions/${req.params.id}/browse/${t.scheme}/${t.authority}/`);
});

app.get<{ Params: { id: string; scheme: string; authority: string; "*": string } }>("/sessions/:id/browse/:scheme/:authority/*", async (req, reply) => {
  const t = parseTarget(req.params.scheme, req.params.authority);
  const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
  const target = `${t.scheme}://${t.authority}/${req.params["*"] ?? ""}${query}`;
  const workspace = sessions.workspaceOf(req.params.id);
  // La page s'affiche dans une iframe isolée de l'app (origine opaque).
  reply.header("content-security-policy", "sandbox allow-scripts allow-forms; frame-ancestors " + config.allowedOrigins.join(" "));
  reply.header("cache-control", "no-store");

  let res;
  try {
    res = await fetchInCluster(workspace, target);
  } catch (error) {
    if (!(error instanceof BrowseError)) throw error;
    // Adresse interne d'un Service exposé en NodePort : on propose la bonne adresse.
    const port = Number(t.authority.split(":")[1] ?? (t.scheme === "https" ? 443 : 80));
    const svc = matchService(t, port, await listNodePorts(workspace).catch(() => []));
    const lab = getLab(sessions.get(req.params.id).labId);
    const node = lab ? defaultNode(lab) : "controlplane";
    const suggestion = svc && { service: svc.name, url: `http://${node}:${svc.nodePort}`, href: `/sessions/${req.params.id}/browse/http/${node}:${svc.nodePort}/` };
    return reply.status(502).type("text/html; charset=utf-8").send(errorPage(target, t, error, node, suggestion));
  }
  if (res.location && res.status >= 300 && res.status < 400) {
    // Les redirections restent dans le navigateur du poste.
    const loc = new URL(res.location, target);
    if (loc.protocol === "http:" || loc.protocol === "https:") reply.header("location", proxyPath(req.params.id, loc));
  }
  if (/text\/html/i.test(res.contentType)) {
    return reply.status(res.status).type(res.contentType).send(rewriteHtml(res.body.toString("utf-8"), req.params.id, t));
  }
  reply.status(res.status).type(res.contentType).send(res.body);
});

app.get<{ Params: { id: string }; Querystring: { node?: string } }>("/sessions/:id/terminal", { websocket: true }, (socket, req) => {
  // Le navigateur envoie toujours l'en-tête Origin sur une connexion WebSocket.
  if (!config.allowedOrigins.includes(req.headers.origin ?? "")) {
    socket.close(4403, "Origine non autorisée");
    return;
  }
  attachTerminal(socket, req.params.id, req.query.node).catch((err) => {
    app.log.error(err);
    socket.close(1011, "Impossible d'ouvrir le terminal");
  });
});

if (config.editorProxy) await app.register(editorProxy);
await app.register(dashboardProxy);

try {
  await docker.ping();
  await sessions.adopt();
} catch (err) {
  app.log.error(`Docker est injoignable : ${(err as Error).message}. Les labs ne pourront pas démarrer.`);
}

const reaper = setInterval(() => {
  void sessions.reap().catch((e) => app.log.error(e));
  void sessions.keepReserve().catch((e) => app.log.error(e));
}, 30_000);

// Redémarrage par `node --watch` (dev, à chaque modification du code) : SIGTERM, et la variable
// WATCH_REPORT_DEPENDENCIES posée par node --watch. Seul ce cas garde les labs (repris au démarrage,
// avec un bail : la page doit se manifester). Tout autre arrêt (Ctrl+C, docker stop…) détruit les labs.
const watchRestart = (signal: NodeJS.Signals) => signal === "SIGTERM" && !!process.env.WATCH_REPORT_DEPENDENCIES;

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    clearInterval(reaper);
    if (!watchRestart(signal)) {
      const n = sessions.list().length;
      if (n) console.info(`arrêt du service : ${n} lab(s) détruit(s)`);
      await sessions.destroyAll().catch(() => {});
    }
    await app.close();
    process.exit(0);
  });
}

await app.listen({ port: config.port, host: config.host });

// En arrière-plan : un lab ouvert entre-temps attend la même préparation, sans la refaire.
void sessions.keepReserve();
if (config.prepareImages) {
  for (const env of ENVIRONMENTS) {
    const start = Date.now();
    await ensureImages(env).then(
      () => console.info(`images ${env} prêtes en ${Math.round((Date.now() - start) / 1000)} s`),
      (err) => app.log.error(`Images ${env} non préparées : ${(err as Error).message}. Nouvel essai au premier lab.`),
    );
  }
}
