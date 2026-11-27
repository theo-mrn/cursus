import Link from "next/link";
import { BookOpen, Clock, FlaskConical } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, levelTone } from "@/components/ui/cursus-badge";
import type { TrackMeta } from "@/lib/content/types";
import { formatDuration } from "@/lib/format";
import { CourseCover } from "./cover";
import { ProgressBar } from "./progress";

export function CourseCard({ track, done }: { track: TrackMeta; done?: number }) {
  const progress = done !== undefined && track.lessons.length ? (done / track.lessons.length) * 100 : undefined;
  const labs = track.lessons.filter((l) => l.lab || l.type === "lab").length;
  return (
    <Link href={track.href} className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <Card className="h-full pt-0 transition-colors group-hover:ring-foreground/20">
        <CourseCover command={track.command} />
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge tone={levelTone(track.level)}>{track.level.split(" ")[0]}</Badge>
            <span className="text-xs text-muted-foreground">{track.category}</span>
          </div>
          <CardTitle className="text-base">{track.title}</CardTitle>
          <CardDescription>{track.tagline}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-4">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="size-3.5" />
              {track.modules.length} chapitres
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" />
              {formatDuration(track.duration)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FlaskConical className="size-3.5" />
              {labs} labs
            </span>
          </div>
          {progress !== undefined && <ProgressBar value={progress} label="Ta progression" />}
        </CardContent>
      </Card>
    </Link>
  );
}

export function UpcomingCourseCard({ title, tagline, category, command }: { title: string; tagline: string; category: string; command: string }) {
  return (
    <Card className="h-full pt-0 opacity-60">
      <CourseCover command={command} />
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge>Bientôt</Badge>
          <span className="text-xs text-muted-foreground">{category}</span>
        </div>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{tagline}</CardDescription>
      </CardHeader>
    </Card>
  );
}
