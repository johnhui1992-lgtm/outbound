import type { CalendarEvent, PackingItem, Prefs } from "./types";
import { DEFAULT_PREFS } from "./places";

const KEYS = {
  prefs: "outbound.v2.prefs",
  /** v3 = weekend seed (two events per week: Sat + Sun) */
  events: "outbound.v3.weekend-events",
  packing: "outbound.v2.packing",
  age: "outbound.v2.age",
} as const;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota */
  }
}

export function loadPrefs(): Prefs {
  const p = readJson<Partial<Prefs>>(KEYS.prefs, {});
  return {
    avoidSoftPlay: p.avoidSoftPlay ?? DEFAULT_PREFS.avoidSoftPlay,
    districts: p.districts?.length ? p.districts : [...DEFAULT_PREFS.districts],
  };
}

export function savePrefs(prefs: Prefs) {
  writeJson(KEYS.prefs, prefs);
}

export function loadEvents(): CalendarEvent[] {
  return readJson<CalendarEvent[]>(KEYS.events, []);
}

export function saveEvents(events: CalendarEvent[]) {
  writeJson(KEYS.events, events);
}

export function loadPacking(): PackingItem[] {
  return readJson<PackingItem[]>(KEYS.packing, ["water", "snacks", "wipes"]);
}

export function savePacking(items: PackingItem[]) {
  writeJson(KEYS.packing, items);
}

export function loadAge(): number {
  if (typeof window === "undefined") return 2.5;
  const raw = localStorage.getItem(KEYS.age);
  const n = raw ? Number(raw) : 2.5;
  return Number.isFinite(n) ? Math.min(12, Math.max(0.5, n)) : 2.5;
}

export function saveAge(age: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.age, String(age));
}
