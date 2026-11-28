"use client";

import { useMemo, useState } from "react";
import { parseKey } from "@/lib/dates";
import { filterPlaces, PLACES, shuffle, TYPE_LABELS } from "@/lib/places";
import type { Place, PlaceType, Prefs } from "@/lib/types";
import { FilterIcon, HeartIcon, SearchIcon } from "./Icons";

type SuggestChip = "short" | "harbour-hike" | "seasonal" | "more";

const CHIP_LABELS: { id: SuggestChip; label: string }[] = [
  { id: "short", label: "Short walk" },
  { id: "harbour-hike", label: "Harbour 行山" },
  { id: "seasonal", label: "Seasonal" },
  { id: "more", label: "More" },
];

const WEEKEND_MINIS = [
  { placeId: "high-west", title: "Lantau Island Hike", meta: "This weekend · 行山" },
  { placeId: "stanley-promenade", title: "Stanley Market", meta: "This weekend · Harbour" },
];

const LIST_ORDER = [
  "shek-o-beach",
  "repulse-bay",
  "avenue-of-stars",
  "hk-park",
  "dragons-back",
];

export function PlacesColumn({
  prefs,
  selectedKey,
  onToggleBeen,
  featuredId,
  onFeaturedChange,
}: {
  prefs: Prefs;
  selectedKey: string;
  onToggleBeen: (id: string) => void;
  featuredId: string;
  onFeaturedChange: (id: string) => void;
}) {
  const [chip, setChip] = useState<SuggestChip>("short");
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [typeFilter, setTypeFilter] = useState<PlaceType[]>([]);
  const [seed, setSeed] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  const selected = parseKey(selectedKey);
  const dayLabel = selected.toLocaleString("en-HK", { weekday: "short", day: "numeric" });

  const types = useMemo(() => {
    if (typeFilter.length) return typeFilter;
    if (chip === "short") return ["harbour", "park", "beach"] as PlaceType[];
    if (chip === "harbour-hike") return ["harbour", "hike"] as PlaceType[];
    if (chip === "seasonal") return ["seasonal"] as PlaceType[];
    return prefs.favouriteTypes;
  }, [chip, typeFilter, prefs.favouriteTypes]);

  const filtered = useMemo(() => {
    const base = filterPlaces(PLACES, {
      age: prefs.childAge,
      types,
      districts: prefs.districts,
      avoidSoftPlay: prefs.avoidSoftPlay,
      query,
    });
    if (seed === 1 && !query && chip === "short") {
      const rank = new Map(LIST_ORDER.map((id, i) => [id, i]));
      return [...base].sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99));
    }
    return shuffle(base, seed);
  }, [prefs, types, query, seed, chip]);

  const featured =
    PLACES.find((p) => p.id === featuredId) ??
    PLACES.find((p) => p.id === "christmas-harbour") ??
    filtered[0];

  function suggestAnother() {
    const pool = filterPlaces(PLACES, {
      age: prefs.childAge,
      types: prefs.favouriteTypes,
      districts: prefs.districts,
      avoidSoftPlay: prefs.avoidSoftPlay,
      query: "",
    });
    const shuffled = shuffle(pool, seed + 7);
    const next = shuffled.find((p) => p.id !== featuredId) ?? shuffled[0];
    if (next) onFeaturedChange(next.id);
    setSeed((s) => s + 1);
    setToast("Suggested another");
    window.setTimeout(() => setToast(null), 1400);
  }

  async function sharePlace(place: Place) {
    const text = `OutBound pick: ${place.name} — ${place.blurb}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: place.name, text });
      } else {
        await navigator.clipboard.writeText(text);
        setToast("Copied share text");
        window.setTimeout(() => setToast(null), 1400);
      }
    } catch {
      /* cancelled */
    }
  }

  function toggleType(t: PlaceType) {
    setTypeFilter((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  return (
    <section className="panel panel-right">
      <div className="suggest">
        <p className="section-label">Suggested for {dayLabel}</p>
        <div className="pills">
          {CHIP_LABELS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="pill"
              data-on={chip === c.id}
              onClick={() => {
                setChip(c.id);
                setTypeFilter([]);
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="weekend-minis">
          {WEEKEND_MINIS.map((m) => {
            const place = PLACES.find((p) => p.id === m.placeId);
            if (!place) return null;
            return (
              <button
                key={m.placeId}
                type="button"
                className="mini"
                onClick={() => onFeaturedChange(place.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={place.thumb} alt="" />
                <div>
                  <strong>{m.title}</strong>
                  <span>{m.meta}</span>
                </div>
              </button>
            );
          })}
        </div>

        {featured && (
          <div
            className="featured"
            style={{
              backgroundImage: `linear-gradient(120deg, rgba(26,47,74,0.55), rgba(26,47,74,0.25)), url(${featured.thumb})`,
            }}
          >
            <span className="featured-tag">FEATURED</span>
            <h3>{featured.name.replace(/ walk$/i, "").replace(/^Christmas harbour lights.*/, "Christmas harbour lights")}</h3>
            <p>{featured.blurb}</p>
            <div className="featured-actions">
              <button type="button" className="feat-btn" onClick={suggestAnother}>
                💡 Suggest another
              </button>
              <button type="button" className="feat-btn" onClick={() => sharePlace(featured)}>
                Share
              </button>
            </div>
          </div>
        )}
        {toast && <p className="toast">{toast}</p>}
      </div>

      <div className="list-wrap">
        <p className="section-label">Places in Hong Kong</p>
        <div className="search-row">
          <SearchIcon />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places, beaches, hikes, views…"
            aria-label="Search places"
          />
          <button
            type="button"
            className="icon-btn"
            aria-pressed={showFilters}
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Filters"
          >
            <FilterIcon />
          </button>
        </div>
        {showFilters && (
          <div className="filter-pills">
            {(["harbour", "hike", "park", "seasonal", "beach"] as PlaceType[]).map((t) => (
              <button
                key={t}
                type="button"
                className="pill"
                data-on={typeFilter.includes(t)}
                onClick={() => toggleType(t)}
              >
                {TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        )}
        <div className="place-list">
          {filtered.length === 0 && <div className="empty">No places match — try another chip.</div>}
          {filtered.slice(0, 12).map((place) => {
            const liked = prefs.beenIds.includes(place.id);
            return (
              <div key={place.id} className="place-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="place-thumb" src={place.thumb} alt="" />
                <div className="place-meta">
                  <h3>
                    {place.name} <span className="type">{TYPE_LABELS[place.type]}</span>
                  </h3>
                  <p>{place.blurb}</p>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-pressed={liked}
                  aria-label={liked ? "Unmark been" : "Mark been"}
                  onClick={() => onToggleBeen(place.id)}
                >
                  <HeartIcon filled={liked} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
