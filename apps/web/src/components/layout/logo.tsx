import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z" />
          <path d="M12 8v8M8.5 10l7 4M15.5 10l-7 4" strokeLinecap="round" />
        </svg>
      </span>
      <span className="hidden md:inline">{siteConfig.name}</span>
    </Link>
  );
}
