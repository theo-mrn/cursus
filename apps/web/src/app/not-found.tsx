import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function NotFound() {
  return (
    <div className="flex h-full min-h-[70vh] items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileQuestion />
          </EmptyMedia>
          <EmptyTitle className="text-lg">Cette page n&apos;existe pas</EmptyTitle>
          <EmptyDescription>
            Le lien est peut-être ancien, ou la page a changé d&apos;adresse. Kubernetes dirait&nbsp;:{" "}
            <code className="rounded-sm bg-muted px-1 py-px font-mono text-[0.85em] text-foreground">NotFound</code>.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants()}>
            <ArrowLeft data-icon="inline-start" />
            Retour à mon espace
          </Link>
        </EmptyContent>
      </Empty>
    </div>
  );
}
