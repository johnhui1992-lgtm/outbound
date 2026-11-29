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
import type { CalendarEvent, District, PackingItem, Place, Prefs } from "@/lib/types";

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

export default function WeekendApp() {
  const prefsTitleId = useId();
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
  const [prefsOpen, setPrefsOpen] = useState(false);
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
    const suggestion = pickSuggestion(a, p, undefined, a * 100 + ev.length);
    setPlace(suggestion);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const week = useMemo(() => weekDays(nextSaturday()), []);

  const matchedCount = useMemo(
    () => filterPlaces(age, prefs).length,
    [age, prefs],
  );

  const suggestAnother = useCallback(() => {
    const next = pickSuggestion(age, prefs, place?.id, Date.now());
    if (!next) {
      setToast("No matches — widen districts in Prefs");
      setAnnounce("No matching places. Widen districts in preferences.");
      return;
    }
    setPlace(next);
    setAnnounce(`Suggested ${next.name}`);
  }, [age, prefs, place?.id]);

  const onAgeChange = (value: number) => {
    setAge(value);
    saveAge(value);
    const next = pickSuggestion(value, prefs, undefined, value * 97);
    setPlace(next);
    setAnnounce(`Age set to ${ageLabel(value)}. New suggestion ready.`);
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
    const suggestion = pickSuggestion(age, next, undefined, age * 31);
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
    setAnnounce(`Added ${place.name} to ${formatLongDate(new Date(selectedDate + "T12:00:00"))}`);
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
        await navigator.share({ title: "OutBound", text });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setToast("Copied share text");
        setAnnounce("Share text copied to clipboard");
      } else {
        setToast("Sharing not available here");
      }
    } catch {
      /* user cancelled share */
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
      <div className="sky-wash" aria-hidden="true" />
      <div className="wave-band" aria-hidden="true" />

      <header className="topbar">
        <div className="brand-block">
          <p className="brand" translate="no">
            OutBound
          </p>
          <p className="brand-sub">HK family weekends</p>
        </div>

        <div className="age-block">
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

        <button
          type="button"
          className="btn btn-ghost"
          aria-expanded={prefsOpen}
          aria-controls="prefs-panel"
          onClick={() => setPrefsOpen((o) => !o)}
        >
          Prefs
        </button>
      </header>

      <main id="main" className="main">
        <section className="hero-suggest" aria-labelledby="suggest-heading">
          <p className="kicker">{formatLongDate(new Date(selectedDate + "T12:00:00"))}</p>
          <h1 id="suggest-heading" className="suggest-heading">
            This weekend outdoors
          </h1>
          <p className="lede">
            Harbour walks, light 行山, parks & seasonal spots — tuned for a{" "}
            {ageLabel(age)} old. {matchedCount} places match your prefs.
          </p>

          {place ? (
            <article className="ticket" aria-live="polite">
              <div className="ticket-stub">
                <span className="ticket-type">{TYPE_LABELS[place.type]}</span>
                <span className="ticket-area">
                  {place.area} · {place.district}
                </span>
              </div>
              <div className="ticket-body">
                <h2 className="place-name">{place.name}</h2>
                <p className="place-zh" lang="zh-Hant">
                  {place.nameZh}
                </p>
                <p className="place-blurb">{place.blurb}</p>
                {place.seasonalNote ? (
                  <p className="seasonal">{place.seasonalNote}</p>
                ) : null}
                {place.packingHint ? (
                  <p className="hint">Tip: {place.packingHint}</p>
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

                <div className="actions">
                  <button type="button" className="btn btn-primary" onClick={suggestAnother}>
                    Suggest Another
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={sharePlace}>
                    Share
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={addToCalendar}>
                    Add to Calendar
                  </button>
                </div>
              </div>
            </article>
          ) : (
            <div className="ticket ticket--empty">
              <p>No places match. Open Prefs and include more districts.</p>
              <button type="button" className="btn btn-primary" onClick={() => setPrefsOpen(true)}>
                Open Prefs
              </button>
            </div>
          )}
        </section>

        <section className="calendar" aria-labelledby="cal-heading">
          <h2 id="cal-heading" className="section-title">
            Family calendar
          </h2>
          <p className="section-lede">Pick a day, then add the suggestion above.</p>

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
                        className="btn btn-ghost btn-sm"
                        aria-label={`Remove ${p.name} from calendar`}
                        onClick={() => removeEvent(ev.id)}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="empty-cal">Nothing planned yet — add this weekend’s idea.</p>
          )}
        </section>
      </main>

      {prefsOpen ? (
        <div
          className="prefs-backdrop"
          role="presentation"
          onClick={() => setPrefsOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setPrefsOpen(false);
          }}
        >
          <div
            id="prefs-panel"
            className="prefs-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={prefsTitleId}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") setPrefsOpen(false);
            }}
          >
            <div className="prefs-head">
              <h2 id={prefsTitleId}>Preferences</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close preferences"
                onClick={() => setPrefsOpen(false)}
              >
                Close
              </button>
            </div>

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

            <p className="prefs-foot">{matchedCount} places match right now.</p>
          </div>
        </div>
      ) : null}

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
