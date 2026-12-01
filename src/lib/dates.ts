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

export function formatMonthYear(d: Date, locale = "en-HK"): string {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(d);
}

/** Uppercase month label for agenda headers, e.g. DECEMBER */
export function formatMonthUpper(d: Date, locale = "en-HK"): string {
  return new Intl.DateTimeFormat(locale, { month: "long" }).format(d).toUpperCase();
}

export function formatMonthShort(d: Date, locale = "en-HK"): string {
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 12, 0, 0, 0);
}

export function addMonths(d: Date, delta: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1, 12, 0, 0, 0);
}

export function sameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export type MonthCell = {
  date: Date;
  key: string;
  inMonth: boolean;
};

/**
 * Monday-start month grid.
 * Uses as many weeks as needed to cover the month, capped at 5
 * (clip a 6th week when a month would otherwise need six).
 */
export function monthGrid(anchor: Date): MonthCell[] {
  const first = startOfMonth(anchor);
  const start = startOfWeek(first);
  const lastOfMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12, 0, 0, 0);
  const lastWeekStart = startOfWeek(lastOfMonth);
  const end = new Date(lastWeekStart);
  end.setDate(lastWeekStart.getDate() + 6);
  end.setHours(12, 0, 0, 0);
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysNeeded = Math.round((end.getTime() - start.getTime()) / msPerDay) + 1;
  const length = Math.min(Math.max(daysNeeded, 7), 35); // 1–5 weeks
  return Array.from({ length }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    date.setHours(12, 0, 0, 0);
    return {
      date,
      key: toDateKey(date),
      inMonth: sameMonth(date, first),
    };
  });
}

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** Upcoming/current Sunday date key from `from` (weekend end for clear-on). */
export function sundayOfWeek(from = new Date()): string {
  const x = new Date(from);
  x.setHours(12, 0, 0, 0);
  const day = x.getDay();
  const add = day === 0 ? 0 : 7 - day;
  x.setDate(x.getDate() + add);
  return toDateKey(x);
}

/** Format "HH:mm" (24h) as e.g. 10:30 AM */
export function formatTimeLabel(time: string, locale = "en-HK"): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return time;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min)) return time;
  const d = new Date(2000, 0, 1, h, min);
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(d);
}

export function formatAgendaDay(d: Date, locale = "en-HK"): string {
  const wd = formatWeekday(d, locale);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric" }).format(d);
  return `${wd} ${day}`;
}
