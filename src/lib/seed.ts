import { addMonths, monthGrid, startOfMonth, toDateKey } from "./dates";
import { PLACES } from "./places";
import type { CalendarEvent } from "./types";

/** Rotating default outing times for seeded weekend events */
const SEED_TIMES = ["09:00", "10:30", "15:00", "16:30", "18:30", "11:00", "14:00", "17:00"] as const;

/**
 * Mock weekend agenda: two outings per week (Sat + Sun) for the given months,
 * cycling through real HK places with day times.
 */
export function seedWeekendEvents(months: Date[]): CalendarEvent[] {
  const placeIds = PLACES.map((p) => p.id);
  let cursor = 0;
  const out: CalendarEvent[] = [];
  const seen = new Set<string>();

  for (const month of months) {
    for (const cell of monthGrid(startOfMonth(month))) {
      if (!cell.inMonth) continue;
      const weekday = cell.date.getDay(); // 0 Sun, 6 Sat
      if (weekday !== 0 && weekday !== 6) continue;
      if (seen.has(cell.key)) continue;
      seen.add(cell.key);
      const placeId = placeIds[cursor % placeIds.length]!;
      const time = SEED_TIMES[cursor % SEED_TIMES.length]!;
      cursor += 1;
      out.push({
        id: `seed-${cell.key}`,
        date: cell.key,
        placeId,
        time,
      });
    }
  }

  return out.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

/** Seed around an anchor month (±1) so month nav still shows weekend dots. */
export function seedAroundMonth(anchor: Date): CalendarEvent[] {
  const base = startOfMonth(anchor);
  return seedWeekendEvents([addMonths(base, -1), base, addMonths(base, 1)]);
}

export function firstWeekendKey(anchor: Date): string {
  const base = startOfMonth(anchor);
  for (const cell of monthGrid(base)) {
    if (!cell.inMonth) continue;
    const weekday = cell.date.getDay();
    if (weekday === 6 || weekday === 0) return cell.key;
  }
  return toDateKey(base);
}
