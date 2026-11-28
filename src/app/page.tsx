import { OutBoundApp } from "@/components/OutBoundApp";

export default function Home() {
  // Client Maps JS key: prefer NEXT_PUBLIC_ for local; GOOGLE_MAPS_API_KEY for Cursor publish secrets
  // (NEXT_PUBLIC_* cannot be bound via Cursor secrets — reserved prefix).
  const mapsApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    "";

  return <OutBoundApp mapsApiKey={mapsApiKey} />;
}
