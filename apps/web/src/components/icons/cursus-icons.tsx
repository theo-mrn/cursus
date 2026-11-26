import type { SVGProps } from "react";
import type { LessonType } from "@/lib/content/types";

/* Icônes Cursus (design system, assets/Icons) : trait 1.75, grille 24px,
   currentColor. Tracés copiés tels quels. */
type P = SVGProps<SVGSVGElement>;
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const ChapterIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M6 3h9l3 3v15H6z" />
    <path d="M9 10h6M9 14h6M9 18h3" />
  </svg>
);
export const ClockIcon = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const LabIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
  </svg>
);
export const PlayIcon = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M10 9.5v5l4.5-2.5z" />
  </svg>
);
export const ContainerIcon = (p: P) => (
  <svg {...base} {...p}>
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
    <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
  </svg>
);
export const QuizIcon = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2.5" />
    <path d="M8 12.5l2.5 2.5L16 9.5" />
  </svg>
);
/** terminal.svg */
export const TerminalIcon = (p: P) => (
  <svg {...base} {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M7 9.5l3 2.5-3 2.5M12.5 15H17" />
  </svg>
);
/** pipeline.svg */
export const PipelineIcon = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
    <path d="M7 12h3M14 12h3" />
  </svg>
);

/** Libellé court du type de leçon, comme dans le programme des maquettes. */
export const LESSON_KIND: Record<LessonType, string> = { lecon: "leçon", video: "vidéo", quiz: "quiz", lab: "lab" };
