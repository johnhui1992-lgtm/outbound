"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  formatDayMonth,
  formatLongDate,
  formatWeekday,
  nextSaturday,
  toDateKey,
  weekDays,
} from "@/lib/dates";
import {
  ALL_DISTRICTS,
  CATEGORY_CHIPS,
  TYPE_LABELS,
  filterPlaces,
  getPlace,
  pickSuggestion,
} from "@/lib/places";
import {
  loadAge,
  loadEvents,
  loadPacking,
  loadPrefs,
  saveAge,
  saveEvents,
  savePacking,
  savePrefs,
} from "@/lib/storage";
import type {
  AppTab,
  CalendarEvent,
  CategoryFilter,
  District,
  PackingItem,
  Place,
  Prefs,
} from "@/lib/types";
import { StylizedHkMap } from "./StylizedHkMap";

const PACKING_LABELS: Record<PackingItem, string> = {
  water: "Water",
  snacks: "Snacks",
  wipes: "Wipes",
};

function ageLabel(age: number): string {
  if (age < 1) return `${Math.round(age * 12)} mo`;
  if (Number.isInteger(age)) return `${age} yr`;
  return `${age} yr`;
}

function GoldStar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 1.6 13.7 8.3 20.4 10 13.7 11.7 12 18.4 10.3 11.7 3.6 10 10.3 8.3 12 1.6Z"
      />
      <path
        fill="currentColor"
        opacity="0.95"
        d="M12 4.2 14.8 9.2 19.8 12 14.8 14.8 12 19.8 9.2 14.8 4.2 12 9.2 9.2 12 4.2Z"
      />
    </svg>
  );
}

export default function WeekendApp() {
  const prefsTitleId = useId();
  const agePanelId = useId();
  const [hydrated, setHydrated] = useState(false);
  const [age, setAge] = useState(2.5);
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    avoidSoftPlay: true,
    districts: [...ALL_DISTRICTS],
  }));
  const [packing, setPacking] = useState<PackingItem[]>(["water", "snacks", "wipes"]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(nextSaturday()));
  const [tab, setTab] = useState<AppTab>("map");
  const [category, setCategory] = useState<CategoryFilter>("more");
  const [ageOpen, setAgeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    const a = loadAge();
    const p = loadPrefs();
    const pk = loadPacking();
    const ev = loadEvents();
    setAge(a);
    setPrefs(p);
    setPacking(pk);
    setEvents(ev);
    // Prefer harbour Christmas as the first featured when in season window vibe
    const seasonal = pickSuggestion(a, p, "seasonal", undefined, 1);
    setPlace(seasonal ?? pickSuggestion(a, p, "more", undefined, a * 100 + ev.length));
    setCategory(seasonal ? "seasonal" : "more");
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const week = useMemo(() => weekDays(nextSaturday()), []);

  const matched = useMemo(
    () => filterPlaces(age, prefs, category),
    [age, prefs, category],
  );

  const suggestAnother = useCallback(() => {
    const next = pickSuggestion(age, prefs, category, place?.id, Date.now());
    if (!next) {
      setToast("No matches — widen Prefs or pick More");
      setAnnounce("No matching places.");
      return;
    }
    setPlace(next);
    setAnnounce(`Suggested ${next.name}`);
  }, [age, prefs, category, place?.id]);

  const onAgeChange = (value: number) => {
    setAge(value);
    saveAge(value);
    const next = pickSuggestion(value, prefs, category, undefined, value * 97);
    setPlace(next);
    setAnnounce(`Age set to ${ageLabel(value)}.`);
  };

  const onCategory = (id: CategoryFilter) => {
    setCategory(id);
    const next = pickSuggestion(age, prefs, id, undefined, Date.now());
    setPlace(next);
    if (tab !== "map" && tab !== "list") setTab("map");
  };

  const togglePacking = (item: PackingItem) => {
    setPacking((prev) => {
      const next = prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item];
      savePacking(next);
      return next;
    });
  };

  const updatePrefs = (next: Prefs) => {
    setPrefs(next);
    savePrefs(next);
    const suggestion = pickSuggestion(age, next, category, undefined, age * 31);
    setPlace(suggestion);
  };

  const toggleDistrict = (d: District) => {
    const has = prefs.districts.includes(d);
    const districts = has
      ? prefs.districts.filter((x) => x !== d)
      : [...prefs.districts, d];
    updatePrefs({ ...prefs, districts });
  };

  const addToCalendar = () => {
    if (!place) return;
    const existing = events.find((e) => e.date === selectedDate);
    let next: CalendarEvent[];
    if (existing?.placeId === place.id) {
      setToast("Already on that day");
      return;
    }
    if (existing) {
      next = events.map((e) =>
        e.date === selectedDate ? { ...e, placeId: place.id } : e,
      );
    } else {
      next = [
        ...events,
        { id: `${selectedDate}-${place.id}`, date: selectedDate, placeId: place.id },
      ];
    }
    setEvents(next);
    saveEvents(next);
    setToast("Added to family calendar");
    setAnnounce(`Added ${place.name}`);
    setTab("calendar");
  };

  const removeEvent = (id: string) => {
    const next = events.filter((e) => e.id !== id);
    setEvents(next);
    saveEvents(next);
    setAnnounce("Removed from calendar");
  };

  const sharePlace = async () => {
    if (!place) return;
    const text = `OutBound tip: ${place.name}（${place.nameZh}）— ${place.blurb}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "OUTBOUND", text });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setToast("Copied share text");
        setAnnounce("Share text copied");
      } else {
        setToast("Sharing not available here");
      }
    } catch {
      /* cancelled */
    }
  };

  const selectPlace = (id: string) => {
    const p = getPlace(id);
    if (p) {
      setPlace(p);
      setTab("map");
    }
  };

  const eventForDay = (key: string) => events.find((e) => e.date === key);

  if (!hydrated) {
    return (
      <div className="shell shell--loading" aria-busy="true">
        <p className="loading-line">Loading weekend ideas…</p>
      </div>
    );
  }

  return (
    <div className="shell">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="bg-photo"
        src="/hk-bg.jpg"
        alt=""
        width={2560}
        height={1440}
        fetchPriority="high"
        draggable={false}
      />
      <div className="bg-veil" aria-hidden="true" />

      <header className="brand-hero">
        <h1 className="wordmark" translate="no">
          OUTBOUND
        </h1>
        <div className="star-divider" aria-hidden="true">
          <GoldStar className="gold-star" />
        </div>
        <p className="tagline">Weekend places for your family</p>

        <div className="age-chip-wrap">
          <button
            type="button"
            className="age-chip"
            aria-expanded={ageOpen}
            aria-controls={agePanelId}
            onClick={() => setAgeOpen((o) => !o)}
          >
            <span className="age-face" aria-hidden="true">
              ☺
            </span>
            <span>
              Son {ageLabel(age)}
            </span>
          </button>
          {ageOpen ? (
            <>
              <button
                type="button"
                className="age-backdrop"
                aria-label="Close age dial"
                onClick={() => setAgeOpen(false)}
              />
              <div id={agePanelId} className="age-panel" role="dialog" aria-label="Child’s age">
                <label className="age-label" htmlFor="age-dial">
                  Child’s age
                </label>
                <div className="age-row">
                  <input
                    id="age-dial"
                    className="age-dial"
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={age}
                    name="child-age"
                    autoComplete="off"
                    aria-valuetext={ageLabel(age)}
                    onChange={(e) => onAgeChange(Number(e.target.value))}
                  />
                  <span className="age-value" aria-hidden="true">
                    {ageLabel(age)}
                  </span>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </header>

      <main id="main" className="main">
        {tab === "map" || tab === "list" ? (
          <>
            {tab === "map" ? (
              <section className="map-stage" aria-label="Hong Kong map">
                <StylizedHkMap
                  places={matched.length ? matched : filterPlaces(age, prefs, "more")}
                  selectedId={place?.id}
                  onSelect={selectPlace}
                />
              </section>
            ) : null}

            <div className="chips" role="toolbar" aria-label="Place categories">
              {CATEGORY_CHIPS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chip${category === c.id ? " is-active" : ""}`}
                  aria-pressed={category === c.id}
                  onClick={() => onCategory(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {tab === "list" ? (
              <section className="place-list" aria-labelledby="list-heading">
                <h2 id="list-heading" className="panel-title">
                  Places
                </h2>
                <ul className="list-rows">
                  {matched.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className={`list-row${place?.id === p.id ? " is-selected" : ""}`}
                        onClick={() => selectPlace(p.id)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.thumb} alt="" width={56} height={42} loading="lazy" />
                        <span className="list-text min-w-0">
                          <span className="list-name truncate">{p.name}</span>
                          <span className="list-meta truncate">
                            {TYPE_LABELS[p.type]} · {p.area}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {matched.length === 0 ? (
                  <p className="empty-note">No matches — try More or Prefs.</p>
                ) : null}
              </section>
            ) : null}

            {place ? (
              <article className="featured" aria-live="polite">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="featured-photo"
                  src={place.thumb}
                  alt=""
                  width={648}
                  height={422}
                />
                <div className="featured-scrim" aria-hidden="true" />
                <div className="featured-body">
                  <p className="featured-kicker">Featured</p>
                  <h2 className="featured-title">{place.name}</h2>
                  <p className="featured-loc">
                    <span aria-hidden="true">📍 </span>
                    {place.area}
                  </p>
                  <p className="featured-blurb">{place.blurb}</p>
                  {place.packingHint ? (
                    <p className="featured-hint">Tip: {place.packingHint}</p>
                  ) : null}

                  <fieldset className="packing">
                    <legend>Packing</legend>
                    <div className="packing-row">
                      {(Object.keys(PACKING_LABELS) as PackingItem[]).map((item) => {
                        const checked = packing.includes(item);
                        return (
                          <label key={item} className={`pack-chip${checked ? " is-on" : ""}`}>
                            <input
                              type="checkbox"
                              name="packing"
                              value={item}
                              checked={checked}
                              onChange={() => togglePacking(item)}
                            />
                            {PACKING_LABELS[item]}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="featured-actions">
                    <button type="button" className="btn btn-ghost-light" onClick={suggestAnother}>
                      Suggest another
                    </button>
                    <button type="button" className="btn btn-ghost-light" onClick={sharePlace}>
                      Share
                    </button>
                    <button type="button" className="btn btn-ghost-light" onClick={addToCalendar}>
                      Add to calendar
                    </button>
                  </div>
                </div>
              </article>
            ) : (
              <div className="featured featured--empty">
                <p>No places match. Open Prefs or pick More.</p>
                <button type="button" className="btn btn-solid" onClick={() => setTab("prefs")}>
                  Open Prefs
                </button>
              </div>
            )}
          </>
        ) : null}

        {tab === "calendar" ? (
          <section className="calendar-panel glass-panel" aria-labelledby="cal-heading">
            <h2 id="cal-heading" className="panel-title">
              Family calendar
            </h2>
            <p className="panel-lede">
              {formatLongDate(new Date(selectedDate + "T12:00:00"))} — add the featured place
              from Map.
            </p>
            <ul className="week-strip" role="list">
              {week.map((d) => {
                const key = toDateKey(d);
                const selected = key === selectedDate;
                const ev = eventForDay(key);
                const evPlace = ev ? getPlace(ev.placeId) : undefined;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      className={`day-chip${selected ? " is-selected" : ""}${ev ? " has-event" : ""}`}
                      aria-pressed={selected}
                      aria-label={`${formatWeekday(d)} ${formatDayMonth(d)}${evPlace ? `, planned: ${evPlace.name}` : ""}`}
                      onClick={() => setSelectedDate(key)}
                    >
                      <span className="day-wd">{formatWeekday(d)}</span>
                      <span className="day-num">{formatDayMonth(d)}</span>
                      {evPlace ? (
                        <span className="day-plan">{evPlace.nameZh}</span>
                      ) : (
                        <span className="day-plan day-plan--empty">—</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {events.length > 0 ? (
              <ul className="event-list">
                {events
                  .slice()
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map((ev) => {
                    const p = getPlace(ev.placeId);
                    if (!p) return null;
                    return (
                      <li key={ev.id} className="event-row">
                        <div className="event-text min-w-0">
                          <span className="event-date">
                            {formatLongDate(new Date(ev.date + "T12:00:00"))}
                          </span>
                          <span className="event-place truncate">
                            {p.name} · {TYPE_LABELS[p.type]}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-text"
                          aria-label={`Remove ${p.name}`}
                          onClick={() => removeEvent(ev.id)}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
              </ul>
            ) : (
              <p className="empty-note">Nothing planned yet.</p>
            )}
            {place ? (
              <button type="button" className="btn btn-solid" onClick={addToCalendar}>
                Add “{place.name}” to selected day
              </button>
            ) : null}
          </section>
        ) : null}

        {tab === "prefs" ? (
          <section
            className="prefs-panel glass-panel"
            aria-labelledby={prefsTitleId}
          >
            <h2 id={prefsTitleId} className="panel-title">
              Preferences
            </h2>
            <label className="pref-check">
              <input
                type="checkbox"
                name="avoid-soft-play"
                checked={prefs.avoidSoftPlay}
                onChange={(e) =>
                  updatePrefs({ ...prefs, avoidSoftPlay: e.target.checked })
                }
              />
              Avoid soft play
            </label>
            <fieldset className="district-set">
              <legend>Districts</legend>
              <div className="district-grid">
                {ALL_DISTRICTS.map((d) => (
                  <label key={d} className="pref-check">
                    <input
                      type="checkbox"
                      name="district"
                      value={d}
                      checked={prefs.districts.includes(d)}
                      onChange={() => toggleDistrict(d)}
                    />
                    {d}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="prefs-foot">{matched.length} places match right now.</p>
          </section>
        ) : null}
      </main>

      <nav className="tabbar" aria-label="Primary">
        {(
          [
            ["map", "Map"],
            ["list", "List"],
            ["calendar", "Calendar"],
            ["prefs", "Prefs"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab${tab === id ? " is-active" : ""}`}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => setTab(id)}
          >
            <span className="tab-icon" aria-hidden="true">
              {id === "map" ? "◎" : id === "list" ? "☰" : id === "calendar" ? "▦" : "♡"}
            </span>
            {label}
          </button>
        ))}
      </nav>

      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
