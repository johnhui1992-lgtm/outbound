import { NextResponse } from "next/server";
import { fetchPlacePhoto } from "@/lib/googlePlaces";

export const dynamic = "force-dynamic";

/** Google Places photo resource names only — blocks path tricks / open proxy use. */
const PHOTO_NAME_RE = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name")?.trim() ?? "";
  const max = Math.min(800, Math.max(64, Number(searchParams.get("max") || 400) || 400));

  if (!PHOTO_NAME_RE.test(name)) {
    return NextResponse.json({ error: "Invalid photo name" }, { status: 400 });
  }

  try {
    const photo = await fetchPlacePhoto(name, max);
    if (!photo) {
      return NextResponse.json({ error: "Photo unavailable" }, { status: 404 });
    }
    return new NextResponse(photo.body, {
      status: 200,
      headers: {
        "Content-Type": photo.contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json({ error: "Photo fetch failed" }, { status: 502 });
  }
}
