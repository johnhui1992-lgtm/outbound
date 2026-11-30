import { NextRequest, NextResponse } from "next/server";
import { type FreeHit, type FreeSearchResponse, pickLocalized, typeLabelFor } from "@/lib/freeSearch";
import { PLACES, TYPE_LABELS } from "@/lib/places";

export const dynamic = "force-dynamic";

type CacheEntry<T> = { at: number; data: T };
const cache = new Map<string, CacheEntry<unknown>>();
const CACHE_MS = 30 * 60 * 1000;

function getCached<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_MS) {
    cache.delete(key);
    return null;
  }
  return hit.data as T;
}

function setCached<T>(key: string, data: T) {
  cache.set(key, { at: Date.now(), data });
}

async function fetchText(url: string, timeoutMs = 12000): Promise<string> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "OUTBOUND-weekend/1.0 (+https://github.com/johnhui1992-lgtm/outbound)" },
      next: { revalidate: 0 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

async function fetchJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  return JSON.parse(await fetchText(url, timeoutMs)) as T;
}

function includesQuery(hay: string, q: string): boolean {
  if (!q) return true;
  return hay.toLowerCase().includes(q.toLowerCase());
}

/** Broad weekend/family/nature queries should still surface spots + 行山, not only events. */
function isGenericWeekendQuery(q: string): boolean {
  if (!q.trim()) return true;
  return /週末|周末|weekend|户外|outdoor|family|親子|香港|hk\b|nature|大自然|自然|explore|探索|行山|公園|park|green|郊野|trail|hike/i.test(
    q.trim(),
  );
}

function isNatureIntent(q: string): boolean {
  return /nature|大自然|自然|explore|探索|outdoor|户外|行山|trail|公園|park|green|郊野|hike/i.test(
    q.trim(),
  );
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ",") {
      row.push(cell);
      cell = "";
      continue;
    }
    if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }
    if (ch === "\r") continue;
    cell += ch;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

type AttrRow = { en: string; tc: string; address: string; desc: string };

async function loadAttractions(): Promise<AttrRow[]> {
  const cached = getCached<AttrRow[]>("attractions");
  if (cached) return cached;
  const [enText, tcText] = await Promise.all([
    fetchText("https://www.tourism.gov.hk/datagovhk/major_attractions/major_attractions_info_en.csv"),
    fetchText("https://www.tourism.gov.hk/datagovhk/major_attractions/major_attractions_info_tc.csv"),
  ]);
  const enRows = parseCsv(enText).slice(1);
  const tcRows = parseCsv(tcText).slice(1);
  const byIndex: AttrRow[] = enRows.map((r, i) => {
    const tc = tcRows[i] || [];
    return {
      en: (r[0] || "").trim(),
      tc: (tc[0] || "").trim(),
      address: (tc[2] || r[2] || "").trim(),
      desc: (tc[1] || r[1] || "").trim(),
    };
  });
  setCached("attractions", byIndex);
  return byIndex;
}

type LcsdRow = {
  id: string;
  nameEn: string;
  nameTc: string;
  address: string;
  district: string;
  kind: "park" | "museum";
};

async function loadLcsdLayer(datasetId: string, kind: "park" | "museum"): Promise<LcsdRow[]> {
  const key = `lcsd-${datasetId}`;
  const cached = getCached<LcsdRow[]>(key);
  if (cached) return cached;
  const url =
    `https://portal.csdi.gov.hk/server/rest/services/common/${datasetId}/MapServer/0/query` +
    `?where=1%3D1&outFields=*&returnGeometry=false&resultRecordCount=2000&f=json`;
  const json = await fetchJson<{
    features?: { attributes: Record<string, string | number | null> }[];
  }>(url, 20000);
  const rows: LcsdRow[] = (json.features || []).map((f) => {
    const a = f.attributes;
    const oid = String(a.OBJECTID ?? a.NameEN ?? Math.random());
    return {
      id: `lcsd-${kind}-${oid}`,
      nameEn: String(a.NameEN || "").trim(),
      nameTc: String(a.NameTC || "").trim(),
      address: String(a.AddressTC || a.AddressEN || "").trim(),
      district: String(a.DistrictTC || a.DistrictEN || "").trim(),
      kind,
    };
  });
  setCached(key, rows);
  return rows;
}

type TrailRow = {
  id: string;
  nameEn: string;
  nameTc: string;
  difficultyEn: string;
  difficultyTc: string;
  region: string;
  type: string;
};

async function loadTrails(): Promise<TrailRow[]> {
  const cached = getCached<TrailRow[]>("afcd-trails");
  if (cached) return cached;
  const url =
    "https://portal.csdi.gov.hk/server/rest/services/common/afcd_rcd_1665568199103_4360/MapServer/0/query" +
    "?where=1%3D1&outFields=*&returnGeometry=false&resultRecordCount=2000&f=json";
  const json = await fetchJson<{
    features?: { attributes: Record<string, string | number | null> }[];
  }>(url, 20000);
  const rows: TrailRow[] = (json.features || []).map((f) => {
    const a = f.attributes;
    const trailId = String(a.TRAIL_ID || a.OBJECTID || "");
    return {
      id: `afcd-${trailId}`,
      nameEn: String(a.TRAIL_NAME_EN || "").trim(),
      nameTc: String(a.TRAIL_NAME_TC || "").trim(),
      difficultyEn: String(a.DIFFICULTY_EN || "").trim(),
      difficultyTc: String(a.DIFFICULTY_TC || "").trim(),
      region: String(a.REGION_TC || a.REGION_EN || "").trim(),
      type: String(a.TYPE_TC || a.TYPE_EN || "").trim(),
    };
  });
  setCached("afcd-trails", rows);
  return rows;
}

async function searchZeng(q: string): Promise<FreeHit[]> {
  const url = `https://zeng.city/api/v1/events?q=${encodeURIComponent(q || "週末")}&limit=10`;
  const json = await fetchJson<{
    data?: {
      id: string;
      title?: Record<string, string>;
      summary?: Record<string, string> | null;
      area?: { name?: Record<string, string> };
      venue?: { name?: Record<string, string> };
      when?: { text?: Record<string, string>; starts_on?: string };
      categories?: string[];
    }[];
  }>(url);
  return (json.data || []).map((e) => {
    const titleZh = pickLocalized(e.title, true);
    const titleEn = pickLocalized(e.title, false);
    const title = titleZh || titleEn || e.id;
    const when = pickLocalized(e.when?.text, true) || e.when?.starts_on || "";
    const area = pickLocalized(e.area?.name, true);
    const venue = pickLocalized(e.venue?.name, true);
    const meta = [when, area || venue].filter(Boolean).join(" · ");
    return {
      id: `zeng-${e.id}`,
      kind: "event" as const,
      title,
      titleAlt: titleEn && titleEn !== title ? titleEn : undefined,
      meta,
      source: "zeng.city",
      typeLabel: typeLabelFor("event"),
    };
  });
}

async function tryEventHk(): Promise<"ok" | "fail" | "skip"> {
  try {
    const raw = await fetchText(
      "https://www.gov.hk/en/about/govdirectory/mobileapps/psi/eventhk/event_message.json",
    );
    const parsed = JSON.parse(raw) as unknown;
    // Live event list is no longer published (message-only after Jun 2026).
    if (Array.isArray(parsed) && parsed.length && "message_en" in (parsed[0] as object)) {
      return "skip";
    }
    return "skip";
  } catch {
    return "fail";
  }
}

function localCatalogHits(q: string, age: number): FreeHit[] {
  return PLACES.filter((p) => age >= p.minAge && age <= p.maxAge)
    .filter((p) => {
      if (!q) return true;
      const hay = [p.name, p.nameZh, p.area, p.district, p.blurb, TYPE_LABELS[p.type], p.type]
        .join(" ")
        .toLowerCase();
      return hay.includes(q.toLowerCase());
    })
    .slice(0, 4)
    .map((p) => ({
      id: `local-${p.id}`,
      kind: (p.type === "hike" ? "hike" : "spot") as FreeHit["kind"],
      title: p.nameZh || p.name,
      titleAlt: p.name,
      meta: `${p.area}${p.shortWalk ? " · Stroller-easy" : ""}`,
      source: "Outbound",
      typeLabel: typeLabelFor(p.type === "hike" ? "hike" : "spot"),
      lat: p.lat,
      lng: p.lng,
    }));
}

export async function GET(req: NextRequest) {
  try {
    return await handleSearch(req);
  } catch (err) {
    console.error("hk-search failed", err);
    // Never 500 the home shell — return empty with local fallback attempt
    try {
      const q = (req.nextUrl.searchParams.get("q") || "").trim();
      const age = Number(req.nextUrl.searchParams.get("age") || "2.5");
      return NextResponse.json({
        results: localCatalogHits(q, Number.isFinite(age) ? age : 2.5),
        sources: { fatal: "fail", local: "ok" },
      } satisfies FreeSearchResponse);
    } catch {
      return NextResponse.json({ results: [], sources: { fatal: "fail" } } satisfies FreeSearchResponse);
    }
  }
}

async function handleSearch(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const age = Number(req.nextUrl.searchParams.get("age") || "2.5");
  const sources: FreeSearchResponse["sources"] = {};
  const results: FreeHit[] = [];
  const seen = new Set<string>();

  const push = (hit: FreeHit) => {
    const key = `${hit.kind}:${hit.title}`.toLowerCase();
    if (seen.has(key) || seen.has(hit.id)) return;
    seen.add(key);
    seen.add(hit.id);
    results.push(hit);
  };

  // Events — zeng.city
  try {
    for (const hit of await searchZeng(q || "週末")) push(hit);
    sources.zeng = "ok";
  } catch {
    sources.zeng = "fail";
  }

  // EventHK — graceful skip when retired
  sources.eventhk = await tryEventHk();

  const generic = isGenericWeekendQuery(q);
  const nature = isNatureIntent(q);
  let spotCount = 0;
  let hikeCount = 0;
  const spotCap = nature ? 8 : 6;
  const hikeCap = nature ? 6 : 4;

  // Spots — attractions + LCSD parks/museums
  try {
    const attrs = await loadAttractions();
    for (const a of attrs) {
      const hay = `${a.en} ${a.tc} ${a.address} ${a.desc}`;
      if (!(includesQuery(hay, q) || generic)) continue;
      if (generic && spotCount >= (nature ? 5 : 4)) break;
      push({
        id: `attr-${a.en.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/gi, "-")}`,
        kind: "spot",
        title: a.tc || a.en,
        titleAlt: a.en && a.en !== a.tc ? a.en : undefined,
        meta: a.address || a.desc.slice(0, 80),
        source: "Major attractions",
        typeLabel: "Spot",
      });
      spotCount++;
    }
    sources.attractions = "ok";
  } catch {
    sources.attractions = "fail";
  }

  try {
    const parks = await loadLcsdLayer("lcsd_rcd_1629267205215_19292", "park");
    const ranked = parks.slice().sort((a, b) => {
      const score = (p: typeof a) =>
        /公園|海濱|garden|park|promenade/i.test(`${p.nameTc} ${p.nameEn}`) ? 0 : 1;
      return score(a) - score(b);
    });
    for (const p of ranked) {
      const hay = `${p.nameEn} ${p.nameTc} ${p.address} ${p.district}`;
      if (!(includesQuery(hay, q) || generic)) continue;
      if (generic && spotCount >= spotCap) break;
      push({
        id: p.id,
        kind: "spot",
        title: p.nameTc || p.nameEn,
        titleAlt: p.nameEn && p.nameEn !== p.nameTc ? p.nameEn : undefined,
        meta: [p.district, p.address].filter(Boolean).join(" · "),
        source: "LCSD parks",
        typeLabel: "Spot",
      });
      spotCount++;
    }
    sources.parks = "ok";
  } catch {
    sources.parks = "fail";
  }

  try {
    const museums = await loadLcsdLayer("lcsd_rcd_1629267205214_78787", "museum");
    for (const m of museums) {
      if (nature) continue; // nature intent prefers parks/trails over museums
      const hay = `${m.nameEn} ${m.nameTc} ${m.address} ${m.district}`;
      if (!(includesQuery(hay, q) || generic)) continue;
      if (generic && spotCount >= spotCap + 2) break;
      push({
        id: m.id,
        kind: "spot",
        title: m.nameTc || m.nameEn,
        titleAlt: m.nameEn && m.nameEn !== m.nameTc ? m.nameEn : undefined,
        meta: [m.district, m.address].filter(Boolean).join(" · "),
        source: "LCSD museums",
        typeLabel: "Spot",
      });
      spotCount++;
    }
    sources.museums = nature ? "skip" : "ok";
  } catch {
    sources.museums = "fail";
  }

  // Hiking — AFCD
  try {
    const trails = await loadTrails();
    const ranked = trails.slice().sort((a, b) => {
      const easy = (t: typeof a) =>
        /easy|easy\b|容易|輕鬆|family|家樂/i.test(
          `${t.difficultyEn} ${t.difficultyTc} ${t.type} ${t.nameEn} ${t.nameTc}`,
        )
          ? 0
          : 1;
      return easy(a) - easy(b);
    });
    for (const t of ranked) {
      const hard = /demanding|very|費力|困難/i.test(`${t.difficultyEn} ${t.difficultyTc}`);
      if (Number.isFinite(age) && age < 2 && hard) continue;
      const hay = `${t.nameEn} ${t.nameTc} ${t.region} ${t.type} ${t.difficultyEn} ${t.difficultyTc}`;
      if (!(includesQuery(hay, q) || generic)) continue;
      if (generic && hikeCount >= hikeCap) break;
      push({
        id: t.id,
        kind: "hike",
        title: t.nameTc || t.nameEn,
        titleAlt: t.nameEn && t.nameEn !== t.nameTc ? t.nameEn : undefined,
        meta: [t.region, t.difficultyTc || t.difficultyEn, t.type].filter(Boolean).join(" · "),
        source: "AFCD trails",
        typeLabel: "行山",
      });
      hikeCount++;
    }
    sources.afcd = "ok";
  } catch {
    sources.afcd = "fail";
  }

  // Fallback local catalog if remote sparse
  const remoteOk = Object.values(sources).some((s) => s === "ok");
  if (!remoteOk || results.length < 3) {
    for (const hit of localCatalogHits(q, Number.isFinite(age) ? age : 2.5)) push(hit);
    sources.local = remoteOk ? "ok" : "ok";
  }

  // Nature intent: lead with spots/hikes; otherwise interleave event / spot / hike
  const events = results.filter((r) => r.kind === "event");
  const spots = results.filter((r) => r.kind === "spot");
  const hikes = results.filter((r) => r.kind === "hike");
  const mixed: FreeHit[] = [];
  if (nature) {
    for (const h of hikes) mixed.push(h);
    for (const s of spots) mixed.push(s);
    for (const e of events) mixed.push(e);
  } else {
    const max = Math.max(events.length, spots.length, hikes.length);
    for (let i = 0; i < max; i++) {
      if (events[i]) mixed.push(events[i]!);
      if (spots[i]) mixed.push(spots[i]!);
      if (hikes[i]) mixed.push(hikes[i]!);
    }
  }

  return NextResponse.json({
    results: mixed.slice(0, 12),
    sources,
  } satisfies FreeSearchResponse);
}

