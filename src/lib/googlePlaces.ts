import type { Place } from "./types";
import { PLACES } from "./places";

const PLACES_BASE = "https://places.googleapis.com/v1";

/** Server-only. Never expose via client props or NEXT_PUBLIC_*. */
export function getGoogleMapsApiKey(): string {
  return process.env.GOOGLE_MAPS_API_KEY?.trim() || "";
}

type TextPlace = {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  location?: { latitude?: number; longitude?: number };
  photos?: Array<{ name?: string; widthPx?: number; heightPx?: number }>;
};

async function searchText(
  apiKey: string,
  textQuery: string,
  languageCode = "zh-HK",
): Promise<TextPlace | null> {
  const res = await fetch(`${PLACES_BASE}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.location,places.photos",
    },
    body: JSON.stringify({
      textQuery,
      languageCode,
      regionCode: "HK",
      maxResultCount: 1,
      locationBias: {
        circle: {
          center: { latitude: 22.3193, longitude: 114.1694 },
          radius: 60000,
        },
      },
    }),
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Places searchText ${res.status}: ${err.slice(0, 200)}`);
  }
  const data = (await res.json()) as { places?: TextPlace[] };
  return data.places?.[0] ?? null;
}

function photoProxyUrl(photoName: string, max = 400): string {
  return `/api/places/photo?name=${encodeURIComponent(photoName)}&max=${max}`;
}

export type PlacesCatalogResult = {
  places: Place[];
  source: "google" | "seed";
  note?: string;
};

let catalogCache: { at: number; value: PlacesCatalogResult } | null = null;
const CATALOG_TTL_MS = 30 * 60 * 1000;

/** Enrich seed catalog with Google Places (zh-HK names + photos). Falls back to seed. */
export async function getPlacesCatalog(): Promise<PlacesCatalogResult> {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return {
      places: PLACES,
      source: "seed",
      note: "Google Places off — add GOOGLE_MAPS_API_KEY (enable Places API New).",
    };
  }

  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) {
    return catalogCache.value;
  }

  const enriched: Place[] = [];
  const errors: string[] = [];

  // Sequential with small batching to avoid burst quota spikes
  for (const seed of PLACES) {
    try {
      const query = `${seed.nameZh ?? seed.name} ${seed.area} Hong Kong`;
      const hit = await searchText(apiKey, query, "zh-HK");
      if (!hit) {
        enriched.push(seed);
        continue;
      }
      const zh = hit.displayName?.text?.trim();
      const photoName = hit.photos?.[0]?.name;
      const lat = hit.location?.latitude ?? seed.lat;
      const lng = hit.location?.longitude ?? seed.lng;
      enriched.push({
        ...seed,
        nameZh: zh || seed.nameZh,
        // keep English seed name as secondary
        lat,
        lng,
        googlePlaceId: hit.id ? (hit.id.startsWith("places/") ? hit.id : `places/${hit.id}`) : undefined,
        googlePhotoName: photoName,
        thumb: photoName ? photoProxyUrl(photoName, 480) : seed.thumb,
        fromGoogle: Boolean(zh || photoName),
      });
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
      enriched.push(seed);
    }
  }

  const googleCount = enriched.filter((p) => p.fromGoogle).length;
  const value: PlacesCatalogResult = {
    places: enriched,
    source: googleCount > 0 ? "google" : "seed",
    note:
      googleCount > 0
        ? `Google Places · ${googleCount}/${PLACES.length} enriched (zh-HK)`
        : errors[0]
          ? `Places API error — using seed. ${errors[0]}`
          : "Places returned no matches — using seed.",
  };
  catalogCache = { at: Date.now(), value };
  return value;
}

/** Live text search (Chinese-first) against Google Places. */
export async function searchPlacesGoogle(query: string): Promise<Place[]> {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey || !query.trim()) return [];

  const res = await fetch(`${PLACES_BASE}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.location,places.photos,places.types",
    },
    body: JSON.stringify({
      textQuery: `${query.trim()} Hong Kong`,
      languageCode: "zh-HK",
      regionCode: "HK",
      maxResultCount: 8,
      locationBias: {
        circle: {
          center: { latitude: 22.3193, longitude: 114.1694 },
          radius: 60000,
        },
      },
    }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { places?: TextPlace[] };
  return (data.places ?? []).map((hit, i) => {
    const zh = hit.displayName?.text?.trim() || query;
    const photoName = hit.photos?.[0]?.name;
    const id = hit.id ? `g-${hit.id}` : `g-search-${i}`;
    return {
      id,
      name: zh, // may be Chinese; secondary English omitted for pure Google hits
      nameZh: zh,
      type: "harbour" as const,
      district: "Hong Kong Island" as const,
      area: "Hong Kong",
      blurb: "From Google Places",
      minAge: 0,
      maxAge: 99,
      softPlay: false,
      x: 50,
      y: 50,
      lat: hit.location?.latitude ?? 22.3,
      lng: hit.location?.longitude ?? 114.17,
      accent: "#2a6f97",
      thumb: photoName ? photoProxyUrl(photoName, 400) : "/thumbs/t1.jpg",
      googlePlaceId: hit.id ? `places/${hit.id}` : undefined,
      googlePhotoName: photoName,
      fromGoogle: true,
    };
  });
}

const PHOTO_NAME_RE = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function fetchPlacePhoto(
  photoName: string,
  maxPx = 400,
): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey || !PHOTO_NAME_RE.test(photoName)) return null;
  const url = `${PLACES_BASE}/${photoName}/media?maxHeightPx=${maxPx}&maxWidthPx=${maxPx}`;
  const res = await fetch(url, {
    redirect: "follow",
    headers: { "X-Goog-Api-Key": apiKey },
  });
  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const body = await res.arrayBuffer();
  return { body, contentType };
}
