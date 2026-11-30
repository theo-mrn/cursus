/**
 * Fabrique une vidéo de cours, muette (charte et repères : packages/video/README.md).
 *
 *   pnpm video:render <dossier vidéo>     vidéo finale → apps/web/public/videos/<cours>/<nom>.mp4 (+ .jpg)
 *     --draft                             brouillon rapide 960×540 → packages/video/.cache/drafts/
 *     --frame 42.5                        une seule image à cet instant (même capture que la vidéo)
 *     --workers 6  --fps 30
 *
 * Pas de voix : la phrase de chaque réplique s'affiche en bas de l'image, et reste le temps
 * de la lire (ou `hold:` secondes), au moins jusqu'à la fin de ses animations. Pour aller vite,
 * seules les images où quelque chose bouge sont dessinées (les autres réutilisent la
 * précédente), et plusieurs onglets Chrome dessinent chacun une tranche de la vidéo,
 * assemblées ensuite sans réencodage.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser } from "playwright-core";
import YAML from "yaml";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const KIT = path.join(import.meta.dirname, "kit");
const CACHE = path.join(import.meta.dirname, "..", ".cache");

// Rythme : temps de lecture d'une réplique = READ_BASE + READ_PER_WORD × mots (≈ 2,8 mots/s)
const READ_BASE = 1.2;
const READ_PER_WORD = 0.36;
const READ_MIN = 3;
const AFTER_CUES = 0.6; // la réplique dure au moins jusqu'à la fin de ses animations, plus ce délai
const LEAD_IN = 0.6;
const PAUSE = 0.3;
const SCENE_GAP = 0.6;
const TAIL = 2.5;
// Animations (transmises à motion.js)
const FADE = 0.5;
const TITLE_FADE = 0.45;
const CAPTION_FADE = 0.3;
const FLOW_DUR = 1.1;
const FLOW_TAIL = 1.15; // le paquet s'efface pendant 15 % de sa durée après l'arrivée
const TYPE_CPS = 28;

interface Flow { path: string; at?: number; dur?: number; reverse?: boolean }
interface Typing { id: string; text: string; before?: string; cps?: number; at?: number }
interface Cues {
  title?: string;
  show?: string[];
  hide?: string[];
  focus?: string[];
  flow?: Flow[];
  set?: { id: string; text: string; at?: number }[];
  cls?: { id: string; add?: string; remove?: string; at?: number }[];
  type?: Typing[];
}
interface Beat extends Cues { text: string; hold?: number }
interface Scene extends Cues { beats: Beat[] }
interface VideoFile { kicker: string; poster?: number; scenes: Scene[] }
type TimedEvent = Cues & { t: number; caption?: string };

const CUE_KEYS = ["title", "show", "hide", "focus", "flow", "set", "cls", "type"] as const;
function cuesOf(x: Cues): Cues {
  const cues: Cues = Object.fromEntries(CUE_KEYS.filter((k) => x[k] !== undefined).map((k) => [k, x[k]]));
  cues.flow = cues.flow?.map((f) => ({ dur: FLOW_DUR, ...f }));
  cues.type = cues.type?.map((ty) => ({ cps: TYPE_CPS, ...ty }));
  return cues;
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    frame: { type: "string" },
    draft: { type: "boolean", default: false },
    fps: { type: "string", default: "30" },
    workers: { type: "string", default: String(Math.max(2, Math.min(6, os.availableParallelism() - 2))) },
  },
});
const videoDir = path.resolve(positionals[0] ?? "");
if (!fs.existsSync(path.join(videoDir, "video.yaml"))) {
  console.error("usage : pnpm video:render <dossier contenant video.yaml> [--draft] [--frame <s>]");
  process.exit(1);
}

const started = Date.now();
const elapsed = () => `${((Date.now() - started) / 1000).toFixed(1)} s`;
const spec = YAML.parse(fs.readFileSync(path.join(videoDir, "video.yaml"), "utf8")) as VideoFile;
const name = path.basename(videoDir);
const course = path.basename(path.dirname(path.dirname(videoDir))).replace(/^\d+-/, "");
const fps = Number(values.fps);
const draft = values.draft;
const outDir = draft ? path.join(CACHE, "drafts") : path.join(ROOT, "apps/web/public/videos", course);
const workDir = path.join(CACHE, "work", name);

// ---- 1. Le minutage : chaque réplique reste à l'écran le temps de la lire.
const at = (base: number, x: { at?: number }) => base + (x.at ?? 0);
/** Fin de la dernière animation d'un ensemble de repères, relative à leur début. */
function cuesEnd(c: Cues) {
  return Math.max(
    c.show || c.hide || c.focus ? FADE : 0,
    ...(c.set ?? []).map((x) => at(0, x)),
    ...(c.cls ?? []).map((x) => at(0, x)),
    ...(c.flow ?? []).map((f) => at(0, f) + f.dur! * FLOW_TAIL),
    ...(c.type ?? []).map((ty) => at(0, ty) + (ty.text.length + 1) / ty.cps!),
  );
}
const readTime = (text: string) => Math.max(READ_MIN, READ_BASE + READ_PER_WORD * text.trim().split(/\s+/).length);

const events: TimedEvent[] = [];
let t = LEAD_IN;
let beatCount = 0;
spec.scenes.forEach((scene, s) => {
  if (s > 0) t += SCENE_GAP;
  events.push({ t, ...cuesOf(scene) });
  for (const beat of scene.beats) {
    const cues = cuesOf(beat);
    events.push({ t, ...cues, caption: caption(beat.text) });
    t += Math.max(beat.hold ?? readTime(beat.text), cuesEnd(cues) + AFTER_CUES) + PAUSE;
    beatCount++;
  }
});
const duration = t + TAIL;
const frames = Math.ceil(duration * fps);
console.log(`minutage : ${beatCount} répliques, ${duration.toFixed(1)} s  [${elapsed()}]`);

// ---- 2. Quelles images bougent ? Chaque repère anime l'écran pendant un intervalle connu.
const active: [number, number][] = [];
for (const e of events) {
  if (e.title) active.push([e.t, e.t + TITLE_FADE]);
  if (e.caption !== undefined) active.push([e.t, e.t + CAPTION_FADE]);
  if (e.show || e.hide || e.focus) active.push([e.t, e.t + FADE]);
  for (const x of [...(e.set ?? []), ...(e.cls ?? [])]) active.push([at(e.t, x), at(e.t, x) + 1e-6]);
  for (const f of e.flow ?? []) active.push([at(e.t, f), at(e.t, f) + f.dur! * FLOW_TAIL]);
  for (const ty of e.type ?? []) active.push([at(e.t, ty), at(e.t, ty) + (ty.text.length + 1) / ty.cps!]);
}
/** L'image i diffère de la précédente si un intervalle actif recoupe ]t(i-1), t(i)]. */
const moving = Array.from({ length: frames }, (_, i) => i === 0 || active.some(([a, b]) => a <= i / fps && b > (i - 1) / fps));
const drawn = moving.filter(Boolean).length;

// ---- 3. La page : charte + schéma (avec ses schémas réutilisables) + animations.
const kit = (file: string) => fs.readFileSync(path.join(KIT, file), "utf8");
const diagram = fs
  .readFileSync(path.join(videoDir, "diagram.html"), "utf8")
  .replace(/<!--\s*@([\w-]+)\s*-->/g, (_, part: string) => kit(`parts/${part}.html`));
const brand = fs.readFileSync(path.join(ROOT, "apps/web/public/brand/cursus-mark-dark.svg"), "utf8").replace("<svg ", '<svg id="brand" ');
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=block">
<style>${kit("style.css")}</style></head><body><div id="stage">
<div id="kicker">${spec.kicker}</div><div id="title"></div>${brand}
<div id="diagram">
${diagram}
<svg id="links" class="links" viewBox="0 0 1920 1080"></svg>
</div>
<div id="caption"></div>
</div></body></html>`;

async function openStage(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors: Error[] = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.setContent(html, { waitUntil: "networkidle" });
  // fonts.ready peut se résoudre avant qu'une graisse soit chargée (texte invisible : display=block) :
  // on charge explicitement toutes celles de la charte.
  await page.evaluate(() => Promise.all(["400", "500", "600"].flatMap((w) => [document.fonts.load(`${w} 20px Geist`), document.fonts.load(`${w} 20px "Geist Mono"`)])));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((timeline) => Object.assign(window, { TIMELINE: timeline }), { events, fade: FADE, titleFade: TITLE_FADE, captionFade: CAPTION_FADE });
  await page.addScriptTag({ content: kit("motion.js") });
  if (errors.length) throw errors[0];
  const cdp = await page.context().newCDPSession(page);
  return {
    page,
    renderAt: (time: number) => page.evaluate((x) => (window as unknown as { renderAt(t: number): void }).renderAt(x), time),
    capture: async () => {
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: draft ? 80 : 92,
        optimizeForSpeed: true,
        captureBeyondViewport: true, // sinon le bas de l'image (sous ~993 px, la phrase) n'est pas peint
        clip: { x: 0, y: 0, width: 1920, height: 1080, scale: draft ? 0.5 : 1 },
      });
      if (errors.length) throw errors[0];
      return Buffer.from(data, "base64");
    },
  };
}

function ffmpeg(args: string[], input?: "pipe") {
  const proc = spawn("ffmpeg", ["-y", "-v", "error", ...args], { stdio: [input ?? "ignore", "inherit", "inherit"] });
  const done = new Promise<void>((resolve, reject) => proc.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg : code ${code}`)))));
  return { proc, done };
}

/** Dessine les images [from, to[ dans un segment vidéo. */
async function renderSegment(browser: Browser, from: number, to: number, file: string) {
  const stage = await openStage(browser);
  const enc = ffmpeg(
    ["-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
     "-c:v", "libx264", "-preset", draft ? "ultrafast" : "veryfast", "-crf", draft ? "28" : "20",
     "-tune", "animation", "-pix_fmt", "yuv420p", "-r", String(fps), file],
    "pipe",
  );
  const stdin = enc.proc.stdin!;
  let last: Buffer | undefined;
  for (let i = from; i < to; i++) {
    if (!last || moving[i]) {
      await stage.renderAt(i / fps);
      last = await stage.capture();
    }
    if (!stdin.write(last)) await new Promise((r) => stdin.once("drain", r));
  }
  stdin.end();
  await enc.done;
  await stage.page.close();
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  if (values.frame !== undefined) {
    const stage = await openStage(browser);
    await stage.renderAt(Number(values.frame));
    // Même capture que la vidéo : l'aperçu montre exactement ce qui sera encodé.
    const file = path.join(CACHE, "frames", `${name}-${values.frame}.jpg`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, await stage.capture());
    console.log(`${file}  [${elapsed()}]`);
  } else {
    fs.rmSync(workDir, { recursive: true, force: true });
    fs.mkdirSync(workDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });

    const workers = Math.max(1, Number(values.workers));
    const size = Math.ceil(frames / workers);
    const segments = Array.from({ length: workers }, (_, k) => ({ from: k * size, to: Math.min(frames, (k + 1) * size), file: path.join(workDir, `seg-${k}.mp4`) })).filter((s) => s.from < s.to);
    await Promise.all(segments.map((s) => renderSegment(browser, s.from, s.to, s.file)));
    console.log(`images : ${frames} (${drawn} dessinées), ${segments.length} onglets  [${elapsed()}]`);

    const listFile = path.join(workDir, "segments.txt");
    fs.writeFileSync(listFile, segments.map((s) => `file '${s.file}'`).join("\n"));
    const out = path.join(outDir, `${name}.mp4`);
    await ffmpeg(["-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", "-movflags", "+faststart", out]).done;

    if (!draft) {
      // Affiche : l'état final du schéma, sans la phrase du bas.
      const stage = await openStage(browser);
      await stage.renderAt(spec.poster ?? duration - TAIL);
      await stage.page.evaluate(() => document.getElementById("caption")!.style.setProperty("display", "none"));
      await stage.page.screenshot({ path: path.join(outDir, `${name}.jpg`), type: "jpeg", quality: 88 });
    }
    fs.rmSync(workDir, { recursive: true, force: true });
    console.log(`${path.relative(ROOT, out)}  [${elapsed()}]`);
    if (!draft) console.log(`frontmatter de l'étape : video: /videos/${course}/${name}.mp4`);
  }
} finally {
  await browser.close();
}

/** Texte d'une réplique → HTML de la phrase du bas : **gras** (ambre) et `code`. */
function caption(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
}
