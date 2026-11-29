/** Local calendar helpers (Asia/Hong_Kong–friendly date keys). */

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = x.getDay(); // 0 Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function nextSaturday(from = new Date()): Date {
  const x = new Date(from);
  x.setHours(12, 0, 0, 0);
  const day = x.getDay();
  const add = day === 6 ? 0 : (6 - day + 7) % 7;
  x.setDate(x.getDate() + add);
  return x;
}

export function weekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function formatWeekday(d: Date, locale = "en-HK"): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(d);
}

export function formatDayMonth(d: Date, locale = "en-HK"): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(d);
}

export function formatLongDate(d: Date, locale = "en-HK"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(d);
}
