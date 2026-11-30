/** Free HK open-data search types + helpers (no Google). */

export type FreeHitKind = "event" | "spot" | "hike";

export type FreeHit = {
  id: string;
  kind: FreeHitKind;
  /** Prefer Chinese as returned by the source when available. */
  title: string;
  titleAlt?: string;
  meta: string;
  source: string;
  typeLabel: "Event" | "Spot" | "行山";
  /** Optional coords for ETA (G2). */
  lat?: number;
  lng?: number;
};

export type FreeSearchResponse = {
  results: FreeHit[];
  sources: Record<string, "ok" | "fail" | "skip">;
};

export function typeLabelFor(kind: FreeHitKind): FreeHit["typeLabel"] {
  if (kind === "event") return "Event";
  if (kind === "hike") return "行山";
  return "Spot";
}

export function pickLocalized(
  obj: Record<string, string> | string | null | undefined,
  preferZh = true,
): string {
  if (!obj) return "";
  if (typeof obj === "string") return obj.trim();
  const zh = obj["zh-Hant-HK"] || obj["zh-HK"] || obj.tc || obj.zh || "";
  const en = obj.en || obj.EN || "";
  if (preferZh) return (zh || en).trim();
  return (en || zh).trim();
}
