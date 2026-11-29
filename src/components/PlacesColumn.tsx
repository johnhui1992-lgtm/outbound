"use client";

import { useEffect, useMemo, useState } from "react";
import { parseKey } from "@/lib/dates";
import {
  filterPlaces,
  placePrimaryName,
  placeSecondaryName,
  shuffle,
  TYPE_LABELS,
} from "@/lib/places";
import type { Place, PlaceType, Prefs } from "@/lib/types";
import { BeenIcon, FilterIcon, SearchIcon } from "./Icons";

type SuggestChip = "short" | "harbour-hike" | "seasonal" | "more";

const CHIP_LABELS: { id: SuggestChip; label: string }[] = [
  { id: "short", label: "Short walk" },
  { id: "harbour-hike", label: "Harbour 行山" },
  { id: "seasonal", label: "Seasonal" },
  { id: "more", label: "More" },
];

const WEEKEND_MINIS = [
  { placeId: "high-west", titleZh: "山頂西 / 行山", titleEn: "Lantau Island Hike", meta: "This weekend · 行山" },
  { placeId: "stanley-promenade", titleZh: "赤柱", titleEn: "Stanley Market", meta: "This weekend · Harbour" },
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
  places,
  placesNote,
  selectedKey,
  onToggleBeen,
  featuredId,
  onFeaturedChange,
  onAddToDay,
  dayHasPlace,
}: {
  prefs: Prefs;
  places: Place[];
  placesNote?: string | null;
  selectedKey: string;
  onToggleBeen: (id: string) => void;
  featuredId: string;
  onFeaturedChange: (id: string) => void;
  onAddToDay: (place: Place) => void;
  dayHasPlace: (placeId: string) => boolean;
}) {
  const [chip, setChip] = useState<SuggestChip>("short");
  const [query, setQuery] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [typeFilter, setTypeFilter] = useState<PlaceType[]>([]);
  const [seed, setSeed] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [searchHits, setSearchHits] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);

  const selected = parseKey(selectedKey);
  const dayLabel = selected.toLocaleString("en-HK", { weekday: "short", day: "numeric" });
  const dayLong = selected.toLocaleString("en-HK", { weekday: "long" });

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(query.trim()), 320);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (!debouncedQ) {
      setSearchHits(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    fetch(`/api/places?q=${encodeURIComponent(debouncedQ)}`)
      .then((r) => r.json())
      .then((data: { places?: Place[] }) => {
        if (!cancelled) setSearchHits(data.places ?? []);
      })
      .catch(() => {
        if (!cancelled) setSearchHits(null);
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQ]);

  const types = useMemo(() => {
    if (typeFilter.length) return typeFilter;
    if (chip === "short") return ["harbour", "park", "beach"] as PlaceType[];
    if (chip === "harbour-hike") return ["harbour", "hike"] as PlaceType[];
    if (chip === "seasonal") return ["seasonal"] as PlaceType[];
    return prefs.favouriteTypes;
  }, [chip, typeFilter, prefs.favouriteTypes]);

  const filtered = useMemo(() => {
    if (searchHits) return searchHits;
    const base = filterPlaces(places, {
      age: prefs.childAge,
      types,
      districts: prefs.districts,
      avoidSoftPlay: prefs.avoidSoftPlay,
      query: "",
    });
    const ranked = [...base].sort((a, b) => {
      const aBeen = prefs.beenIds.includes(a.id) ? 1 : 0;
      const bBeen = prefs.beenIds.includes(b.id) ? 1 : 0;
      if (aBeen !== bBeen) return aBeen - bBeen;
      return 0;
    });
    if (seed === 1 && !query && chip === "short") {
      const rank = new Map(LIST_ORDER.map((id, i) => [id, i]));
      return ranked.sort((a, b) => {
        const aBeen = prefs.beenIds.includes(a.id) ? 1 : 0;
        const bBeen = prefs.beenIds.includes(b.id) ? 1 : 0;
        if (aBeen !== bBeen) return aBeen - bBeen;
        return (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99);
      });
    }
    return shuffle(ranked, seed + selectedKey.length);
  }, [places, prefs, types, query, seed, chip, selectedKey, searchHits]);

  const featured =
    places.find((p) => p.id === featuredId) ??
    filtered.find((p) => !prefs.beenIds.includes(p.id)) ??
    filtered[0];

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1600);
  }

  function suggestAnother() {
    const pool = filterPlaces(places, {
      age: prefs.childAge,
      types,
      districts: prefs.districts,
      avoidSoftPlay: prefs.avoidSoftPlay,
      query: "",
    }).filter((p) => !prefs.beenIds.includes(p.id));

    const usable = pool.length
      ? pool
      : filterPlaces(places, {
          age: prefs.childAge,
          types,
          districts: prefs.districts,
          avoidSoftPlay: prefs.avoidSoftPlay,
          query: "",
        });

    const shuffled = shuffle(usable, seed + 7 + selectedKey.charCodeAt(selectedKey.length - 1));
    const next = shuffled.find((p) => p.id !== featuredId) ?? shuffled[0];
    if (next) {
      onFeaturedChange(next.id);
      flash(`Suggested for ${dayLabel}: ${placePrimaryName(next)}`);
    } else {
      flash("No other matches for this day");
    }
    setSeed((s) => s + 1);
  }

  async function sharePlace(place: Place) {
    const packing = place.packingHint ? ` Pack: ${place.packingHint}.` : "";
    const title = placePrimaryName(place);
    const text = `OutBound · ${dayLong}: ${title} — ${place.blurb}.${packing}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
      } else {
        await navigator.clipboard.writeText(text);
        flash("Copied share text");
      }
    } catch {
      /* cancelled */
    }
  }

  function toggleType(t: PlaceType) {
    setTypeFilter((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function addPlace(place: Place) {
    if (dayHasPlace(place.id)) {
      flash(`Already on ${dayLabel}`);
      return;
    }
    onAddToDay(place);
    flash(`Added to ${dayLabel}`);
  }

  const featuredOnDay = featured ? dayHasPlace(featured.id) : false;

  return (
    <section className="panel panel-right">
      <div className="suggest">
        <p className="section-label">Suggested for {dayLabel}</p>
        <div className="pills" role="group" aria-label="Suggestion filters">
          {CHIP_LABELS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="pill"
              aria-pressed={chip === c.id}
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
            const place = places.find((p) => p.id === m.placeId);
            if (!place) return null;
            return (
              <button
                key={m.placeId}
                type="button"
                className="mini"
                onClick={() => onFeaturedChange(place.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={place.thumb} alt="" width={44} height={44} />
                <div>
                  <strong translate="no">{place.nameZh || m.titleZh}</strong>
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
            <h2 translate="no">{placePrimaryName(featured)}</h2>
            {placeSecondaryName(featured) && (
              <p className="featured-en">{placeSecondaryName(featured)}</p>
            )}
            <p>{featured.blurb}</p>
            {featured.packingHint && (
              <p className="featured-pack">Pack: {featured.packingHint}</p>
            )}
            <div className="featured-actions">
              <button type="button" className="feat-btn feat-btn-accent" onClick={suggestAnother}>
                Suggest another
              </button>
              <button
                type="button"
                className="feat-btn"
                onClick={() => addPlace(featured)}
                disabled={featuredOnDay}
              >
                {featuredOnDay ? `On ${dayLabel}` : `Add to ${dayLabel}`}
              </button>
              <button type="button" className="feat-btn" onClick={() => sharePlace(featured)}>
                Share
              </button>
            </div>
          </div>
        )}
        <p className="toast" role="status" aria-live="polite" aria-atomic="true">
          {toast ?? ""}
        </p>
      </div>

      <div className="list-wrap">
        <p className="section-label">Places in Hong Kong</p>
        {placesNote && (
          <p className="places-note" role="status">
            {placesNote}
          </p>
        )}
        <div className="search-row">
          <SearchIcon />
          <input
            name="place-search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋地方、海灘、行山… / Search places…"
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
          <div className="filter-pills" role="group" aria-label="Place types">
            {(["harbour", "hike", "park", "seasonal", "beach"] as PlaceType[]).map((t) => (
              <button
                key={t}
                type="button"
                className="pill"
                aria-pressed={typeFilter.includes(t)}
                onClick={() => toggleType(t)}
              >
                {TYPE_LABELS[t]}
              </button>
            ))}
          </div>
        )}
        <div className="place-list">
          {searching && <div className="empty">Searching Google Places…</div>}
          {!searching && filtered.length === 0 && (
            <div className="empty">No places match — try another chip.</div>
          )}
          {filtered.slice(0, 12).map((place) => {
            const been = prefs.beenIds.includes(place.id);
            const onDay = dayHasPlace(place.id);
            const primary = placePrimaryName(place);
            const secondary = placeSecondaryName(place);
            return (
              <div key={place.id} className="place-row">
                <button
                  type="button"
                  className="place-thumb-btn"
                  onClick={() => onFeaturedChange(place.id)}
                  aria-label={`Feature ${primary}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="place-thumb"
                    src={place.thumb}
                    alt=""
                    width={70}
                    height={50}
                    loading="lazy"
                  />
                </button>
                <div className="place-meta">
                  <h3 translate="no">
                    {primary}{" "}
                    <span className="type">{TYPE_LABELS[place.type]}</span>
                  </h3>
                  {secondary && <p className="place-en">{secondary}</p>}
                  <p>{place.blurb}</p>
                  <div className="place-row-actions">
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => addPlace(place)}
                      disabled={onDay}
                    >
                      {onDay ? `On ${dayLabel}` : `Add to ${dayLabel}`}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className={`been-btn${been ? " on" : ""}`}
                  aria-pressed={been}
                  aria-label={been ? `Unmark Been: ${primary}` : `Mark Been: ${primary}`}
                  onClick={() => onToggleBeen(place.id)}
                >
                  <BeenIcon filled={been} />
                  <span>Been</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
