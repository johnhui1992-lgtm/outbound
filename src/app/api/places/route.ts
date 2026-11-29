import { NextResponse } from "next/server";
import { getPlacesCatalog, searchPlacesGoogle } from "@/lib/googlePlaces";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";

  try {
    if (q) {
      const hits = await searchPlacesGoogle(q);
      const catalog = await getPlacesCatalog();
      // Prefer Google live hits when searching; merge unique with catalog
      const byId = new Map(catalog.places.map((p) => [p.id, p]));
      for (const h of hits) byId.set(h.id, h);
      return NextResponse.json({
        places: hits.length ? hits : catalog.places,
        source: hits.length ? "google-search" : catalog.source,
        note: hits.length
          ? `Google Places search · ${hits.length} results (zh-HK)`
          : catalog.note,
      });
    }

    const catalog = await getPlacesCatalog();
    return NextResponse.json(catalog);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Places unavailable";
    const { PLACES } = await import("@/lib/places");
    return NextResponse.json({
      places: PLACES,
      source: "seed",
      note: `Places error — using seed. ${message}`,
    });
  }
}
