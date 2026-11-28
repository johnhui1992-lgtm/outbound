export type PlaceType = "harbour" | "hike" | "park" | "seasonal" | "beach";

export type District = "Hong Kong Island" | "Kowloon" | "New Territories" | "Outlying Islands";

export interface Place {
  id: string;
  name: string;
  nameZh?: string;
  type: PlaceType;
  district: District;
  area: string;
  blurb: string;
  minAge: number;
  maxAge: number;
  softPlay: boolean;
  /** Legacy stylised-map position 0–100 (kept for reference) */
  x: number;
  y: number;
  /** WGS84 for Google Maps */
  lat: number;
  lng: number;
  accent: string;
  packingHint?: string;
  thumb: string;
  /** Prefer showing a label when selected / featured */
  mapLabel?: boolean;
}

export interface Prefs {
  childAge: number;
  childLabel: string;
  favouriteTypes: PlaceType[];
  avoidSoftPlay: boolean;
  districts: District[];
  beenIds: string[];
}

export interface UserEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  note?: string;
  placeId?: string;
}
