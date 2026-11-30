/**
 * Fabrique les schémas récapitulatifs des leçons (images fixes, même charte que les vidéos).
 *
 *   pnpm schema:render                 tous les schémas modifiés depuis leur dernier rendu
 *   pnpm schema:render <fichier.html>… seulement ceux-là
 *     --force                          refait tout
 *
 * Source : content/cours/<NN-cours>/schemas/<nom>.html (briques de la charte, voir README.md).
 * Sortie : apps/web/public/schemas/<cours>/<nom>.png (2x), à placer en fin de leçon avec
 *   <Schema src="/schemas/<cours>/<nom>.png" alt="…" />
 * Toile : 1280×720 par défaut ; une première ligne `<!-- 1280x800 -->` la change.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const KIT = path.join(import.meta.dirname, "kit");
const COURSES = path.join(ROOT, "content/cours");

const { values, positionals } = parseArgs({ allowPositionals: true, options: { force: { type: "boolean", default: false } } });

const all = fs
  .readdirSync(COURSES)
  .flatMap((c) => {
    const dir = path.join(COURSES, c, "schemas");
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => path.join(dir, f)) : [];
  });
const sources = positionals.length ? positionals.map((p) => path.resolve(p)) : all;

const kit = (file: string) => fs.readFileSync(path.join(KIT, file), "utf8");
const kitTime = Math.max(...[path.join(KIT, "style.css"), ...fs.readdirSync(path.join(KIT, "parts")).map((f) => path.join(KIT, "parts", f))].map((f) => fs.statSync(f).mtimeMs));

const jobs = sources.map((src) => {
  const course = path.basename(path.dirname(path.dirname(src))).replace(/^\d+-/, "");
  const out = path.join(ROOT, "apps/web/public/schemas", course, `${path.basename(src, ".html")}.png`);
  return { src, out, url: `/schemas/${course}/${path.basename(out)}` };
});
const todo = jobs.filter((j) => values.force || positionals.length || !fs.existsSync(j.out) || fs.statSync(j.out).mtimeMs < Math.max(kitTime, fs.statSync(j.src).mtimeMs));
if (!todo.length) {
  console.log(`${jobs.length} schéma(s), tous à jour`);
  process.exit(0);
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = 0;
try {
  await Promise.all(
    todo.map(async ({ src, out, url }) => {
      const source = fs.readFileSync(src, "utf8");
      const [, w = "1280", h = "720"] = source.match(/^\s*<!--\s*(\d+)x(\d+)\s*-->/) ?? [];
      const body = source.replace(/<!--\s*@([\w-]+)\s*-->/g, (_, part: string) => kit(`parts/${part}.html`));
      const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=block">
<style>${kit("style.css")}
html, body { width: ${w}px; height: ${h}px; }
#sheet { position: relative; width: ${w}px; height: ${h}px; overflow: hidden;
  background-image: radial-gradient(circle, #1a1f26 1.2px, transparent 1.3px); background-size: 32px 32px; background-position: 16px 16px; }
#sheet .links { width: ${w}px; height: ${h}px; }
/* Emplacements des schémas réutilisables : cachés, sauf ceux que le schéma affiche (style local). */
[data-slot] { visibility: hidden; }
</style></head><body><div id="sheet">${body}</div></body></html>`;
      const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 2 });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      try {
        await page.setContent(html, { waitUntil: "networkidle" });
        // fonts.ready peut se résoudre avant qu'une graisse soit chargée (texte invisible : display=block).
        await page.evaluate(() => Promise.all(["400", "500", "600"].flatMap((w) => [document.fonts.load(`${w} 20px Geist`), document.fonts.load(`${w} 20px "Geist Mono"`)])));
        await page.evaluate(() => document.fonts.ready);
        // Débordement : une brique qui dépasse de la toile est presque toujours une erreur de placement.
        const overflow = await page.evaluate(([W, H]) => {
          const bad: string[] = [];
          document.querySelectorAll("#sheet > *:not(svg)").forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width && (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1)) bad.push(el.id || el.className || el.tagName);
          });
          return bad;
        }, [Number(w), Number(h)]);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        await page.screenshot({ path: out, clip: { x: 0, y: 0, width: Number(w), height: Number(h) } });
        if (errors.length) throw new Error(errors[0]);
        console.log(`${url}${overflow.length ? `  ⚠ dépasse de la toile : ${overflow.join(", ")}` : ""}`);
      } catch (e) {
        failed++;
        console.error(`${path.relative(ROOT, src)} : ${(e as Error).message}`);
      } finally {
        await page.close();
      }
    }),
  );
} finally {
  await browser.close();
}
if (failed) process.exit(1);
