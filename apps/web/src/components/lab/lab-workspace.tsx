"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleCheck,
  CircleX,
  Code,
  ExternalLink,
  Eye,
  Globe,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  Power,
  RotateCcw,
} from "lucide-react";
import { checkLabTask, resetLabProgress } from "@/app/actions";
import { AssistantGlyph } from "@/components/assistant/assistant-mark";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { TerminalIcon } from "@/components/icons/cursus-icons";
import { PanelLoader } from "@/components/loading/skeletons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldContent, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { LabInfo } from "@/lib/content/labs";
import { ENVIRONMENTS } from "@/lib/environments";
import { formatClock } from "@/lib/format";
import { useNumberPref } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { dashboardUrl } from "@/lib/sandbox";
import { EnvironmentState, StatusLabel } from "./environment-state";
import { NodeTerminals } from "./node-terminals";
import { Solution } from "./solution";
import { useSandboxSession } from "./use-sandbox-session";

const DashboardPanel = dynamic(() => import("./dashboard-panel").then((m) => m.DashboardPanel), { ssr: false, loading: () => <PanelLoader label="Ouverture du dashboard…" /> });
const EditorPanel = dynamic(() => import("./editor-panel").then((m) => m.EditorPanel), { ssr: false, loading: () => <PanelLoader label="Ouverture de l'éditeur…" /> });
const BrowserPanel = dynamic(() => import("./browser-panel").then((m) => m.BrowserPanel), { ssr: false, loading: () => <PanelLoader label="Ouverture du navigateur…" /> });

type Feedback = { kind: "ok" | "ko" | "error"; message: string };
/** Après un lab réussi, délai avant l'arrêt automatique de l'environnement. */
const LAB_DONE_AUTO_STOP_MS = 5 * 60_000;

type Lab = Omit<LabInfo, "lesson"> & { courseHref?: string; next?: { href: string; title: string } };
type WorkTab = "terminal" | "dashboard" | "editor" | "browser";

const SPLIT_DEFAULT = 25;
const SPLIT_MIN = 20;
const SPLIT_MAX = 60;

const TYPE_LABEL = { task: "Tâche dans le terminal", choice: "QCM", input: "Réponse à saisir" } as const;
const TAB_LABEL: Record<WorkTab, string> = { terminal: "Terminal", dashboard: "Dashboard", editor: "Éditeur", browser: "Navigateur" };
const TAB_ICON: Record<WorkTab, React.ComponentType<{ className?: string }>> = {
  terminal: TerminalIcon,
  dashboard: LayoutDashboard,
  editor: Code,
  browser: Globe,
};

/**
 * Espace de lab : les questions une par une à gauche (QCM, réponse à saisir ou
 * tâche à réaliser dans l'environnement), le terminal à droite. Un playground n'a
 * pas de questions : le terminal prend toute la place.
 */
export function LabWorkspace({
  lab,
  initialPassed,
  briefing,
  headerStart,
  headerEnd,
  embedded,
}: {
  lab: Lab;
  initialPassed: number[];
  briefing?: React.ReactNode;
  headerStart?: React.ReactNode;
  headerEnd?: React.ReactNode;
  embedded?: boolean;
}) {
  const { phase, session, error, readyAt, restart, stop, recreate } = useSandboxSession(lab.id);
  const [passed, setPassed] = useState<Set<number>>(() => new Set(initialPassed));
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<Partial<Record<number, Feedback>>>({});
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<number | null>(null);
  /** Essais ratés par question (pour proposer la solution) et au total (bilan). */
  const [fails, setFails] = useState<Record<number, number>>({});
  const [attempts, setAttempts] = useState(0);
  const [showSolution, setShowSolution] = useState<Partial<Record<number, "ask" | "shown">>>({});
  const [hintOpen, setHintOpen] = useState<Record<number, boolean>>({});
  const [doneAt, setDoneAt] = useState<number | null>(null);
  const [tab, setTab] = useState<WorkTab>("terminal");
  const [pane, setPane] = useState<"questions" | "terminal">("questions");
  // Largeur de la colonne des questions (en %), mémorisée : 1/4 par défaut, 3/4 pour le lab.
  const [split, setSplit] = useNumberPref("lab-split", SPLIT_DEFAULT, SPLIT_MIN, SPLIT_MAX);
  const [dragSplit, setDragSplit] = useState<number | null>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  /** Nouvel environnement et questions remises à zéro. */
  function reset() {
    void recreate(async () => {
      if (!lab.playground) await resetLabProgress(lab.id);
      setPassed(new Set());
      setFeedback({});
      setAnswers({});
      setSelected(null);
      setFails({});
      setAttempts(0);
      setShowSolution({});
      setHintOpen({});
      setDoneAt(null);
    });
  }

  const total = lab.tasks.length;
  const doneCount = lab.tasks.filter((_, i) => passed.has(i)).length;
  const allDone = total > 0 && doneCount === total;
  const ready = phase === "ready";
  const firstTodo = lab.tasks.findIndex((_, i) => !passed.has(i));
  const current = selected ?? (firstTodo === -1 ? Math.max(total - 1, 0) : firstTodo);
  const question = lab.tasks[current];
  const fb = feedback[current];
  // Consignes : ouvertes tant qu'aucune question n'est validée, refermées à la première validation.
  const briefDefault = doneCount === 0;
  const [briefOpen, setBriefOpen] = useState(briefDefault);
  const [prevBriefDefault, setPrevBriefDefault] = useState(briefDefault);
  if (prevBriefDefault !== briefDefault) {
    setPrevBriefDefault(briefDefault);
    setBriefOpen(briefDefault);
  }

  // L'assistant voit la question en cours et peut lire l'état de l'environnement de cette session.
  const assistant = useAssistant();
  const { setLabState } = assistant;
  useEffect(() => {
    setLabState({ sessionId: ready ? session?.id : undefined, question: current, passed: [...passed] });
  }, [setLabState, ready, session?.id, current, passed]);
  useEffect(() => () => setLabState(null), [setLabState]);
  const needsAnswer = question && question.type !== "task";
  const canCheck = ready && !checking && !!question && (!needsAnswer || !!answers[current]?.trim());

  async function check(index: number) {
    if (!session) return;
    const q = lab.tasks[index];
    setChecking(true);
    const res = await checkLabTask({ labId: lab.id, sessionId: session.id, taskIndex: index, answer: q.type === "task" ? undefined : answers[index] });
    setChecking(false);
    if (!res.ok) {
      setFeedback((f) => ({ ...f, [index]: { kind: "error", message: res.error } }));
      return;
    }
    setAttempts((a) => a + 1);
    if (!res.passed) setFails((f) => ({ ...f, [index]: (f[index] ?? 0) + 1 }));
    if (res.passed && res.passedTasks.length >= total) setDoneAt((t) => t ?? Date.now());
    if (res.passed) {
      // On reste sur la question pour voir le verdict ; « Question suivante » (⌘↵) avance.
      setSelected(index);
      setPassed((p) => new Set([...p, ...res.passedTasks, index]));
      setFeedback((f) => ({ ...f, [index]: { kind: "ok", message: q.type === "task" ? "C'est fait." : "Bonne réponse." } }));
    } else {
      setFeedback((f) => ({ ...f, [index]: { kind: "ko", message: q.type === "task" ? "Pas encore : relis la consigne ou ouvre l'indice." : "Ce n'est pas ça, réessaie." } }));
    }
  }

  const showSummary = allDone && selected === null;

  // Lab réussi : l'environnement ne sert plus, il s'arrête tout seul après un délai (on peut encore regarder).
  useEffect(() => {
    if (!allDone || phase !== "ready") return;
    const t = setTimeout(() => void stop(), LAB_DONE_AUTO_STOP_MS);
    return () => clearTimeout(t);
  }, [allDone, phase, stop]);
  const currentDone = passed.has(current);
  /** Après validation : prochaine question à faire, ou le bilan si tout est fait. */
  function goNext() {
    const next = lab.tasks.findIndex((_, i) => i > current && !passed.has(i));
    const fallback = lab.tasks.findIndex((_, i) => !passed.has(i));
    if (next !== -1) setSelected(next);
    else if (fallback !== -1) setSelected(fallback);
    else setSelected(null);
  }
  function primaryAction() {
    if (currentDone) goNext();
    else if (canCheck) void check(current);
  }

  // ⌘↵ / Ctrl+↵ : action principale (vérifier, puis passer à la suite), même depuis le terminal.
  const checkCurrent = useRef<() => void>(() => {});
  useEffect(() => {
    checkCurrent.current = () => {
      if (!showSummary) primaryAction();
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        checkCurrent.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const nodes = lab.nodes;
  // L'onglet « Navigateur » ne sert qu'aux applis exposées par un cluster.
  const tabs: WorkTab[] = [
    "terminal",
    ...(ENVIRONMENTS[lab.environment].dashboard ? (["dashboard"] as const) : []),
    "editor",
    ...(ENVIRONMENTS[lab.environment].browser ? (["browser"] as const) : []),
  ];

  // Barre d'action de la colonne des questions : navigation à gauche, action principale à droite.
  const questionBar = (className?: string) =>
    showSummary ? null : (
      <div className={cn("flex items-center gap-1 border-t bg-card px-4 py-3 md:px-5", className)}>
        <Button variant="ghost" size="icon-sm" onClick={() => setSelected(Math.max(current - 1, 0))} disabled={current === 0} aria-label="Question précédente">
          <ArrowLeft />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={() => setSelected(Math.min(current + 1, total - 1))} disabled={current === total - 1} aria-label="Question suivante">
          <ArrowRight />
        </Button>
        <span className="ml-1 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
          {current + 1} sur {total}
        </span>
        <span className="flex-1" />
        {currentDone ? (
          <Button variant={allDone ? "default" : "secondary"} onClick={goNext}>
            {allDone ? "Voir le bilan" : "Question suivante"}
            <ArrowRight data-icon="inline-end" />
          </Button>
        ) : (
          <Button onClick={() => check(current)} disabled={!canCheck}>
            {checking && <Loader2 className="animate-spin" data-icon="inline-start" />}
            {question?.type === "task" ? "Vérifier" : "Valider"}
            <Kbd className="bg-primary-foreground/10 text-primary-foreground">⌘↵</Kbd>
          </Button>
        )}
      </div>
    );

  // Commandes de l'environnement : icônes compactes pour éviter tout débordement.
  const labControls = (
    <div className="flex shrink-0 items-center gap-0.5">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Réinitialiser"
              onClick={reset}
              disabled={phase === "starting" || phase === "provisioning"}
              className="text-muted-foreground"
            >
              <RotateCcw />
            </Button>
          }
        />
        <TooltipContent>{lab.playground ? "Nouvel environnement" : "Nouvel environnement et questions remises à zéro"}</TooltipContent>
      </Tooltip>
      {ready && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button variant="ghost" size="icon-sm" aria-label="Arrêter" onClick={stop} className="text-muted-foreground">
                <Power />
              </Button>
            }
          />
          <TooltipContent>Arrêter le lab (libère la mémoire)</TooltipContent>
        </Tooltip>
      )}
    </div>
  );

  const ActiveTabIcon = TAB_ICON[tab];

  const terminal = (
    <section aria-label="Terminal" data-theme="dark" className={cn("flex min-h-0 min-w-0 flex-1 flex-col bg-term text-foreground", !embedded && "border-l")}>
      <div className={cn("flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-2.5", embedded ? "h-11" : "h-12")}>
        {/* Le dashboard est l'outil principal de son environnement : onglets visibles, pas de menu. */}
        {tabs.includes("dashboard") ? (
          <Tabs value={tab} onValueChange={(value) => setTab(value as WorkTab)} className="shrink-0">
            <TabsList className="h-7!">
              {tabs.map((t) => {
                const Icon = TAB_ICON[t];
                return (
                  <TabsTrigger key={t} value={t} disabled={!ready} className="gap-1.5 px-2.5 text-xs">
                    <Icon className="size-3.5" />
                    {TAB_LABEL[t]}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={!ready}
              render={
                <Button variant="outline" size="sm" aria-label={`Outil actif : ${TAB_LABEL[tab]}`} className="h-7 shrink-0 gap-1.5 px-2.5 text-xs">
                  <ActiveTabIcon className="size-3.5 text-muted-foreground" />
                  <span>{TAB_LABEL[tab]}</span>
                  <ChevronDown className="size-3 text-muted-foreground" />
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="w-40">
              {tabs.map((t) => {
                const Icon = TAB_ICON[t];
                const isActive = tab === t;
                return (
                  <DropdownMenuItem key={t} onClick={() => setTab(t)} className="gap-2 text-xs">
                    <Icon className="size-3.5 text-muted-foreground" />
                    <span>{TAB_LABEL[t]}</span>
                    {isActive && <Check className="ml-auto size-3.5 text-primary" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {ready && tab === "dashboard" && session?.dashboard && (
          <Tooltip>
            <TooltipTrigger
              render={
                <a
                  href={dashboardUrl(session.dashboard)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Ouvrir le dashboard dans un nouvel onglet"
                  className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "shrink-0")}
                >
                  <ExternalLink />
                </a>
              }
            />
            <TooltipContent>Ouvrir en grand dans un nouvel onglet</TooltipContent>
          </Tooltip>
        )}
        {headerStart}
        <StatusLabel phase={phase} expiresAt={ready ? session?.expiresAt : undefined} />
        <Separator orientation="vertical" className="my-2.5 max-sm:hidden" />
        {labControls}
        {headerEnd}
      </div>
      <div className="relative min-h-0 flex-1">
        {ready && session ? (
          <>
            {/* Tous restent montés : changer d'onglet ne coupe pas le shell. */}
            <div className={cn("absolute inset-0", tab !== "terminal" && "invisible")}>
              <NodeTerminals key={session.id} sessionId={session.id} nodes={nodes} environment={lab.environment} />
            </div>
            {session.dashboard && (
              <div className={cn("absolute inset-0", tab !== "dashboard" && "invisible")}>
                <DashboardPanel key={session.id} path={session.dashboard} active={tab === "dashboard"} />
              </div>
            )}
            <div className={cn("absolute inset-0", tab !== "editor" && "invisible")}>
              <EditorPanel key={session.id} editor={session.editor} active={tab === "editor"} />
            </div>
            {tabs.includes("browser") && (
              <div className={cn("absolute inset-0", tab !== "browser" && "invisible")}>
                <BrowserPanel sessionId={session.id} nodes={nodes} active={tab === "browser"} />
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center overflow-y-auto p-6">
            <EnvironmentState environment={lab.environment} phase={phase} session={session} error={error} onRetry={restart} />
          </div>
        )}
      </div>
    </section>
  );

  if (lab.playground) {
    return <div className="flex min-h-0 min-w-0 flex-1">{terminal}</div>;
  }

  const hintIsOpen = !!hintOpen[current];
  const solutionState = showSolution[current];

  return (
    <div
      ref={splitRef}
      style={{ "--split": `${dragSplit ?? split}%` } as React.CSSProperties}
      className={cn("flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row", dragSplit !== null && "cursor-col-resize select-none [&_iframe]:pointer-events-none")}
    >
      {/* Sur mobile : un volet à la fois, le terminal reste monté. */}
      <div className="shrink-0 border-b bg-card p-2 lg:hidden">
        <Tabs value={pane} onValueChange={(v) => setPane(v as "questions" | "terminal")} aria-label="Volet">
          <TabsList className="w-full">
            <TabsTrigger value="questions">
              Questions
              <span className="text-muted-foreground tabular-nums">
                {doneCount}/{total}
              </span>
            </TabsTrigger>
            <TabsTrigger value="terminal">Terminal</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      {/* Questions */}
      <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col bg-background lg:w-(--split) lg:flex-none", pane !== "questions" && "max-lg:hidden")}>
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {/* En-tête : contexte du lab et progression (le titre est déjà dans la barre d'app). */}
          <div className="flex flex-col gap-4 border-b px-4 py-5 md:px-5">
            {lab.description && <p className="max-w-2xl text-sm text-muted-foreground">{lab.description}</p>}
            {/* Texte de l'étape (rappels, méthode) : ouvert tant qu'aucune question n'est validée. */}
            {briefing && (
              <Collapsible open={briefOpen} onOpenChange={setBriefOpen} className="max-w-2xl rounded-lg border bg-card">
                <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
                  Consignes et rappels
                  <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", briefOpen && "rotate-180")} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="lesson-content compact border-t px-3.5 py-3">{briefing}</div>
                </CollapsibleContent>
              </Collapsible>
            )}
            <div className="flex items-center gap-3">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Questions du lab">
                {lab.tasks.map((_, i) => {
                  const done = passed.has(i);
                  const active = i === current && !showSummary;
                  return (
                    <Button
                      key={i}
                      role="tab"
                      variant="outline"
                      size="icon-sm"
                      aria-selected={active}
                      aria-label={`Question ${i + 1}${done ? " (validée)" : ""}`}
                      onClick={() => setSelected(i)}
                      className={cn(
                        "tabular-nums",
                        done && "border-success/30 bg-success-soft text-success hover:bg-success-soft hover:text-success dark:border-success/30 dark:bg-success-soft dark:hover:bg-success-soft",
                        active && !done && "border-primary text-foreground ring-3 ring-primary/20 dark:border-primary",
                        active && done && "border-success ring-3 ring-success/20 dark:border-success",
                        !active && !done && "text-muted-foreground",
                      )}
                    >
                      {done ? <Check /> : i + 1}
                    </Button>
                  );
                })}
              </div>
              <span className="ml-auto text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                {doneCount}/{total} validée{doneCount > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {showSummary && (
            <section className="max-w-2xl px-4 py-6 md:px-5">
              <Card>
                <CardHeader>
                  <Badge variant="secondary" className="mb-1 bg-success-soft text-success">
                    <CheckCircle2 data-icon="inline-start" />
                    Lab réussi
                  </Badge>
                  <CardTitle className="text-xl font-semibold tracking-tight">{lab.title}</CardTitle>
                  <CardDescription>
                    Toutes les questions sont validées. La leçon est marquée comme terminée.
                    {phase === "ready" ? " L'environnement s'arrêtera tout seul dans 5 minutes." : " L'environnement est arrêté."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-3 gap-3">
                    {[
                      ["Questions", `${total}/${total}`],
                      ["Essais", attempts ? String(attempts) : "–"],
                      ["Durée", readyAt && doneAt ? formatClock(doneAt - readyAt) : "–"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex flex-col gap-1 rounded-lg bg-muted/50 px-3 py-2.5">
                        <dt className="text-sm text-muted-foreground">{k}</dt>
                        <dd className="text-2xl font-semibold tracking-tight tabular-nums">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
                <CardFooter className="flex-wrap gap-2">
                  {lab.next ? (
                    <Link href={lab.next.href} className={buttonVariants()}>
                      {lab.next.title}
                      <ArrowRight data-icon="inline-end" />
                    </Link>
                  ) : (
                    lab.courseHref && (
                      <Link href={lab.courseHref} className={buttonVariants()}>
                        Retour au cours
                      </Link>
                    )
                  )}
                  <Button variant="outline" onClick={() => setSelected(0)}>
                    Revoir les questions
                  </Button>
                  {phase === "ready" && (
                    <Button variant="ghost" onClick={() => void stop()} className="text-muted-foreground">
                      Arrêter l&apos;environnement maintenant
                    </Button>
                  )}
                </CardFooter>
              </Card>
            </section>
          )}

          {question && !showSummary && (
            <section className="flex max-w-2xl flex-col gap-5 px-4 py-6 md:px-5">
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Question {current + 1}</Badge>
                  <span className="text-sm text-muted-foreground">{TYPE_LABEL[question.type]}</span>
                  {currentDone && (
                    <Badge variant="secondary" className="bg-success-soft text-success">
                      <Check data-icon="inline-start" />
                      Validée
                    </Badge>
                  )}
                </div>
                <h1 className="text-lg leading-snug font-semibold tracking-tight">{question.title}</h1>
              </div>

              {question.type === "choice" && (
                <RadioGroup
                  aria-label="Réponses"
                  value={answers[current] ?? ""}
                  disabled={currentDone}
                  onValueChange={(value) => {
                    setAnswers((a) => ({ ...a, [current]: String(value) }));
                    setFeedback((f) => ({ ...f, [current]: undefined }));
                  }}
                >
                  {question.options?.map((option, oi) => {
                    const picked = answers[current] === option;
                    const id = `lab-q${current}-o${oi}`;
                    return (
                      <FieldLabel
                        key={oi}
                        htmlFor={id}
                        className={cn(
                          currentDone && picked && "has-data-checked:border-success/40 has-data-checked:bg-success-soft dark:has-data-checked:border-success/40 dark:has-data-checked:bg-success-soft",
                          !currentDone && picked && fb?.kind === "ko" && "has-data-checked:border-destructive/40 has-data-checked:bg-danger-soft dark:has-data-checked:border-destructive/40 dark:has-data-checked:bg-danger-soft",
                          currentDone && !picked && "opacity-50",
                        )}
                      >
                        <Field orientation="horizontal">
                          <RadioGroupItem
                            id={id}
                            value={option}
                            className={cn(
                              currentDone && picked && "data-checked:border-success data-checked:bg-success dark:data-checked:bg-success",
                              !currentDone && picked && fb?.kind === "ko" && "data-checked:border-destructive data-checked:bg-destructive dark:data-checked:bg-destructive",
                            )}
                          />
                          <FieldContent>
                            <FieldTitle className="font-normal">{option}</FieldTitle>
                          </FieldContent>
                        </Field>
                      </FieldLabel>
                    );
                  })}
                </RadioGroup>
              )}

              {question.type === "input" && (
                <Input
                  aria-label="Ta réponse"
                  aria-invalid={fb?.kind === "ko" || undefined}
                  value={answers[current] ?? ""}
                  disabled={currentDone}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAnswers((a) => ({ ...a, [current]: value }));
                  }}
                  onKeyDown={(e) => e.key === "Enter" && canCheck && check(current)}
                  placeholder="Ta réponse, puis Entrée"
                  className={cn("h-10 font-mono", currentDone && "border-success/50 disabled:opacity-100")}
                  spellCheck={false}
                  autoComplete="off"
                />
              )}

              {question.type === "task" && !currentDone && (
                <p className="text-sm text-muted-foreground">
                  Fais-le dans le terminal, puis clique sur « Vérifier » ou <Kbd>⌘↵</Kbd>.
                </p>
              )}

              {/* Verdict, au plus près de la réponse. */}
              {fb && (
                <Alert role="status" variant={fb.kind === "ok" ? "default" : "destructive"} className={cn(fb.kind === "ok" ? "border-success/30 bg-success-soft text-success" : "border-destructive/30 bg-danger-soft")}>
                  {fb.kind === "ok" ? <CircleCheck /> : <CircleX />}
                  <AlertTitle>{fb.message}</AlertTitle>
                  {fb.kind !== "ok" && ready && (
                    <AlertDescription>
                      <Button
                        variant="link"
                        size="xs"
                        className="h-auto px-0 text-foreground"
                        onClick={() => assistant.ask(`J'ai essayé la question ${current + 1} mais ce n'est pas validé (« ${fb.message} »). Tu peux regarder mon environnement et me donner une piste ?`)}
                      >
                        <AssistantGlyph className="size-3.5" data-icon="inline-start" />
                        Demander une piste à l&apos;assistant
                      </Button>
                    </AlertDescription>
                  )}
                </Alert>
              )}

              {/* Aide : indice et solution, même présentation. */}
              {!currentDone && (question.hint || question.solution) && (
                <div className="flex flex-col divide-y overflow-hidden rounded-lg border">
                  {question.hint && (
                    <Collapsible open={hintIsOpen} onOpenChange={(open) => setHintOpen((h) => ({ ...h, [current]: open }))}>
                      <CollapsibleTrigger className="flex w-full items-center gap-2 px-3.5 py-2.5 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                        <Lightbulb className="size-4 text-muted-foreground" />
                        Indice
                        <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", hintIsOpen && "rotate-180")} />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <p className="px-3.5 pb-3 text-sm leading-relaxed text-muted-foreground">{question.hint}</p>
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                  {question.solution && (
                    <Collapsible
                      open={!!solutionState}
                      onOpenChange={(open) => setShowSolution((s) => ({ ...s, [current]: open ? (s[current] ?? "ask") : undefined }))}
                    >
                      <CollapsibleTrigger
                        className={cn(
                          "flex w-full items-center gap-2 px-3.5 py-2.5 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:bg-muted/50",
                          !solutionState && (fails[current] ?? 0) > 0 && "text-amber-text",
                        )}
                      >
                        <Eye className="size-4 text-muted-foreground" />
                        Solution
                        <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", solutionState && "rotate-180")} />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        {solutionState && (
                          <div className="px-3.5 pb-3.5">
                            <Solution
                              text={question.solution}
                              state={solutionState}
                              onShow={() => setShowSolution((s) => ({ ...s, [current]: "shown" }))}
                              onCancel={() => setShowSolution((s) => ({ ...s, [current]: undefined }))}
                            />
                          </div>
                        )}
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                </div>
              )}
            </section>
          )}
        </main>
        {questionBar("max-lg:hidden")}
      </div>

      {/* Séparation déplaçable (grand écran) : double-clic pour revenir à 1/4 – 3/4. */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Largeur des questions"
        aria-valuenow={Math.round(dragSplit ?? split)}
        aria-valuemin={SPLIT_MIN}
        aria-valuemax={SPLIT_MAX}
        tabIndex={0}
        title="Glisser pour redimensionner · double-clic : 1/4 – 3/4"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragSplit(split);
        }}
        onPointerMove={(e) => {
          if (dragSplit === null || !splitRef.current) return;
          const rect = splitRef.current.getBoundingClientRect();
          setDragSplit(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, ((e.clientX - rect.left) / rect.width) * 100)));
        }}
        onPointerUp={() => {
          if (dragSplit !== null) setSplit(dragSplit);
          setDragSplit(null);
        }}
        onDoubleClick={() => setSplit(SPLIT_DEFAULT)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setSplit(split - 2);
          if (e.key === "ArrowRight") setSplit(split + 2);
        }}
        className="group relative z-10 -mx-1 hidden w-2 shrink-0 cursor-col-resize rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:block"
      >
        <span className={cn("absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition-colors group-hover:bg-primary group-focus-visible:bg-primary", dragSplit !== null && "bg-primary")} />
      </div>
      <div className={cn("flex min-h-0 min-w-0 flex-1", pane !== "terminal" && "max-lg:hidden")}>{terminal}</div>
      {questionBar("lg:hidden")}
    </div>
  );
}
