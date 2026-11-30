/** Smart-rules ranking + rough ETA for Soft-glass G2 (option A — no ML). */

import type { FreeHit } from "./freeSearch";

/** Rough home anchors for est. minutes (lat/lng). */
export const HOME_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  "kowloon tong": { lat: 22.337, lng: 114.176, label: "Kowloon Tong" },
  "九龍塘": { lat: 22.337, lng: 114.176, label: "Kowloon Tong" },
  "sai kung": { lat: 22.382, lng: 114.274, label: "Sai Kung" },
  "西貢": { lat: 22.382, lng: 114.274, label: "Sai Kung" },
  "tseung kwan o": { lat: 22.308, lng: 114.261, label: "Tseung Kwan O" },
  "將軍澳": { lat: 22.308, lng: 114.261, label: "Tseung Kwan O" },
  "sha tin": { lat: 22.383, lng: 114.188, label: "Sha Tin" },
  "沙田": { lat: 22.383, lng: 114.188, label: "Sha Tin" },
  "tsim sha tsui": { lat: 22.297, lng: 114.172, label: "Tsim Sha Tsui" },
  "尖沙咀": { lat: 22.297, lng: 114.172, label: "Tsim Sha Tsui" },
  "central": { lat: 22.281, lng: 114.155, label: "Central" },
  "中環": { lat: 22.281, lng: 114.155, label: "Central" },
  "admiralty": { lat: 22.279, lng: 114.165, label: "Admiralty" },
  "金鐘": { lat: 22.279, lng: 114.165, label: "Admiralty" },
};

const AREA_HINTS: { re: RegExp; lat: number; lng: number }[] = [
  { re: /kowloon tong|九龍塘|kowloon tsai|九龍仔/i, lat: 22.337, lng: 114.176 },
  { re: /hong kong park|香港公園|admiralty|金鐘/i, lat: 22.278, lng: 114.162 },
  { re: /clear water bay|清水灣|sai kung|西貢/i, lat: 22.27, lng: 114.29 },
  { re: /shing mun|城門|tsuen wan|荃灣/i, lat: 22.38, lng: 114.145 },
  { re: /west kowloon|西九|tsim sha tsui|尖沙咀/i, lat: 22.3, lng: 114.16 },
  { re: /quarry bay|鰂魚涌|tai koo|太古/i, lat: 22.287, lng: 114.21 },
  { re: /sha tin|沙田|ma on shan|馬鞍山/i, lat: 22.39, lng: 114.2 },
  { re: /tseung kwan o|將軍澳/i, lat: 22.31, lng: 114.26 },
  { re: /shek o|石澳|dragon|龍脊/i, lat: 22.23, lng: 114.25 },
  { re: /central|中環|wan chai|灣仔/i, lat: 22.28, lng: 114.16 },
  { re: /kowloon|九龍/i, lat: 22.32, lng: 114.18 },
];

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function resolveHome(home: string): { lat: number; lng: number; label: string } {
  const key = home.trim().toLowerCase();
  if (HOME_COORDS[key]) return HOME_COORDS[key]!;
  for (const [k, v] of Object.entries(HOME_COORDS)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  return HOME_COORDS["kowloon tong"]!;
}

function guessHitCoords(hit: FreeHit): { lat: number; lng: number } | null {
  if (typeof hit.lat === "number" && typeof hit.lng === "number") {
    return { lat: hit.lat, lng: hit.lng };
  }
  const hay = `${hit.title} ${hit.titleAlt || ""} ${hit.meta}`;
  for (const hint of AREA_HINTS) {
    if (hint.re.test(hay)) return { lat: hint.lat, lng: hint.lng };
  }
  return null;
}

/** Rough door-to-door minutes (transit-ish). */
export function estimateMinutesFromHome(hit: FreeHit, home: string): number {
  const origin = resolveHome(home);
  const dest = guessHitCoords(hit);
  if (!dest) {
    if (hit.kind === "hike") return 45;
    if (hit.kind === "event") return 35;
    return 30;
  }
  const km = haversineKm(origin, dest);
  // ~2.2 min/km + 12 min access overhead, clamp
  return Math.max(8, Math.min(90, Math.round(km * 2.2 + 12)));
}

export function formatEtaLine(mins: number, near: boolean): string {
  const eta = `~${mins} min from home`;
  return near ? `Near home · ${eta}` : eta;
}

export function isNearHome(mins: number): boolean {
  return mins <= 20;
}

export function isNatureIntent(q: string): boolean {
  return /nature|大自然|自然|explore|探索|outdoor|户外|行山|trail|公園|park|green|郊野|hike/i.test(
    q.trim(),
  );
}

export type RankContext = {
  age: number;
  home: string;
  beenOnly: boolean;
  favoriteIds: Set<string>;
  beenIds: Set<string>;
  query: string;
};

function scoreHit(hit: FreeHit, ctx: RankContext, been: boolean, fav: boolean, mins: number): number {
  let s = 0;
  if (fav) s += 40;
  if (been && !ctx.beenOnly) s += 8;
  if (been && ctx.beenOnly) s += 50;
  if (!been && ctx.beenOnly) s -= 1000;

  // Age: easy outdoor for toddlers
  if (ctx.age <= 3) {
    if (hit.kind === "spot") s += 18;
    if (hit.kind === "hike" && /easy|family|家樂|輕鬆|容易|gentle/i.test(`${hit.title} ${hit.meta}`))
      s += 22;
    if (hit.kind === "hike" && /demanding|困難|費力|dragon|龍脊/i.test(`${hit.title} ${hit.meta}`))
      s -= 25;
  } else if (ctx.age >= 6 && hit.kind === "hike") {
    s += 10;
  }

  if (isNatureIntent(ctx.query)) {
    if (hit.kind === "hike" || hit.kind === "spot") s += 25;
    if (hit.kind === "event" && /nature|自然|outdoor|户外|公園|park/i.test(hit.title)) s += 15;
    if (hit.kind === "event") s -= 5;
  }

  // Closer to home ranks higher
  s += Math.max(0, 35 - mins);

  return s;
}

export type RankedHit = FreeHit & {
  etaMins: number;
  nearHome: boolean;
  score: number;
};

export function rankSuggestions(hits: FreeHit[], ctx: RankContext): RankedHit[] {
  const ranked = hits.map((hit) => {
    const been = ctx.beenIds.has(hit.id);
    const fav = ctx.favoriteIds.has(hit.id);
    const etaMins = estimateMinutesFromHome(hit, ctx.home);
    const nearHome = isNearHome(etaMins);
    const score = scoreHit(hit, ctx, been, fav, etaMins);
    return { ...hit, etaMins, nearHome, score };
  });

  let list = ranked;
  if (ctx.beenOnly) {
    list = list.filter((h) => ctx.beenIds.has(h.id));
  }

  return list.sort((a, b) => b.score - a.score || a.etaMins - b.etaMins).slice(0, 12);
}
