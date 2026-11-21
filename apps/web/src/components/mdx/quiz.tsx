"use client";

import { useState, useTransition } from "react";
import { Check, CircleHelp, RotateCcw, Trophy, X } from "lucide-react";
import { saveQuizAttempt } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { QUIZ_PASS_RATIO } from "@/lib/site";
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

export function Quiz({
  id,
  title = "Vérifie tes connaissances",
  questions,
  lessonId,
}: {
  id: string;
  title?: string;
  questions: QuizQuestion[];
  lessonId: string;
}) {
  const [answers, setAnswers] = useState<number[][]>(() => questions.map(() => []));
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const score = questions.reduce((acc, q, i) => acc + (isCorrect(q, answers[i]) ? 1 : 0), 0);
  const allAnswered = answers.every((a) => a.length > 0);
  const passed = score / questions.length >= QUIZ_PASS_RATIO;

  function toggle(qi: number, oi: number) {
    if (submitted) return;
    const multiple = correctSet(questions[qi]).size > 1;
    setAnswers((prev) =>
      prev.map((a, i) => {
        if (i !== qi) return a;
        if (!multiple) return [oi];
        return a.includes(oi) ? a.filter((x) => x !== oi) : [...a, oi].sort();
      }),
    );
  }

  function submit() {
    setSubmitted(true);
    setError(null);
    startTransition(async () => {
      const res = await saveQuizAttempt({ lessonId, quizId: id, answers, score, total: questions.length });
      if (!res.ok) setError(res.error);
    });
  }

  function reset() {
    setAnswers(questions.map(() => []));
    setSubmitted(false);
    setError(null);
  }

  return (
    <section className="overflow-hidden rounded-xl border bg-card" aria-label={title}>
      <header className="flex items-center gap-3 border-b bg-muted/40 px-5 py-3">
        <CircleHelp className="size-5 text-primary" />
        <h3 className="!m-0 flex-1 text-base font-semibold">{title}</h3>
        <span className="text-xs text-muted-foreground">{questions.length} questions</span>
      </header>

      <ol className="!m-0 !list-none divide-y !p-0">
        {questions.map((q, qi) => {
          const expected = correctSet(q);
          const multiple = expected.size > 1;
          const ok = isCorrect(q, answers[qi]);
          return (
            <li key={qi} className="!m-0 space-y-3 px-5 py-5">
              <div className="flex gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-semibold">
                  {qi + 1}
                </span>
                <div>
                  <p className="font-medium text-foreground">{q.question}</p>
                  {multiple && <p className="text-xs text-muted-foreground">Plusieurs réponses possibles</p>}
                </div>
              </div>
              <div className="grid gap-2 pl-9">
                {q.options.map((option, oi) => {
                  const selected = answers[qi].includes(oi);
                  const right = expected.has(oi);
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => toggle(qi, oi)}
                      disabled={submitted}
                      aria-pressed={selected}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-[15px] transition-colors",
                        !submitted && "hover:border-primary/50 hover:bg-accent/50",
                        !submitted && selected && "border-primary bg-accent",
                        submitted && right && selected && "border-success/60 bg-success/10",
                        submitted && right && !selected && "border-dashed border-success/60",
                        submitted && selected && !right && "border-destructive/60 bg-destructive/10",
                        submitted && !selected && !right && "opacity-60",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-4.5 shrink-0 items-center justify-center border transition-colors",
                          multiple ? "rounded" : "rounded-full",
                          selected && !submitted && "border-primary bg-primary text-primary-foreground",
                          submitted && right && "border-success bg-success text-success-foreground",
                          submitted && selected && !right && "border-destructive bg-destructive text-white",
                        )}
                      >
                        {submitted && right && <Check className="size-3" />}
                        {submitted && selected && !right && <X className="size-3" />}
                        {!submitted && selected && <Check className="size-3" />}
                      </span>
                      <span className="flex-1">{option}</span>
                      {submitted && right && !selected && (
                        <span className="shrink-0 text-xs text-success">Bonne réponse manquée</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <div
                  className={cn(
                    "ml-9 rounded-lg px-3.5 py-2.5 text-sm",
                    ok ? "bg-success/10 text-foreground" : "bg-destructive/10 text-foreground",
                  )}
                >
                  <span className="font-semibold">{ok ? "Bonne réponse. " : "Pas tout à fait. "}</span>
                  {q.explanation}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <footer className="flex flex-wrap items-center gap-3 border-t bg-muted/30 px-5 py-4">
        {submitted ? (
          <>
            <div className="flex flex-1 items-center gap-3">
              <Trophy className={cn("size-5", passed ? "text-success" : "text-muted-foreground")} />
              <div>
                <p className="font-semibold">
                  {score} / {questions.length} {passed ? "· Réussi" : "· Encore un effort"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {error ?? (pending ? "Enregistrement…" : passed ? "Résultat enregistré." : `Il faut ${Math.ceil(questions.length * QUIZ_PASS_RATIO)} bonnes réponses pour valider.`)}
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={reset}>
              <RotateCcw data-icon="inline-start" />
              Recommencer
            </Button>
          </>
        ) : (
          <>
            <p className="flex-1 text-sm text-muted-foreground">
              {answers.filter((a) => a.length).length} / {questions.length} répondues
            </p>
            <Button onClick={submit} disabled={!allAnswered}>
              Valider mes réponses
            </Button>
          </>
        )}
      </footer>
    </section>
  );
}
