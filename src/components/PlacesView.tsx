"use client";

import { useMemo, useState } from "react";
import { filterPlaces, PLACES, shuffle, TYPE_LABELS } from "@/lib/places";
import type { Place, PlaceType, Prefs } from "@/lib/types";
import { FilterIcon, HeartIcon, SearchIcon } from "./Icons";
import { HkMap } from "./HkMap";

const ALL_TYPES: PlaceType[] = ["harbour", "hike", "park", "seasonal", "beach"];

export function PlacesView({
  prefs,
  onToggleBeen,
  mapsApiKey,
}: {
  prefs: Prefs;
  onToggleBeen: (id: string) => void;
  mapsApiKey?: string;
}) {
  const hasMap = Boolean(mapsApiKey?.trim());
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<PlaceType[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>("shek-o-beach");
  const [seed, setSeed] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  const types = typeFilter.length ? typeFilter : prefs.favouriteTypes;

  const filtered = useMemo(() => {
    const base = filterPlaces(PLACES, {
      age: prefs.childAge,
      types,
      districts: prefs.districts,
      avoidSoftPlay: prefs.avoidSoftPlay,
      query,
    });
    const classic = [
      "shek-o-beach",
      "dragons-back",
      "high-west",
      "repulse-bay",
      "lamma-family",
      "stanley-promenade",
    ];
    if (seed === 1 && !query) {
      const rank = new Map(classic.map((id, i) => [id, i]));
      return [...base].sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99));
    }
    return shuffle(base, seed);
  }, [prefs, types, query, seed]);

  const selected = filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  function suggestAnother() {
    setSeed((s) => s + 1);
    setSelectedId(null);
    setToast("Suggested another set for this age");
    window.setTimeout(() => setToast(null), 1600);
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

  const listPanel = (
    <section className="panel">
      <div
        className="panel-pad"
        style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1, minHeight: 0, paddingBottom: 18 }}
      >
        {!hasMap && (
          <div style={{ paddingBottom: 2 }}>
            <h1 className="panel-title">Hong Kong Harbour & Beyond</h1>
            <p className="panel-sub">Explore beaches, hikes and hidden spots across Hong Kong.</p>
          </div>
        )}

        <div className="search-row">
          <SearchIcon />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places, beaches, hikes, views..."
            aria-label="Search places"
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle filters"
            aria-pressed={showFilters}
            onClick={() => setShowFilters((v) => !v)}
          >
            <FilterIcon />
          </button>
        </div>

        {showFilters && (
          <div className="filter-pills" role="group" aria-label="Place types">
            {ALL_TYPES.map((t) => (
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

        <div className="place-list" role="list">
          {filtered.length === 0 && (
            <div className="empty">No places match this age and filters. Try Suggest another or Prefs.</div>
          )}
          {filtered.map((place) => {
            const been = prefs.beenIds.includes(place.id);
            return (
              <button
                key={place.id}
                type="button"
                className="place-row"
                role="listitem"
                data-active={place.id === selected?.id}
                onClick={() => setSelectedId(place.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="place-thumb" src={place.thumb} alt="" />
                <span className="place-meta">
                  <h3>
                    {place.name}
                    <span className="type">{TYPE_LABELS[place.type]}</span>
                  </h3>
                  <p>{place.blurb}</p>
                </span>
                <span
                  className="icon-btn"
                  role="button"
                  tabIndex={0}
                  aria-label={been ? "Remove from Been" : "Mark as Been"}
                  aria-pressed={been}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleBeen(place.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggleBeen(place.id);
                    }
                  }}
                >
                  <HeartIcon filled={been} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="detail-actions" style={{ justifyContent: "space-between" }}>
          <div className="btn-row">
            {selected && (
              <>
                <button type="button" className="btn" onClick={() => sharePlace(selected)}>
                  Share
                </button>
                <button type="button" className="btn" onClick={() => onToggleBeen(selected.id)}>
                  {prefs.beenIds.includes(selected.id) ? "Remove Been" : "Been"}
                </button>
              </>
            )}
          </div>
        </div>

        <button type="button" className="btn-suggest" onClick={suggestAnother}>
          + Suggest another place
        </button>

        {toast && (
          <div className="empty" style={{ padding: 0 }} role="status">
            {toast}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className={hasMap ? "places-layout" : "places-layout places-layout--list-only"}>
      {hasMap && (
        <section className="panel">
          <div className="panel-pad" style={{ paddingBottom: 4 }}>
            <h1 className="panel-title">Hong Kong Harbour & Beyond</h1>
            <p className="panel-sub">Explore beaches, hikes and hidden spots across Hong Kong.</p>
          </div>
          <HkMap
            places={filtered}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            apiKey={mapsApiKey}
          />
        </section>
      )}
      {listPanel}
    </div>
  );
}
