import type { MDXComponents } from "mdx/types";
import { Callout } from "./callout";
import { CodeBlock } from "./code-block";
import { Lab } from "./lab";
import { Quiz, type QuizQuestion } from "./quiz";
import { Step, Steps } from "./steps";
import { Term } from "./term";
import { Video } from "./video";

/**
 * Composants disponibles dans les fichiers .mdx des cours (voir content/README.md).
 * Noms en français, une seule syntaxe par composant : plus simple à écrire,
 * à la main comme pour la génération par IA.
 */
export function getMdxComponents({ lessonId }: { lessonId: string }): MDXComponents {
  return {
    pre: CodeBlock,
    Encadre: Callout,
    Video,
    Etapes: Steps,
    Etape: Step,
    Terme: Term,
    Lab,
    QCM: (props: { id: string; title?: string; questions: QuizQuestion[] }) => <Quiz {...props} lessonId={lessonId} />,
  };
}
