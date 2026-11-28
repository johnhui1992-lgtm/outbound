/** Calendar / week helpers (local timezone). */

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toKey(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

export function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatKey(d: Date) {
  return toKey(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Monday-start week containing `date`. */
export function weekDays(date: Date): Date[] {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 Sun
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday);
    x.setDate(monday.getDate() + i);
    return x;
  });
}

/** Nearest Saturday: today if Sat, else previous Sat when Sun, else upcoming Sat. */
export function thisSaturday(from = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const day = d.getDay();
  if (day === 6) return d;
  if (day === 0) {
    d.setDate(d.getDate() - 1);
    return d;
  }
  d.setDate(d.getDate() + (6 - day));
  return d;
}

export function monthLabel(y: number, m: number) {
  return new Date(y, m, 1).toLocaleString("en-HK", { month: "long", year: "numeric" });
}

export function dayShort(d: Date) {
  return d.toLocaleString("en-HK", { weekday: "short" });
}

export function dayLabel(d: Date) {
  return d.toLocaleString("en-HK", { weekday: "short", day: "numeric" });
}
