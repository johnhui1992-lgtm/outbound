import type { Place, PlaceType, Prefs } from "./types";

export const TYPE_LABELS: Record<PlaceType, string> = {
  harbour: "Harbour",
  hike: "行山",
  park: "Park",
  seasonal: "Seasonal",
  beach: "Beach",
};

/** 10 real HK family weekend spots — harbour, light hikes, parks, seasonal. */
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
    packingHint: "Light jacket for harbour wind",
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
    packingHint: "Sunglasses for glare off the water",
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
    packingHint: "Wipes after playground",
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
    packingHint: "Swim nappy + sunscreen",
  },
  {
    id: "harbour-christmas",
    name: "Harbour Christmas Lights",
    nameZh: "維港聖誕燈飾",
    type: "seasonal",
    district: "Kowloon",
    area: "Tsim Sha Tsui / West Kowloon",
    blurb: "Seasonal harbour illuminations — evening stroll when the skyline glows.",
    minAge: 0,
    maxAge: 99,
    softPlay: false,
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

export function filterPlaces(age: number, prefs: Prefs, excludeId?: string): Place[] {
  return PLACES.filter((p) => {
    if (excludeId && p.id === excludeId) return false;
    if (age < p.minAge || age > p.maxAge) return false;
    if (prefs.avoidSoftPlay && p.softPlay) return false;
    if (prefs.districts.length > 0 && !prefs.districts.includes(p.district)) return false;
    return true;
  });
}

export function pickSuggestion(
  age: number,
  prefs: Prefs,
  excludeId?: string,
  seed?: number,
): Place | null {
  const pool = filterPlaces(age, prefs, excludeId);
  if (pool.length === 0) {
    const fallback = filterPlaces(age, { ...prefs, districts: [...ALL_DISTRICTS] }, excludeId);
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
