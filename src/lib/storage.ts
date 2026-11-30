import { sundayOfWeek, toDateKey } from "./dates";
import type { CalendarEvent, PackingItem, PersonalTodo, Prefs } from "./types";
import { DEFAULT_PREFS } from "./places";

const KEYS = {
  prefs: "outbound.v2.prefs",
  /** v4 = weekend seed with times + custom events */
  events: "outbound.v4.weekend-events",
  packing: "outbound.v2.packing",
  age: "outbound.v2.age",
  todos: "outbound.v4.personal-todos",
  visited: "outbound.v5.visited-places",
  favorites: "outbound.v5.favorite-places",
  home: "outbound.v6.home-location",
} as const;

/** Default home for Soft-glass G2 travel-time cues. */
export const DEFAULT_HOME = "Kowloon Tong";

export type VisitedPlace = {
  placeId: string;
  /** YYYY-MM-DD last visit */
  date: string;
};

/** Seed history so ✓ Been markers show on first load (mock A). */
export const DEFAULT_VISITED: VisitedPlace[] = [
  { placeId: "hong-kong-park", date: "2026-11-22" },
  { placeId: "west-kowloon-promenade", date: "2026-11-15" },
  { placeId: "quarry-bay-park", date: "2026-09-12" },
];

export const DEFAULT_TODOS: PersonalTodo[] = [
  { id: "todo-pack", text: "Pack wipes + spare clothes", done: false },
  {
    id: "todo-ferry",
    text: "Book ferry Sat morning",
    done: true,
    clearOn: sundayOfWeek(new Date()),
  },
  { id: "todo-camera", text: "Charge camera battery", done: false },
];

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

function normalizeEvent(raw: Partial<CalendarEvent> & { placeId?: string }): CalendarEvent | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.date !== "string") return null;
  const time =
    typeof raw.time === "string" && /^\d{1,2}:\d{2}$/.test(raw.time) ? raw.time : "10:30";
  const title = typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : undefined;
  const placeId = typeof raw.placeId === "string" && raw.placeId ? raw.placeId : undefined;
  if (!placeId && !title) return null;
  return { id: raw.id, date: raw.date, time, placeId, title };
}

export function loadEvents(): CalendarEvent[] {
  const raw = readJson<unknown[]>(KEYS.events, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((e) => normalizeEvent(e as Partial<CalendarEvent>))
    .filter((e): e is CalendarEvent => Boolean(e));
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
  return Number.isFinite(n) ? Math.min(12, Math.max(0, n)) : 2.5;
}

export function saveAge(age: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.age, String(age));
}

/** Drop done todos whose clearOn Sunday has passed (end-of-weekend clear). */
export function purgeDoneTodos(todos: PersonalTodo[], now = new Date()): PersonalTodo[] {
  const today = toDateKey(now);
  return todos.filter((t) => {
    if (!t.done) return true;
    if (!t.clearOn) return true;
    return today <= t.clearOn;
  });
}

export function loadTodos(): PersonalTodo[] {
  const todos = readJson<PersonalTodo[] | null>(KEYS.todos, null);
  const base = !todos
    ? DEFAULT_TODOS.map((t) => ({ ...t }))
    : todos
        .filter((t) => t && typeof t.id === "string" && typeof t.text === "string")
        .map((t) => ({
          id: t.id,
          text: t.text,
          done: Boolean(t.done),
          clearOn: typeof t.clearOn === "string" ? t.clearOn : undefined,
        }));
  return purgeDoneTodos(base);
}

export function saveTodos(todos: PersonalTodo[]) {
  writeJson(KEYS.todos, todos);
}

export function loadVisited(): VisitedPlace[] {
  const raw = readJson<VisitedPlace[] | null>(KEYS.visited, null);
  if (!raw || !Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_VISITED.map((v) => ({ ...v }));
  }
  return raw
    .filter((v) => v && typeof v.placeId === "string" && typeof v.date === "string")
    .map((v) => ({ placeId: v.placeId, date: v.date }));
}

export function saveVisited(visited: VisitedPlace[]) {
  writeJson(KEYS.visited, visited);
}

/** Seed a few favorites so ★ state matches mock A on first load. */
export const DEFAULT_FAVORITES = [
  "west-kowloon-promenade",
  "quarry-bay-park",
  "hong-kong-park",
];

export function loadFavorites(): string[] {
  if (typeof window === "undefined") return [...DEFAULT_FAVORITES];
  const raw = localStorage.getItem(KEYS.favorites);
  if (raw === null) return [...DEFAULT_FAVORITES];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...DEFAULT_FAVORITES];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [...DEFAULT_FAVORITES];
  }
}

export function saveFavorites(ids: string[]) {
  writeJson(KEYS.favorites, ids);
}

export function loadHome(): string {
  if (typeof window === "undefined") return DEFAULT_HOME;
  const raw = localStorage.getItem(KEYS.home);
  if (raw === null) return DEFAULT_HOME;
  const trimmed = raw.trim();
  return trimmed || DEFAULT_HOME;
}

export function saveHome(home: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.home, home.trim() || DEFAULT_HOME);
}
