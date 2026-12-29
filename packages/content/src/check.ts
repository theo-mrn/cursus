import fs from "node:fs";
import path from "node:path";
import { chapterDirs, loadCatalog, STEP_FILES } from "./catalog.ts";
import { listDirs, parseOrdered, readYaml } from "./fs-utils.ts";
import { listPlaygroundFiles, parsePlayground, parseStepLab } from "./lab.ts";
import { parseQuiz } from "./quiz.ts";
import { pipedQuietGreps } from "./shell.ts";
import type { Catalog } from "./types.ts";

export interface CheckReport {
  errors: string[];
  warnings: string[];
  catalog?: Catalog;
  stats: { tracks: number; lessons: number; labs: number; quizzes: number; playgrounds: number };
}

const TRACK_FIELDS = ["title", "tagline", "description", "level", "command", "category"] as const;
const KNOWN_IN_STEP = new Set<string>([STEP_FILES.lessonIndex, STEP_FILES.quiz, STEP_FILES.lab, STEP_FILES.labFiles]);

/** Vérification structurelle de tout le contenu (sans compiler le MDX : voir le script du site). */
export function checkContent(contentDir: string): CheckReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const rel = (f: string) => path.relative(contentDir, f);
  const stats = { tracks: 0, lessons: 0, labs: 0, quizzes: 0, playgrounds: 0 };
  const attempt = <T>(fn: () => T): T | undefined => {
    try {
      return fn();
    } catch (e) {
      const file = (e as { file?: string }).file;
      errors.push(file ? `${rel(file)} : ${(e as Error).message.split(" : ").slice(1).join(" : ")}` : (e as Error).message);
      return undefined;
    }
  };

  /** Scripts joués par le service des labs (`solution` est seulement montrée à l'apprenant). */
  const checkScript = (where: string, script: string | undefined) => {
    for (const line of pipedQuietGreps(script ?? "")) {
      errors.push(`${where} : \`… | grep -q\` peut refuser une bonne réponse, écris grep -q motif <<<"$(commande)" → ${line.length > 100 ? `${line.slice(0, 100)}…` : line}`);
    }
  };

  const catalog = attempt(() => loadCatalog(contentDir));
  if (!catalog) return { errors, warnings, stats };

  // Préfixes d'ordre et fiches
  const coursesDir = path.join(contentDir, "cours");
  for (const t of listDirs(coursesDir)) {
    const trackDir = path.join(coursesDir, t);
    if (!parseOrdered(t).prefixed) warnings.push(`${rel(trackDir)} : dossier sans préfixe d'ordre (ex : 01-kubernetes)`);
    const infoFile = path.join(trackDir, "cours.yaml");
    if (!fs.existsSync(infoFile)) errors.push(`${rel(infoFile)} : fichier manquant`);
    for (const m of chapterDirs(trackDir)) {
      const moduleDir = path.join(trackDir, m);
      if (!parseOrdered(m).prefixed) warnings.push(`${rel(moduleDir)} : dossier sans préfixe d'ordre (ex : 02-pods)`);
      if (!fs.existsSync(path.join(moduleDir, "chapitre.yaml"))) errors.push(`${rel(moduleDir)}/chapitre.yaml : fichier manquant`);
      for (const e of fs.readdirSync(moduleDir)) {
        if (e === "chapitre.yaml" || e.startsWith(".")) continue;
        const full = path.join(moduleDir, e);
        const isDir = fs.statSync(full).isDirectory();
        if (!isDir && !e.endsWith(".mdx")) warnings.push(`${rel(full)} : fichier ignoré (une étape est un .mdx ou un dossier)`);
        else if (!parseOrdered(e).prefixed) warnings.push(`${rel(full)} : étape sans préfixe d'ordre (ex : 03-mon-sujet)`);
        if (isDir) for (const f of fs.readdirSync(full)) if (!KNOWN_IN_STEP.has(f) && !/\.(png|jpe?g|svg|webp|gif)$/i.test(f)) warnings.push(`${rel(path.join(full, f))} : fichier non reconnu dans une étape`);
      }
    }
  }

  for (const track of catalog.tracks) {
    stats.tracks++;
    const infoFile = path.join(coursesDir, listDirs(coursesDir).find((d) => parseOrdered(d).slug === track.slug) ?? track.slug, "cours.yaml");
    const { environment } = readYaml(infoFile);
    if (environment !== undefined && environment !== track.environment) errors.push(`${rel(infoFile)} : \`environment\` inconnu « ${environment} »`);
    for (const f of TRACK_FIELDS) if (!track[f]) errors.push(`${rel(infoFile)} : \`${f}\` manquant`);
    if (!track.modules.length) warnings.push(`${track.slug} : aucun chapitre`);
    const ids = new Set<string>();
    for (const mod of track.modules) {
      if (!mod.lessons.length) warnings.push(`${track.slug}/${mod.slug} : chapitre vide`);
      for (const l of mod.lessons) {
        stats.lessons++;
        if (ids.has(l.id)) errors.push(`${rel(l.file)} : identifiant « ${l.id} » en double`);
        ids.add(l.id);
        if (l.title === l.slug) errors.push(`${rel(l.file)} : \`title\` manquant dans l'en-tête`);
        if (!l.description) warnings.push(`${rel(l.file)} : pas de \`description\``);
        if (!(l.duration > 0)) errors.push(`${rel(l.file)} : \`duration\` doit être un nombre de minutes`);
        if (l.type === "video" && !l.videos.length) warnings.push(`${rel(l.file)} : vidéo pas encore fournie (\`video:\`)`);
        if (l.type === "quiz" && l.dir) {
          const quiz = attempt(() => parseQuiz(l.dir!));
          if (quiz) {
            stats.quizzes++;
            quiz.questions.forEach((q, i) => !q.explanation && warnings.push(`${rel(path.join(l.dir!, STEP_FILES.quiz))} : question ${i + 1} sans \`explanation\``));
          }
        }
        if (l.type === "lab" && l.dir) {
          const lab = attempt(() => parseStepLab(l.dir!, l));
          if (lab) {
            stats.labs++;
            checkScript(`${rel(path.join(l.dir!, STEP_FILES.lab))} : setup`, lab.setup);
            lab.tasks.forEach((t, i) => {
              const where = `${rel(path.join(l.dir!, STEP_FILES.lab))} : question ${i + 1}`;
              if (!t.hint) warnings.push(`${where} sans indice (\`hint\`)`);
              if (!t.solution) warnings.push(`${where} sans \`solution\``);
              if (t.type === "task") checkScript(`${where}, check`, t.check);
              else checkScript(`${where}, answer_cmd`, t.answerCmd);
              checkScript(`${where}, solve`, t.solve);
            });
          }
        }
      }
    }
  }

  const names = new Map<string, string>();
  for (const file of listPlaygroundFiles(contentDir)) {
    const name = path.basename(file, ".yaml");
    if (names.has(name)) errors.push(`${rel(file)} : nom de playground déjà utilisé par ${names.get(name)} (il doit être unique)`);
    names.set(name, rel(file));
    const playground = attempt(() => parsePlayground(file));
    if (!playground) continue;
    stats.playgrounds++;
    checkScript(`${rel(file)} : setup`, playground.setup);
  }
  return { errors, warnings, catalog, stats };
}
