"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatKey, thisSaturday } from "@/lib/dates";
import { PLACES } from "@/lib/places";
import { loadEvents, loadPrefs, saveEvents, savePrefs } from "@/lib/storage";
import type { Place, Prefs, UserEvent } from "@/lib/types";
import { CalendarPanel, type CalMode } from "./CalendarPanel";
import {
  MountainMark,
  SnackIcon,
  SunCloudIcon,
  WaterBottleIcon,
  WipesIcon,
} from "./Icons";
import { PlacesColumn } from "./PlacesColumn";
import { PrefsOverlay } from "./PrefsOverlay";

const DEMO_SEED_KEY = "outbound.demo-seed.v2";

function seedDemoEvents(saturdayKey: string): UserEvent[] {
  return [
    {
      id: "demo-shek-o",
      title: "Shek O Beach — morning splash",
      date: saturdayKey,
      note: "09:00",
      placeId: "shek-o-beach",
    },
    {
      id: "demo-stanley",
      title: "Stanley Market stroll",
      date: saturdayKey,
      note: "14:00",
      placeId: "stanley-promenade",
    },
    {
      id: "demo-lights",
      title: "Christmas harbour lights",
      date: saturdayKey,
      note: "Evening",
      placeId: "christmas-harbour",
    },
  ];
}

function readUrlState(): {
  mode?: CalMode;
  day?: string;
  prefs?: boolean;
  place?: string;
} {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  const mode = q.get("mode");
  const day = q.get("day");
  const place = q.get("place");
  const prefs = q.get("prefs");
  return {
    mode: mode === "monthly" || mode === "weekly" ? mode : undefined,
    day: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined,
    place: place || undefined,
    prefs: prefs === "1" || prefs === "true",
  };
}

export function OutBoundApp({ mapsApiKey = "" }: { mapsApiKey?: string }) {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [events, setEvents] = useState<UserEvent[]>([]);
  const [mode, setMode] = useState<CalMode>("weekly");
  const [selectedKey, setSelectedKey] = useState(() => formatKey(thisSaturday()));
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [featuredId, setFeaturedId] = useState("christmas-harbour");
  const [catalog, setCatalog] = useState<Place[]>(PLACES);
  const [placesNote, setPlacesNote] = useState<string | null>(null);
  const prefsBtnRef = useRef<HTMLButtonElement>(null);
  const ageBtnRef = useRef<HTMLButtonElement>(null);
  const urlSynced = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/places")
      .then((r) => r.json())
      .then((data: { places?: Place[]; note?: string; source?: string }) => {
        if (cancelled) return;
        if (data.places?.length) setCatalog(data.places);
        setPlacesNote(data.note ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setCatalog(PLACES);
          setPlacesNote("Places offline — using seed data.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    let ev = loadEvents();
    try {
      if (!localStorage.getItem(DEMO_SEED_KEY) && ev.length === 0) {
        const sat = formatKey(thisSaturday());
        ev = seedDemoEvents(sat);
        saveEvents(ev);
        localStorage.setItem(DEMO_SEED_KEY, "1");
      }
    } catch {
      /* ignore */
    }
    setEvents(ev);

    const fromUrl = readUrlState();
    if (fromUrl.mode) setMode(fromUrl.mode);
    if (fromUrl.day) setSelectedKey(fromUrl.day);
    if (fromUrl.place) setFeaturedId(fromUrl.place);
    if (fromUrl.prefs) setPrefsOpen(true);
    urlSynced.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !urlSynced.current) return;
    const params = new URLSearchParams();
    if (mode !== "weekly") params.set("mode", mode);
    if (selectedKey) params.set("day", selectedKey);
    if (featuredId) params.set("place", featuredId);
    if (prefsOpen) params.set("prefs", "1");
    const qs = params.toString();
    const next = qs ? `?${qs}` : window.location.pathname;
    const current = `${window.location.pathname}${window.location.search}`;
    if (next !== current) {
      window.history.replaceState(null, "", next);
    }
  }, [mode, selectedKey, featuredId, prefsOpen, ready]);

  function updatePrefs(next: Prefs) {
    setPrefs(next);
    savePrefs(next);
  }

  function updateEvents(next: UserEvent[]) {
    setEvents(next);
    saveEvents(next);
  }

  function toggleBeen(id: string) {
    if (!prefs) return;
    const beenIds = prefs.beenIds.includes(id)
      ? prefs.beenIds.filter((x) => x !== id)
      : [...prefs.beenIds, id];
    updatePrefs({ ...prefs, beenIds });
  }

  function addPlaceToDay(place: Place) {
    const exists = events.some((e) => e.date === selectedKey && e.placeId === place.id);
    if (exists) return;
    const title = (place.nameZh?.trim() || place.name).trim();
    const ev: UserEvent = {
      id: `plan-${place.id}-${selectedKey}-${Date.now()}`,
      title,
      date: selectedKey,
      note: "Plan",
      placeId: place.id,
    };
    updateEvents([...events, ev]);
  }

  function dayHasPlace(placeId: string) {
    return events.some((e) => e.date === selectedKey && e.placeId === placeId);
  }

  const mapPlaceIds = useMemo(() => {
    const fromEvents = events.filter((e) => e.placeId).map((e) => e.placeId as string);
    const extras = [
      "avenue-of-stars",
      "shek-o-beach",
      "repulse-bay",
      "high-west",
      "christmas-harbour",
    ];
    return [...new Set([...fromEvents, ...extras])];
  }, [events]);

  const footerPackHint = useMemo(() => {
    const dayPlaceIds = events
      .filter((e) => e.date === selectedKey && e.placeId)
      .map((e) => e.placeId as string);
    for (const id of [featuredId, ...dayPlaceIds]) {
      const p = catalog.find((x) => x.id === id);
      if (p?.packingHint) return p.packingHint;
    }
    return null;
  }, [events, selectedKey, featuredId, catalog]);

  const mapPlaces = useMemo(() => {
    const ids = mapPlaceIds;
    return ids
      .map((id) => catalog.find((p) => p.id === id))
      .filter(Boolean) as Place[];
  }, [mapPlaceIds, catalog]);

  if (!ready || !prefs) {
    return (
      <div className="ob-shell">
        <div className="ob-bg" aria-hidden="true" />
        <div className="ob-content">
          <div className="empty" role="status" aria-live="polite">
            Loading OutBound…
          </div>
        </div>
      </div>
    );
  }

  function closePrefs() {
    setPrefsOpen(false);
    window.setTimeout(() => {
      (prefsBtnRef.current ?? ageBtnRef.current)?.focus();
    }, 0);
  }

  return (
    <div className="ob-shell">
      <div className="ob-bg" aria-hidden="true" />
      <div className="ob-content">
        <header className="ob-header single">
          <div className="ob-brand">
            <MountainMark className="ob-brand-mark" />
            <span className="ob-brand-text" translate="no">
              <span className="ob-brand-name">OutBound</span>
              <span className="ob-brand-sub">Hong Kong</span>
            </span>
          </div>
          <div className="header-chips">
            <button
              ref={ageBtnRef}
              type="button"
              className="ob-chip age-chip"
              onClick={() => setPrefsOpen(true)}
              aria-label={`${prefs.childLabel}, ${prefs.childAge} years — open preferences to change age`}
              aria-haspopup="dialog"
              aria-expanded={prefsOpen}
            >
              <span className="age-chip-dial" aria-hidden="true">
                <span className="age-chip-mark">Age</span>
                <span className="age-chip-value">{prefs.childAge}</span>
              </span>
              <span className="age-chip-label">{prefs.childLabel}</span>
            </button>
            <button
              type="button"
              className="ob-chip"
              onClick={() => {
                const sat = formatKey(thisSaturday());
                setSelectedKey(sat);
                setMode("weekly");
              }}
            >
              This Sat
            </button>
            <button
              ref={prefsBtnRef}
              type="button"
              className="ob-chip"
              aria-haspopup="dialog"
              aria-expanded={prefsOpen}
              onClick={() => setPrefsOpen(true)}
            >
              Prefs
            </button>
          </div>
        </header>

        <main id="main" className="ob-main single-grid" tabIndex={-1}>
          <CalendarPanel
            mode={mode}
            onMode={setMode}
            selectedKey={selectedKey}
            onSelectDay={setSelectedKey}
            events={events}
            mapsApiKey={mapsApiKey}
            mapPlaceIds={mapPlaceIds}
            mapPlaces={mapPlaces}
            onSelectPlace={setFeaturedId}
            featuredId={featuredId}
          />
          <PlacesColumn
            prefs={prefs}
            places={catalog}
            placesNote={placesNote}
            selectedKey={selectedKey}
            onToggleBeen={toggleBeen}
            featuredId={featuredId}
            onFeaturedChange={setFeaturedId}
            onAddToDay={addPlaceToDay}
            dayHasPlace={dayHasPlace}
          />
        </main>

        <footer className="packing" aria-label="Packing reminder">
          <strong>Packing reminder:</strong>
          <span>Water, Snacks, Wipes</span>
          <span className="pack-icons" aria-hidden="true">
            <WaterBottleIcon />
            <SnackIcon />
            <WipesIcon />
          </span>
          {footerPackHint && <span className="pack-hint">· {footerPackHint}</span>}
          <span className="grow" />
          <span className="weather">
            <SunCloudIcon /> 26° · Partly cloudy
          </span>
        </footer>
      </div>

      {prefsOpen && (
        <PrefsOverlay prefs={prefs} onSave={updatePrefs} onClose={closePrefs} />
      )}
    </div>
  );
}
