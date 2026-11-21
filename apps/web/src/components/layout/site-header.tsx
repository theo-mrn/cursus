import { AssistantToggle } from "@/components/assistant/assistant-toggle";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 h-14 border-b bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/60">
      <div className="flex h-full items-center gap-4 px-4 sm:px-6">
        <Logo />
        <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <NavLinks />
        <div className="ml-auto flex items-center gap-1.5">
          <AssistantToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
