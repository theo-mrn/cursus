import type { MDXComponents } from "mdx/types";
import { Callout } from "./callout";
import { CodeBlock } from "./code-block";
import { Schema } from "./schema";
import { Step, Steps } from "./steps";
import { Video } from "./video";

/**
 * Composants disponibles dans les fichiers .mdx des cours (voir content/README.md).
 * Noms en français, une seule syntaxe par composant : plus simple à écrire,
 * à la main comme pour la génération par IA. Quiz et labs ne sont pas des
 * composants : ce sont des étapes du programme (quiz.yaml, lab.yaml).
 */
export function getMdxComponents(): MDXComponents {
  return {
    pre: CodeBlock,
    Encadre: Callout,
    Video,
    Schema,
    Etapes: Steps,
    Etape: Step,
  };
}
