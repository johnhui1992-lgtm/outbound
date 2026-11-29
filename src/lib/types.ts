export type PlaceType = "harbour" | "hike" | "park" | "seasonal" | "beach";

export type District = "Hong Kong Island" | "Kowloon" | "New Territories" | "Outlying Islands";

export interface Place {
  id: string;
  /** English / seed name (secondary on cards when Chinese present) */
  name: string;
  /** Chinese display name — primary on cards when set (Google zh-HK or seed) */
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
  /** WGS84 for pin placement */
  lat: number;
  lng: number;
  accent: string;
  packingHint?: string;
  thumb: string;
  /** Prefer showing a label when selected / featured */
  mapLabel?: boolean;
  /** Google Places resource id (places/…) when enriched */
  googlePlaceId?: string;
  /** Google Places photo resource name for proxy */
  googlePhotoName?: string;
  /** True when name/photo came from Google Places */
  fromGoogle?: boolean;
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
