import path from "node:path";
import { STEP_FILES } from "./catalog.ts";
import { DEFAULT_PASS_RATIO } from "./constants.ts";
import { fail } from "./errors.ts";
import { readYaml, str } from "./fs-utils.ts";
import type { Quiz } from "./types.ts";

const MAX_OPTIONS = 9; // raccourcis clavier 1–9

/**
 * quiz.yaml :
 *   pass_ratio: 0.7            (facultatif)
 *   questions:
 *     - question: …
 *       options: [ …, … ]
 *       answer: texte exact de la bonne option (ou liste s'il y en a plusieurs)
 *       explanation: …          (montrée après la réponse)
 */
export function parseQuiz(dir: string): Quiz {
  const file = path.join(dir, STEP_FILES.quiz);
  const raw = readYaml(file);
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  if (list.length === 0) fail(file, "`questions` doit contenir au moins une question");
  const passRatio = raw.pass_ratio === undefined ? DEFAULT_PASS_RATIO : Number(raw.pass_ratio);
  if (!(passRatio > 0 && passRatio <= 1)) fail(file, "`pass_ratio` doit être entre 0 et 1");

  const questions = list.map((q: Record<string, unknown>, i: number) => {
    const where = `question ${i + 1}`;
    const question = str(q.question);
    if (!question) fail(file, `${where} : \`question\` manquante`);
    if (!Array.isArray(q.options) || q.options.length < 2) fail(file, `${where} : au moins 2 \`options\``);
    if (q.options.length > MAX_OPTIONS) fail(file, `${where} : ${MAX_OPTIONS} options au maximum`);
    const options = q.options.map(String);
    const wanted = (Array.isArray(q.answer) ? q.answer : [q.answer]).map((a) => String(a ?? ""));
    if (!wanted.length || !wanted[0]) fail(file, `${where} : \`answer\` manquante`);
    const answer = wanted.map((a) => {
      const index = options.indexOf(a);
      if (index === -1) fail(file, `${where} : la réponse « ${a} » n'est pas parmi les options`);
      return index;
    });
    if (new Set(answer).size !== answer.length) fail(file, `${where} : réponse en double`);
    return { question, options, answer, explanation: str(q.explanation) };
  });
  return { passRatio, questions };
}
