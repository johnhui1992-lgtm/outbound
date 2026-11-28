import type { Prefs, UserEvent } from "./types";

const PREFS_KEY = "outbound.prefs.v1";
const EVENTS_KEY = "outbound.events.v1";

export const DEFAULT_PREFS: Prefs = {
  childAge: 2.5,
  childLabel: "Son",
  favouriteTypes: ["harbour", "hike", "park", "seasonal", "beach"],
  avoidSoftPlay: true,
  districts: [],
  beenIds: [],
};

export function loadPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: Prefs): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function loadEvents(): UserEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UserEvent[];
  } catch {
    return [];
  }
}

export function saveEvents(events: UserEvent[]): void {
  localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
}
