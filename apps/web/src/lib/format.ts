/** 7 → « 07 » (numéros de chapitre, minutes…). */
export const pad = (n: number) => String(n).padStart(2, "0");

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${pad(m)}` : `${h} h`;
}

const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });

export function formatRelative(date: Date, now = new Date()) {
  const diff = (date.getTime() - now.getTime()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds) return rtf.format(Math.round(diff / seconds), unit);
  }
  return "à l'instant";
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count > 1 ? plural : singular}`;
}

/** Durée en ms → « m:ss » ou « h:mm:ss » (minuteur des labs). */
export function formatClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

/** Retire le préfixe redondant « Lab : » et met une majuscule initiale. */
export function cleanLabTitle(title: string) {
  const stripped = title.replace(/^lab\s*:\s*/i, "").trim();
  return stripped ? stripped[0].toUpperCase() + stripped.slice(1) : title;
}
