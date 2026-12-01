import type { CategoryFilter, Place, PlaceType, Prefs } from "./types";

export const TYPE_LABELS: Record<PlaceType, string> = {
  harbour: "Harbour",
  hike: "行山",
  park: "Park",
  seasonal: "Seasonal",
  beach: "Beach",
};

/** 12 real HK family weekend spots — harbour, light hikes, parks, seasonal. */
export const PLACES: Place[] = [
  {
    id: "west-kowloon-promenade",
    name: "West Kowloon Promenade",
    nameZh: "西九海濱",
    type: "harbour",
    district: "Kowloon",
    area: "West Kowloon",
    blurb: "Wide lawns and harbour breeze — stroller-easy golden-hour stroll.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
    lat: 22.3015,
    lng: 114.157,
    accent: "#2a9d9a",
    thumb: "/thumbs/t2.jpg",
    packingHint: "Light jacket for harbour wind",
    shortWalk: true,
  },
  {
    id: "avenue-of-stars",
    name: "Avenue of Stars",
    nameZh: "星光大道",
    type: "harbour",
    district: "Kowloon",
    area: "Tsim Sha Tsui",
    blurb: "Skyline promenade with room to pause — classic weekend harbour loop.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
    lat: 22.293,
    lng: 114.1733,
    accent: "#2a6f97",
    thumb: "/thumbs/t1.jpg",
    packingHint: "Sunglasses for glare off the water",
    shortWalk: true,
  },
  {
    id: "dragon-back",
    name: "Dragon’s Back (to Big Wave)",
    nameZh: "龍脊",
    type: "hike",
    district: "Hong Kong Island",
    area: "Shek O",
    blurb: "Ridge walk with sea views — doable in short stretches with a carrier.",
    minAge: 1.5,
    maxAge: 99,
    softPlay: false,
    lat: 22.243,
    lng: 114.241,
    accent: "#7a8f5a",
    thumb: "/thumbs/t5.jpg",
    packingHint: "Extra water + sun hat",
  },
  {
    id: "high-west",
    name: "High West Picnic Trail",
    nameZh: "西高山",
    type: "hike",
    district: "Hong Kong Island",
    area: "The Peak",
    blurb: "Gentle Peak-side path — picnic spots and city-meets-hill views.",
    minAge: 2,
    maxAge: 99,
    softPlay: false,
    lat: 22.272,
    lng: 114.138,
    accent: "#3a5a40",
    thumb: "/thumbs/t3.jpg",
    packingHint: "Picnic mat + snacks",
  },
  {
    id: "quarry-bay-park",
    name: "Quarry Bay Park",
    nameZh: "鰂魚涌公園",
    type: "park",
    district: "Hong Kong Island",
    area: "Quarry Bay",
    blurb: "Harbour path plus playground — mix a short walk with playtime.",
    minAge: 1,
    maxAge: 12,
    softPlay: false,
    lat: 22.2895,
    lng: 114.214,
    accent: "#468faf",
    thumb: "/thumbs/t4.jpg",
    shortWalk: true,
  },
  {
    id: "hong-kong-park",
    name: "Hong Kong Park",
    nameZh: "香港公園",
    type: "park",
    district: "Hong Kong Island",
    area: "Central",
    blurb: "Aviary, lakes, and shade — a calm island of green above Central.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
    lat: 22.2775,
    lng: 114.1618,
    accent: "#2d6a4f",
    thumb: "/thumbs/t6.jpg",
    packingHint: "Wipes after playground",
    shortWalk: true,
  },
  {
    id: "nan-lian-garden",
    name: "Nan Lian Garden",
    nameZh: "南蓮園池",
    type: "park",
    district: "Kowloon",
    area: "Diamond Hill",
    blurb: "Quiet Tang-style garden — ponds, timber bridges, easy pacing.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
    lat: 22.339,
    lng: 114.205,
    accent: "#5c7a5a",
    thumb: "/thumbs/t3.jpg",
    shortWalk: true,
  },
  {
    id: "ngong-ping",
    name: "Ngong Ping Village & Trail",
    nameZh: "昂坪",
    type: "hike",
    district: "Outlying Islands",
    area: "Lantau",
    blurb: "Cable car or bus up — short village walks with open sky.",
    minAge: 2,
    maxAge: 99,
    softPlay: false,
    lat: 22.255,
    lng: 113.904,
    accent: "#c46a3a",
    thumb: "/thumbs/t5.jpg",
    packingHint: "Layers for cooler hill air",
  },
  {
    id: "repulse-bay",
    name: "Repulse Bay Beach",
    nameZh: "淺水灣",
    type: "beach",
    district: "Hong Kong Island",
    area: "Repulse Bay",
    blurb: "Sandy stretch with toilets nearby — paddle and rest under umbrellas.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
    lat: 22.236,
    lng: 114.196,
    accent: "#3d7ea6",
    thumb: "/thumbs/t1.jpg",
    packingHint: "Swim nappy + sunscreen",
    shortWalk: true,
  },
  {
    id: "harbour-christmas",
    name: "Victoria Harbour Christmas lights",
    nameZh: "維港聖誕燈飾",
    type: "seasonal",
    district: "Kowloon",
    area: "Central & Tsim Sha Tsui",
    blurb: "Seasonal harbour illuminations — evening stroll when the skyline glows.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
    lat: 22.2935,
    lng: 114.169,
    accent: "#1b4965",
    thumb: "/thumbs/featured-harbour.jpg?v=3",
    packingHint: "Warm layer after dusk",
    seasonalNote: "Nov–Jan evenings",
  },
  {
    id: "clearwater-bay",
    name: "Clear Water Bay Country Park",
    nameZh: "清水灣郊野公園",
    type: "hike",
    district: "New Territories",
    area: "Clear Water Bay",
    blurb: "Coastal paths and lookouts — pick a short loop, then a snack stop.",
    minAge: 2,
    maxAge: 99,
    softPlay: false,
    lat: 22.28,
    lng: 114.295,
    accent: "#2d6a4f",
    thumb: "/thumbs/t4.jpg",
    packingHint: "Bug spray + water",
  },
  {
    id: "kai-tak-runway-park",
    name: "Kai Tak Runway Park",
    nameZh: "啟德跑道公園",
    type: "park",
    district: "Kowloon",
    area: "Kai Tak",
    blurb: "Open runway lawns by the water — room to run, kite, and sit.",
    minAge: 1,
    maxAge: 99,
    softPlay: false,
    lat: 22.309,
    lng: 114.213,
    accent: "#2a9d9a",
    thumb: "/thumbs/t6.jpg",
    shortWalk: true,
  },
];

export const ALL_DISTRICTS = [
  "Hong Kong Island",
  "Kowloon",
  "New Territories",
  "Outlying Islands",
] as const;

export const DEFAULT_PREFS: Prefs = {
  avoidSoftPlay: true,
  districts: [...ALL_DISTRICTS],
};

export const CATEGORY_CHIPS: { id: CategoryFilter; label: string }[] = [
  { id: "short-walk", label: "Short walk" },
  { id: "harbour-hike", label: "Harbour 行山" },
  { id: "seasonal", label: "Seasonal" },
  { id: "more", label: "More" },
];

function matchesCategory(place: Place, category: CategoryFilter): boolean {
  switch (category) {
    case "short-walk":
      return Boolean(place.shortWalk) || place.type === "park" || place.type === "beach";
    case "harbour-hike":
      return place.type === "harbour" || place.type === "hike";
    case "seasonal":
      return place.type === "seasonal";
    case "more":
      return true;
  }
}

export function filterPlaces(
  age: number,
  prefs: Prefs,
  category: CategoryFilter = "more",
  excludeId?: string,
): Place[] {
  return PLACES.filter((p) => {
    if (excludeId && p.id === excludeId) return false;
    if (age < p.minAge || age > p.maxAge) return false;
    if (prefs.avoidSoftPlay && p.softPlay) return false;
    if (prefs.districts.length > 0 && !prefs.districts.includes(p.district)) return false;
    if (!matchesCategory(p, category)) return false;
    return true;
  });
}

export function pickSuggestion(
  age: number,
  prefs: Prefs,
  category: CategoryFilter = "more",
  excludeId?: string,
  seed?: number,
): Place | null {
  const pool = filterPlaces(age, prefs, category, excludeId);
  if (pool.length === 0) {
    const fallback = filterPlaces(
      age,
      { ...prefs, districts: [...ALL_DISTRICTS] },
      category,
      excludeId,
    );
    if (fallback.length === 0) return null;
    const i = Math.floor(Math.abs(seed ?? Date.now())) % fallback.length;
    return fallback[i] ?? null;
  }
  const i = Math.floor(Math.abs(seed ?? Date.now())) % pool.length;
  return pool[i] ?? null;
}

export function getPlace(id: string): Place | undefined {
  return PLACES.find((p) => p.id === id);
}
