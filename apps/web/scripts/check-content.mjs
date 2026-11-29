/**
 * Vérification du contenu (sans cluster) : pnpm content:check
 *
 * 1. Structure, fiches, en-têtes, quiz.yaml et lab.yaml : paquet @cursus/content
 *    (la même lecture que le site et le service des labs).
 * 2. MDX : chaque étape doit compiler, avec des composants connus et des attributs valides.
 *
 * Code de sortie 1 s'il y a au moins une erreur. Pour jouer les labs sur un vrai
 * cluster : pnpm lab:test.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";

const here = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = process.env.CONTENT_DIR ?? path.resolve(here, "..", "..", "..", "content");
const { checkContent } = await import("@cursus/content");

/** Composants MDX disponibles (voir src/components/mdx/index.tsx et callout.tsx). */
const COMPONENTS = new Set(["Encadre", "Video", "Schema", "Etapes", "Etape"]);
const CALLOUTS = ["info", "astuce", "attention", "danger"];
const REMOVED = { QCM: "un quiz est une étape (dossier avec quiz.yaml)", Lab: "un lab est une étape (dossier avec lab.yaml)" };

const PUBLIC = path.resolve(CONTENT, "..", "apps", "web", "public");
/** Un fichier local (/videos/…, /schemas/…) doit exister dans apps/web/public. */
const missingPublic = (src) => typeof src === "string" && src.startsWith("/") && !fs.existsSync(path.join(PUBLIC, src));

const report = checkContent(CONTENT);
const { errors, warnings } = report;
const rel = (f) => path.relative(CONTENT, f);

function walk(node, fn) {
  fn(node);
  for (const child of node.children ?? []) walk(child, fn);
}

async function checkMdx(lesson) {
  const file = lesson.file;
  const source = fs.readFileSync(file, "utf-8");
  for (const v of lesson.videos) if (missingPublic(v)) errors.push(`${rel(file)} : vidéo introuvable ${v} (pnpm video:render)`);
  const { content } = matter(source);
  // Les positions du MDX partent du corps : on ajoute les lignes de l'en-tête.
  const offset = source.slice(0, source.length - content.length).split("\n").length - 1;
  const collect = () => (tree) =>
    walk(tree, (node) => {
      if (node.type !== "mdxJsxFlowElement" && node.type !== "mdxJsxTextElement") return;
      const name = node.name;
      if (!name || !/^[A-Z]/.test(name)) return;
      const where = `${rel(file)} : ligne ${(node.position?.start.line ?? 0) + offset}`;
      if (REMOVED[name]) return errors.push(`${where} : <${name}> n'existe plus, ${REMOVED[name]}`);
      if (!COMPONENTS.has(name)) return errors.push(`${where} : composant inconnu <${name}> (${[...COMPONENTS].join(", ")})`);
      if (name === "Video" || name === "Schema") {
        const src = node.attributes.find((a) => a.name === "src")?.value;
        if (name === "Schema" && typeof src !== "string") errors.push(`${where} : <Schema> sans src`);
        if (name === "Schema" && !node.attributes.some((a) => a.name === "alt")) errors.push(`${where} : <Schema> sans alt`);
        if (missingPublic(src)) errors.push(`${where} : fichier introuvable ${src} (pnpm ${name === "Schema" ? "schema" : "video"}:render)`);
      }
      if (name === "Encadre") {
        const type = node.attributes.find((a) => a.name === "type")?.value;
        if (typeof type === "string" && !CALLOUTS.includes(type)) errors.push(`${where} : <Encadre type="${type}"> inconnu (${CALLOUTS.join(", ")})`);
      }
    });
  try {
    await compile(content, { remarkPlugins: [remarkGfm, collect] });
  } catch (e) {
    errors.push(`${rel(file)} : MDX invalide : ${e.reason ?? e.message}${e.line ? ` (ligne ${e.line + offset})` : ""}`);
  }
}

if (report.catalog) await Promise.all(report.catalog.lessons.map((l) => checkMdx(l)));

for (const w of warnings) console.log(`\x1b[33m!\x1b[0m ${w}`);
for (const e of errors.sort()) console.log(`\x1b[31m✗\x1b[0m ${e}`);
const s = report.stats;
const summary = `${s.tracks} cours, ${s.lessons} étapes (${s.labs} labs, ${s.quizzes} quiz), ${s.playgrounds} playgrounds · ${errors.length} erreur(s), ${warnings.length} avertissement(s)`;
console.log(errors.length ? `\x1b[31m${summary}\x1b[0m` : `\x1b[32m✓ ${summary}\x1b[0m`);
process.exit(errors.length ? 1 : 0);
