/** Étapes numérotées d'une leçon : une pastille numérotée reliée par un trait. */
export function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="!my-6 flex !list-none flex-col !p-0 [counter-reset:step]">{children}</ol>;
}

export function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="relative !m-0 flex gap-4 pb-6 [counter-increment:step] last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:top-8 [&:not(:last-child)]:before:bottom-1 [&:not(:last-child)]:before:left-[13px] [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-white/10">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-white/12 bg-card font-mono text-xs font-semibold text-foreground before:content-[counter(step)]" />
      <div className="flex min-w-0 flex-col gap-1 pt-0.5">
        <strong className="font-semibold text-foreground">{title}</strong>
        <div className="text-[15px] leading-6 text-muted-foreground [&>*+*]:mt-2">{children}</div>
      </div>
    </li>
  );
}
