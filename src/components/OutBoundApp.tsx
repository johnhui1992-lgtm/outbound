"use client";

import { useEffect, useMemo, useState } from "react";
import { formatKey, thisSaturday } from "@/lib/dates";
import { loadEvents, loadPrefs, saveEvents, savePrefs } from "@/lib/storage";
import type { Prefs, UserEvent } from "@/lib/types";
import { CalendarPanel, type CalMode } from "./CalendarPanel";
import { MountainMark, SunCloudIcon } from "./Icons";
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

export function OutBoundApp({ mapsApiKey = "" }: { mapsApiKey?: string }) {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [events, setEvents] = useState<UserEvent[]>([]);
  const [mode, setMode] = useState<CalMode>("weekly");
  const [selectedKey, setSelectedKey] = useState(() => formatKey(thisSaturday()));
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [featuredId, setFeaturedId] = useState("christmas-harbour");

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
    setReady(true);
  }, []);

  function updatePrefs(next: Prefs) {
    setPrefs(next);
    savePrefs(next);
  }

  function toggleBeen(id: string) {
    if (!prefs) return;
    const beenIds = prefs.beenIds.includes(id)
      ? prefs.beenIds.filter((x) => x !== id)
      : [...prefs.beenIds, id];
    updatePrefs({ ...prefs, beenIds });
  }

  const mapPlaceIds = useMemo(() => {
    const fromEvents = events
      .filter((e) => e.placeId)
      .map((e) => e.placeId as string);
    const extras = ["avenue-of-stars", "shek-o-beach", "repulse-bay", "high-west", "christmas-harbour"];
    return [...new Set([...fromEvents, ...extras])];
  }, [events]);

  if (!ready || !prefs) {
    return (
      <div className="ob-shell">
        <div className="ob-bg" aria-hidden />
        <div className="ob-content">
          <div className="empty">Loading OutBound…</div>
        </div>
      </div>
    );
  }

  const ageChip = `${prefs.childLabel} ${prefs.childAge} yrs`;

  return (
    <div className="ob-shell">
      <div className="ob-bg" aria-hidden />
      <div className="ob-content">
        <header className="ob-header single">
          <div className="ob-brand">
            <MountainMark className="ob-brand-mark" />
            <span className="ob-brand-text">
              <span className="ob-brand-name">OutBound</span>
              <span className="ob-brand-sub">Hong Kong</span>
            </span>
          </div>
          <div className="header-chips">
            <span className="ob-chip">
              <span className="chip-ico" aria-hidden>
                👤
              </span>
              {ageChip}
            </span>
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
            <button type="button" className="ob-chip" onClick={() => setPrefsOpen(true)}>
              Prefs
            </button>
          </div>
        </header>

        <main className="ob-main single-grid">
          <CalendarPanel
            mode={mode}
            onMode={setMode}
            selectedKey={selectedKey}
            onSelectDay={setSelectedKey}
            events={events}
            mapsApiKey={mapsApiKey}
            mapPlaceIds={mapPlaceIds}
            onSelectPlace={setFeaturedId}
          />
          <PlacesColumn
            prefs={prefs}
            selectedKey={selectedKey}
            onToggleBeen={toggleBeen}
            featuredId={featuredId}
            onFeaturedChange={setFeaturedId}
          />
        </main>

        <footer className="packing" aria-label="Packing reminder">
          <strong>Packing reminder:</strong>
          <span>Water, Snacks, Wipes</span>
          <span className="pack-icons" aria-hidden>
            🧴 🍞 🧻
          </span>
          <span className="grow" />
          <span className="weather">
            <SunCloudIcon /> 26° · Partly cloudy ▾
          </span>
        </footer>
      </div>

      {prefsOpen && (
        <PrefsOverlay prefs={prefs} onSave={updatePrefs} onClose={() => setPrefsOpen(false)} />
      )}
    </div>
  );
}
