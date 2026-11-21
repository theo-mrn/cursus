import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="font-mono text-sm text-primary">404 · NotFound</p>
      <h1 className="text-2xl font-bold">Cette page n&apos;existe pas</h1>
      <p className="text-muted-foreground">
        Comme un Pod sans Service : on ne la trouve pas. Retourne au tableau de bord pour continuer.
      </p>
      <Link href="/" className={buttonVariants()}>
        Retour au tableau de bord
      </Link>
    </main>
  );
}
