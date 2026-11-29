import type { Metadata } from "next";
import Link from "next/link";
import { Server, SquareTerminal } from "lucide-react";
import { CourseCover } from "@/components/course/cover";
import { Page, PageHeading } from "@/components/shell/page";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getPlaygrounds } from "@/lib/content/labs";

export const metadata: Metadata = { title: "Playgrounds" };

/** Environnements libres : un cluster et un terminal, sans questions. */
export default function PlaygroundsPage() {
  const playgrounds = getPlaygrounds();
  return (
    <Page>
      <PageHeading
        title="Playgrounds"
        description="Un cluster rien qu'à toi, sans exercice ni vérification. Pour tester une commande, reproduire un problème ou t'entraîner librement."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {playgrounds.map((p) => (
          <Card key={p.id} className="pt-0">
            <CourseCover command="kubectl get nodes" />
            <CardHeader>
              <Badge variant="secondary" className="mb-1">
                Kubernetes
              </Badge>
              <CardTitle className="text-base">{p.title}</CardTitle>
              <CardDescription>{p.description}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Server className="size-3.5" />
                {p.nodes.join(", ")}
              </p>
            </CardContent>
            <CardFooter>
              <Link href={p.href} className={buttonVariants({ variant: "outline", className: "w-full" })}>
                <SquareTerminal data-icon="inline-start" />
                Ouvrir le terminal
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </Page>
  );
}
