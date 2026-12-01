export type PlaceType = "harbour" | "hike" | "park" | "seasonal" | "beach";

export type District =
  | "Hong Kong Island"
  | "Kowloon"
  | "New Territories"
  | "Outlying Islands";

export type CategoryFilter = "short-walk" | "harbour-hike" | "seasonal" | "more";

export type Place = {
  id: string;
  name: string;
  nameZh: string;
  type: PlaceType;
  district: District;
  area: string;
  blurb: string;
  minAge: number;
  maxAge: number;
  softPlay: boolean;
  lat: number;
  lng: number;
  accent: string;
  thumb: string;
  packingHint?: string;
  seasonalNote?: string;
  shortWalk?: boolean;
};

export type Prefs = {
  avoidSoftPlay: boolean;
  districts: District[];
};

export type CalendarEvent = {
  id: string;
  date: string; // YYYY-MM-DD
  /** 24h "HH:mm" — shown on agenda as e.g. 10:30 AM */
  time: string;
  /** Seeded / suggested place outing */
  placeId?: string;
  /** Custom "add my own" title when placeId is absent */
  title?: string;
};

export type PackingItem = "water" | "snacks" | "wipes";

export type PersonalTodo = {
  id: string;
  text: string;
  done: boolean;
  /** Sunday YYYY-MM-DD when a done item should clear (end of that weekend) */
  clearOn?: string;
};
