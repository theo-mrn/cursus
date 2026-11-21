import { CircleHelp, FileText, FlaskConical, PlayCircle } from "lucide-react";
import type { LessonType } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const icons = { lecon: FileText, video: PlayCircle, quiz: CircleHelp, lab: FlaskConical } as const;

export function LessonTypeIcon({ type, className }: { type: LessonType; className?: string }) {
  const Icon = icons[type];
  return <Icon className={cn("size-4", className)} aria-hidden />;
}
