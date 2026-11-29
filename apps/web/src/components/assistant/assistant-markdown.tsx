"use client";

import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils";

function CodeBlock({ children, language }: { children: string; language?: string }) {
  return (
    <div data-theme="dark" className="overflow-hidden rounded-lg border bg-term">
      <div className="flex items-center justify-between border-b py-1 pr-1 pl-3 text-xs text-muted-foreground">
        <span className="font-mono">{language ?? "code"}</span>
        <CopyButton text={children} label="Copier le code" className="rounded-md px-2 py-0.5 hover:bg-muted" />
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12.5px] leading-[19px] text-foreground">
        <code>{children}</code>
      </pre>
    </div>
  );
}

const components: Components = {
  p: ({ children }) => <p className="[&:not(:first-child)]:mt-2.5">{children}</p>,
  ul: ({ children }) => <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 marker:text-muted-foreground">{children}</ul>,
  ol: ({ children }) => <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 marker:text-muted-foreground">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer noopener" className="text-cyan underline underline-offset-2 hover:no-underline">
      {children}
    </a>
  ),
  h1: ({ children }) => <p className="mt-3 font-semibold">{children}</p>,
  h2: ({ children }) => <p className="mt-3 font-semibold">{children}</p>,
  h3: ({ children }) => <p className="mt-3 font-semibold">{children}</p>,
  blockquote: ({ children }) => <blockquote className="mt-2 border-l-2 pl-3 text-muted-foreground">{children}</blockquote>,
  table: ({ children }) => (
    <div className="mt-2 overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-[13px] [&_td]:border-t [&_td]:px-2.5 [&_td]:py-1.5 [&_th]:bg-muted/50 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-medium">{children}</table>
    </div>
  ),
  // Les blocs de code arrivent comme <pre><code class="language-x">.
  pre: ({ children }) => <div className="mt-2.5">{children}</div>,
  code: ({ className, children }) => {
    const text = String(children ?? "");
    const language = /language-(\w+)/.exec(className ?? "")?.[1];
    if (language || text.includes("\n")) return <CodeBlock language={language}>{text.replace(/\n$/, "")}</CodeBlock>;
    return <code className="rounded-sm bg-muted px-1 py-px font-mono text-[0.85em] text-foreground">{text}</code>;
  },
};

const plugins = [remarkGfm];

/** Réponse de l'assistant : Markdown sans HTML brut. Mémoïsé : seul le message en cours d'écriture est ré-analysé. */
export const AssistantMarkdown = memo(function AssistantMarkdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn("text-sm leading-relaxed text-foreground", className)}>
      <ReactMarkdown remarkPlugins={plugins} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
});
