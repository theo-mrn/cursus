"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveQuizAttempt } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index de la bonne réponse, ou tableau d'index si plusieurs réponses */
  answer: number | number[];
  explanation?: string;
}

function correctSet(q: QuizQuestion) {
  return new Set(Array.isArray(q.answer) ? q.answer : [q.answer]);
}

function isCorrect(q: QuizQuestion, selected: number[]) {
  const expected = correctSet(q);
  return selected.length === expected.size && selected.every((i) => expected.has(i));
}

/** Une touche tapée dans un champ ne doit pas répondre au quiz. */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || !!el.closest(".xterm"));
}

/**
 * QCM (maquette « Quiz ») : une question à la fois. Touches 1–9 pour choisir,
 * Entrée pour valider puis passer à la suivante. Bilan et enregistrement à la fin.
 */
export function Quiz({ id, title = "Quiz", questions, passRatio, lessonId }: { id: string; title?: string; questions: QuizQuestion[]; passRatio: number; lessonId: string }) {
  const [answers, setAnswers] = useState<number[][]>(() => questions.map(() => []));
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState<boolean[]>(() => questions.map(() => false));
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [visible, setVisible] = useState(false);
  const root = useRef<HTMLElement>(null);

  const q = questions[index];
  const multiple = correctSet(q).size > 1;
  const isRevealed = revealed[index];
  const ok = isCorrect(q, answers[index]);
  const score = questions.reduce((acc, qq, i) => acc + (revealed[i] && isCorrect(qq, answers[i]) ? 1 : 0), 0);
  const passed = score / questions.length >= passRatio;
  const last = index === questions.length - 1;

  function pick(oi: number) {
    if (isRevealed || finished || oi >= q.options.length) return;
    setAnswers((prev) =>
      prev.map((a, i) => {
        if (i !== index) return a;
        if (!multiple) return [oi];
        return a.includes(oi) ? a.filter((x) => x !== oi) : [...a, oi].sort();
      }),
    );
  }

  function validate() {
    if (!answers[index].length) return;
    setRevealed((r) => r.map((v, i) => (i === index ? true : v)));
  }

  function next() {
    if (!last) {
      setIndex((i) => i + 1);
      return;
    }
    const finalScore = questions.reduce((acc, qq, i) => acc + (isCorrect(qq, answers[i]) ? 1 : 0), 0);
    setFinished(true);
    setError(null);
    startTransition(async () => {
      const res = await saveQuizAttempt({ lessonId, quizId: id, answers, score: finalScore, total: questions.length });
      if (!res.ok) setError(res.error);
    });
  }

  function reset() {
    setAnswers(questions.map(() => []));
    setRevealed(questions.map(() => false));
    setIndex(0);
    setFinished(false);
    setError(null);
  }

  // Raccourcis actifs seulement quand le quiz est à l'écran.
  useEffect(() => {
    if (!root.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (!visible || finished || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key)) {
        e.preventDefault();
        pick(Number(e.key) - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (isRevealed) next();
        else validate();
      }
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section
      ref={root}
      className="surface-bevel relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-white/10 bg-card p-6 text-card-foreground md:p-8"
      aria-label={title}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
      />
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-medium text-muted-foreground">{finished ? `${title} · bilan` : `Question ${index + 1} sur ${questions.length}`}</span>
          <span className="text-sm text-muted-foreground tabular-nums">
            score : {score}/{revealed.filter(Boolean).length}
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {questions.map((qq, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                revealed[i] ? (isCorrect(qq, answers[i]) ? "bg-success" : "bg-destructive") : i === index && !finished ? "bg-primary" : "bg-muted",
              )}
            />
          ))}
        </div>
      </div>

      {finished ? (
        <div className="flex flex-col gap-4">
          <p className="text-5xl font-semibold tracking-tight tabular-nums">
            {score}/{questions.length}
          </p>
          <div className={cn("flex flex-col gap-1.5 rounded-lg border p-4", passed ? "border-success/40 bg-success-soft" : "border-destructive/40 bg-danger-soft")}>
            <strong className="font-semibold">{passed ? "Quiz validé." : "Pas encore validé."}</strong>
            <span className="text-[14px] leading-[21px]">
              {passed
                ? "Bien joué. Le résultat est enregistré."
                : `Il faut ${Math.ceil(questions.length * passRatio)} bonnes réponses sur ${questions.length}. Relis la leçon et réessaie.`}
            </span>
          </div>
          <ol className="!m-0 flex !list-none flex-col gap-2 !p-0 text-sm">
            {questions.map((qq, i) => (
              <li key={i} className="!m-0 flex gap-2.5 before:!hidden">
                {isCorrect(qq, answers[i]) ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
                <button type="button" onClick={() => {
                    setFinished(false);
                    setIndex(i);
                  }} className="text-left hover:underline">
                  {qq.question}
                </button>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <span className="text-sm text-muted-foreground">{error ?? (pending ? "enregistrement…" : "")}</span>
            <Button variant={passed ? "outline" : "default"} onClick={reset}>
              <RotateCcw data-icon="inline-start" />
              Recommencer
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-xl leading-snug font-semibold tracking-tight">{q.question}</p>
            {multiple && <span className="text-sm text-muted-foreground">Plusieurs réponses possibles</span>}
          </div>

          <div className="flex flex-col gap-2.5" role={multiple ? "group" : "radiogroup"} aria-label="Réponses">
            {q.options.map((option, oi) => {
              const selected = answers[index].includes(oi);
              const right = correctSet(q).has(oi);
              return (
                <button
                  key={oi}
                  type="button"
                  role={multiple ? "checkbox" : "radio"}
                  aria-checked={selected}
                  onClick={() => pick(oi)}
                  disabled={isRevealed}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] transition-colors",
                    !isRevealed && !selected && "border-white/[0.08] bg-background hover:bg-muted/60",
                    !isRevealed && selected && "border-primary bg-amber-soft",
                    isRevealed && right && "border-success/60 bg-success-soft",
                    isRevealed && selected && !right && "border-destructive/60 bg-danger-soft",
                    isRevealed && !selected && !right && "border-white/[0.06] bg-background opacity-60",
                  )}
                >
                  <Kbd className="shrink-0">{oi + 1}</Kbd>
                  <span className="flex-1">{option}</span>
                  {isRevealed && right && <span className="inline-flex items-center gap-1 text-sm font-medium text-success"><CheckCircle2 className="size-4" />{selected ? "Juste" : "Bonne réponse"}</span>}
                  {isRevealed && selected && !right && <span className="inline-flex items-center gap-1 text-sm font-medium text-destructive"><XCircle className="size-4" />Ta réponse</span>}
                </button>
              );
            })}
          </div>

          {isRevealed && (
            <div className={cn("flex flex-col gap-1.5 rounded-lg border p-4", ok ? "border-success/40 bg-success-soft" : "border-destructive/40 bg-danger-soft")}>
              <strong className="font-semibold">{ok ? "Exact." : "Pas tout à fait."}</strong>
              {q.explanation && <span className="text-sm leading-relaxed">{q.explanation}</span>}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="hidden text-xs text-muted-foreground sm:inline">Touches 1–{Math.min(q.options.length, 9)} pour répondre, Entrée pour valider</span>
            {isRevealed ? (
              <button
                type="button"
                onClick={next}
                className="cta-amber inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-all hover:bg-[#ffc043] active:scale-[0.98]"
              >
                {last ? "Voir le bilan" : "Question suivante"}
                <Kbd className="border border-black/15 bg-black/15 text-[#120d02]">↵</Kbd>
              </button>
            ) : (
              <button
                type="button"
                onClick={validate}
                disabled={!answers[index].length}
                className="cta-amber inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-all hover:bg-[#ffc043] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45"
              >
                Valider
                <Kbd className="border border-black/15 bg-black/15 text-[#120d02]">↵</Kbd>
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
