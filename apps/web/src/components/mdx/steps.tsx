export function Steps({ children }: { children: React.ReactNode }) {
  return <div className="ml-3.5 border-l pl-7 [counter-reset:step]">{children}</div>;
}

export function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative pb-8 last:pb-0 [counter-increment:step]">
      <span className="absolute top-0 -left-[2.65rem] flex size-7 items-center justify-center rounded-full border bg-background font-mono text-xs font-semibold text-primary before:content-[counter(step)]" />
      <h3 className="!mt-0 text-base font-semibold text-foreground">{title}</h3>
      <div className="mt-2 [&>*+*]:mt-4">{children}</div>
    </div>
  );
}
