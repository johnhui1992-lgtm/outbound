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
  placeId: string;
};

export type PackingItem = "water" | "snacks" | "wipes";

export type PersonalTodo = {
  id: string;
  text: string;
  done: boolean;
};
