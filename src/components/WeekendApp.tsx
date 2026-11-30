"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  WEEKDAY_LABELS,
  addMonths,
  formatAgendaDay,
  formatDayMonth,
  formatMonthShort,
  formatMonthUpper,
  formatMonthYear,
  formatTimeLabel,
  formatWeekday,
  monthGrid,
  nextSaturday,
  parseDateKey,
  sameMonth,
  startOfMonth,
  sundayOfWeek,
  toDateKey,
} from "@/lib/dates";
import {
  ALL_DISTRICTS,
  CATEGORY_CHIPS,
  PLACES,
  TYPE_LABELS,
  filterPlaces,
  getPlace,
  pickSuggestion,
} from "@/lib/places";
import { firstWeekendKey, seedAroundMonth, seedWeekendEvents } from "@/lib/seed";
import {
  loadAge,
  loadEvents,
  loadPacking,
  loadPrefs,
  loadTodos,
  saveAge,
  saveEvents,
  savePacking,
  savePrefs,
  saveTodos,
} from "@/lib/storage";
import type {
  CalendarEvent,
  CategoryFilter,
  District,
  PackingItem,
  PersonalTodo,
  Place,
  Prefs,
} from "@/lib/types";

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

function EditPencilIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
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
  const [todos, setTodos] = useState<PersonalTodo[]>([]);
  const [todoDraft, setTodoDraft] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customDate, setCustomDate] = useState(() => toDateKey(nextSaturday()));
  const [customTime, setCustomTime] = useState("10:30");
  const [place, setPlace] = useState<Place | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(nextSaturday()));
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(nextSaturday()));
  const [category, setCategory] = useState<CategoryFilter>("more");
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("10:30");
  const [featuredTimeOpen, setFeaturedTimeOpen] = useState(false);
  const [featuredTime, setFeaturedTime] = useState("18:30");
  const [placeSearch, setPlaceSearch] = useState("");

  useEffect(() => {
    const a = loadAge();
    const p = loadPrefs();
    const pk = loadPacking();
    const td = loadTodos();
    const month = startOfMonth(nextSaturday());
    let ev = loadEvents();
    if (ev.length === 0) {
      ev = seedAroundMonth(month);
      saveEvents(ev);
    }
    setAge(a);
    setPrefs(p);
    setPacking(pk);
    setTodos(td);
    saveTodos(td);
    setEvents(ev);
    setViewMonth(month);
    const weekend = firstWeekendKey(month);
    setSelectedDate(weekend);
    setCustomDate(weekend);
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

  /** Ensure each viewed month has Sat+Sun weekend seeds (two events per week). */
  useEffect(() => {
    if (!hydrated) return;
    const weekends = seedWeekendEvents([viewMonth]);
    setEvents((prev) => {
      const byDate = new Map(prev.map((e) => [e.date, e]));
      let changed = false;
      for (const seed of weekends) {
        if (!byDate.has(seed.date)) {
          byDate.set(seed.date, seed);
          changed = true;
        }
      }
      if (!changed) return prev;
      const next = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
      saveEvents(next);
      return next;
    });
  }, [viewMonth, hydrated]);

  const cells = useMemo(() => monthGrid(viewMonth), [viewMonth]);
  const weekRows = Math.max(1, Math.ceil(cells.length / 7));

  const monthEvents = useMemo(() => {
    return events
      .filter((e) => sameMonth(parseDateKey(e.date), viewMonth))
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [events, viewMonth]);

  const matched = useMemo(
    () => filterPlaces(age, prefs, category),
    [age, prefs, category],
  );

  const searchHits = useMemo(() => {
    const q = placeSearch.trim().toLowerCase();
    if (q.length < 1) return [];
    return PLACES.filter((p) => {
      const hay = [
        p.name,
        p.nameZh,
        p.area,
        p.district,
        p.blurb,
        TYPE_LABELS[p.type],
        p.type,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    }).slice(0, 6);
  }, [placeSearch]);

  const showSearchHit = (hit: Place) => {
    setPlace(hit);
    setFeaturedTimeOpen(false);
    setFeaturedTime("18:30");
    setAnnounce(`Showing ${hit.name}`);
  };

  const shiftMonth = (delta: number) => {
    const next = addMonths(viewMonth, delta);
    setViewMonth(next);
    const selected = parseDateKey(selectedDate);
    if (!sameMonth(selected, next)) {
      setSelectedDate(toDateKey(next));
    }
  };

  const suggestAnother = useCallback(() => {
    const next = pickSuggestion(age, prefs, category, place?.id, Date.now());
    if (!next) {
      setToast("No matches — widen Prefs or pick More");
      setAnnounce("No matching places.");
      return;
    }
    setPlace(next);
    setFeaturedTimeOpen(false);
    setFeaturedTime("18:30");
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
    setFeaturedTimeOpen(false);
    setFeaturedTime("18:30");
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

  const addToCalendar = (time = featuredTime || "18:30") => {
    if (!place) return;
    const existing = events.find((e) => e.date === selectedDate && e.placeId === place.id);
    if (existing) {
      setToast("Already on that day");
      setFeaturedTimeOpen(false);
      return;
    }
    const next: CalendarEvent[] = [
      ...events,
      {
        id: `${selectedDate}-${place.id}-${Date.now()}`,
        date: selectedDate,
        placeId: place.id,
        time: time || "18:30",
      },
    ];
    setEvents(next);
    saveEvents(next);
    setFeaturedTimeOpen(false);
    setToast("Added to family calendar");
    setAnnounce(`Added ${place.name}`);
  };

  const openFeaturedTime = () => {
    if (!place) return;
    setFeaturedTimeOpen(true);
  };

  const addCustomEvent = () => {
    const title = customTitle.trim();
    if (!title) return;
    const date = customDate || selectedDate;
    const time = customTime || "10:30";
    const item: CalendarEvent = {
      id: `custom-${date}-${Date.now()}`,
      date,
      time,
      title: title.slice(0, 80),
    };
    setEvents((prev) => {
      const next = [...prev, item];
      saveEvents(next);
      return next;
    });
    setCustomTitle("");
    setSelectedDate(date);
    setViewMonth(startOfMonth(parseDateKey(date)));
    setToast("Added your event");
    setAnnounce(`Added ${item.title}`);
  };

  const eventLabel = (ev: CalendarEvent) => {
    if (ev.title) return ev.title;
    if (ev.placeId) return getPlace(ev.placeId)?.name ?? "Outing";
    return "Outing";
  };

  const removeEvent = (id: string) => {
    const next = events.filter((e) => e.id !== id);
    setEvents(next);
    saveEvents(next);
    if (editingId === id) setEditingId(null);
    setAnnounce("Removed from calendar");
  };

  const beginEdit = (ev: CalendarEvent) => {
    if (editingId === ev.id) {
      setEditingId(null);
      return;
    }
    setEditingId(ev.id);
    setEditTitle(eventLabel(ev));
    setEditDate(ev.date);
    setEditTime(ev.time || "10:30");
  };

  const cancelEdit = () => setEditingId(null);

  const saveEdit = () => {
    if (!editingId) return;
    const title = editTitle.trim();
    if (!title || !editDate) return;
    const time = editTime || "10:30";
    setEvents((prev) => {
      const next = prev.map((e) => {
        if (e.id !== editingId) return e;
        return {
          ...e,
          date: editDate,
          time,
          title: title.slice(0, 80),
        };
      });
      saveEvents(next);
      return next;
    });
    setViewMonth(startOfMonth(parseDateKey(editDate)));
    setSelectedDate(editDate);
    setEditingId(null);
    setToast("Outing updated");
    setAnnounce(`Updated ${title}`);
  };

  const openTodoCount = useMemo(() => todos.filter((t) => !t.done).length, [todos]);

  const toggleTodo = (id: string) => {
    setTodos((prev) => {
      const next = prev.map((t) => {
        if (t.id !== id) return t;
        const done = !t.done;
        return {
          ...t,
          done,
          clearOn: done ? sundayOfWeek(new Date()) : undefined,
        };
      });
      saveTodos(next);
      return next;
    });
  };

  const addTodo = () => {
    const text = todoDraft.trim();
    if (!text) return;
    const item: PersonalTodo = {
      id: `todo-${Date.now()}`,
      text: text.slice(0, 80),
      done: false,
    };
    setTodos((prev) => {
      const next = [...prev, item];
      saveTodos(next);
      return next;
    });
    setTodoDraft("");
    setAnnounce(`Added task: ${item.text}`);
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

  const eventsForDay = (key: string) => events.filter((e) => e.date === key);

  const addEventComposer = (
    <form
      className="add-event-b2"
      onSubmit={(e) => {
        e.preventDefault();
        addCustomEvent();
      }}
    >
      <p className="add-event-b2-label">
        Add my own event · {formatAgendaDay(parseDateKey(customDate || selectedDate))}
      </p>
      <div className="add-event-b2-row">
        <label className="sr-only" htmlFor="custom-title">
          Event title
        </label>
        <input
          id="custom-title"
          type="text"
          value={customTitle}
          maxLength={80}
          placeholder="Event title"
          onChange={(e) => setCustomTitle(e.target.value)}
        />
        <label className="sr-only" htmlFor="custom-date">
          Date
        </label>
        <input
          id="custom-date"
          type="date"
          value={customDate}
          onChange={(e) => {
            const v = e.target.value;
            setCustomDate(v);
            if (v) {
              setSelectedDate(v);
              setViewMonth(startOfMonth(parseDateKey(v)));
            }
          }}
        />
        <label className="sr-only" htmlFor="custom-time">
          Time
        </label>
        <input
          id="custom-time"
          type="time"
          value={customTime}
          onChange={(e) => setCustomTime(e.target.value || "10:30")}
        />
        <button
          type="submit"
          className="btn btn-solid add-event-b2-btn"
          disabled={!customTitle.trim()}
        >
          Add
        </button>
      </div>
    </form>
  );

  if (!hydrated) {
    return (
      <div className="shell shell--loading" aria-busy="true">
        <p className="loading-line">Loading weekend ideas…</p>
      </div>
    );
  }

  return (
    <div className="shell shell--home">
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

      <button
        type="button"
        className="prefs-corner"
        aria-expanded={prefsOpen}
        aria-controls="prefs-panel"
        onClick={() => setPrefsOpen((o) => !o)}
      >
        Prefs
      </button>

      <header className="brand-hero">
        <h1 className="wordmark" translate="no">
          OUTBOUND
        </h1>
        <div className="star-divider" aria-hidden="true">
          <GoldStar className="gold-star" />
        </div>
        <p className="tagline">Weekend places for your family</p>
      </header>

      <main id="main" className="main main--split">
        <section className="calendar-panel glass-panel" aria-labelledby="cal-heading">
          <h2 id="cal-heading" className="panel-title">
            Family calendar
          </h2>
          <p className="panel-lede">Pick a day, then add the featured place — or your own.</p>

          <div className="month-nav">
            <button
              type="button"
              className="month-btn"
              aria-label={`Previous month, ${formatMonthYear(addMonths(viewMonth, -1))}`}
              onClick={() => shiftMonth(-1)}
            >
              ‹ {formatMonthShort(addMonths(viewMonth, -1))}
            </button>
            <h3 className="month-label">{formatMonthYear(viewMonth)}</h3>
            <button
              type="button"
              className="month-btn is-future"
              aria-label={`Next month, ${formatMonthYear(addMonths(viewMonth, 1))}`}
              onClick={() => shiftMonth(1)}
            >
              {formatMonthShort(addMonths(viewMonth, 1))} ›
            </button>
          </div>

          <div
            className="month-grid"
            role="grid"
            aria-label={formatMonthYear(viewMonth)}
            style={{ ["--week-rows" as string]: String(weekRows) }}
          >
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="month-dow" role="columnheader">
                {label}
              </div>
            ))}
            {cells.map((cell) => {
              const dayEvents = eventsForDay(cell.key);
              const count = dayEvents.length;
              const label = dayEvents.map(eventLabel).join(", ");
              const selected = cell.key === selectedDate;
              return (
                <button
                  key={cell.key}
                  type="button"
                  role="gridcell"
                  className={`month-day${!cell.inMonth ? " is-muted" : ""}${count ? " has-event" : ""}${selected ? " is-selected" : ""}`}
                  aria-selected={selected}
                  aria-label={`${formatWeekday(cell.date)} ${formatDayMonth(cell.date)}${count ? `, ${count} event${count === 1 ? "" : "s"}${label ? `: ${label}` : ""}` : ""}`}
                  onClick={() => {
                    setSelectedDate(cell.key);
                    setCustomDate(cell.key);
                    if (!cell.inMonth) setViewMonth(startOfMonth(cell.date));
                  }}
                >
                  <span className="month-day-num">{cell.date.getDate()}</span>
                  {count > 0 ? (
                    <span className="month-day-count" aria-hidden="true">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="agenda-wrap">
            <div className="agenda-sticky">
              <p className="agenda-heading">AGENDA · {formatMonthUpper(viewMonth)}</p>
              {monthEvents.length > 0 ? (
                <span className="agenda-count">
                  {monthEvents.length} {monthEvents.length === 1 ? "outing" : "outings"}
                </span>
              ) : null}
            </div>
            {monthEvents.length > 0 ? (
              <div className="agenda-scroll">
                <ul className="agenda-list">
                  {monthEvents.map((ev) => {
                    const name = eventLabel(ev);
                    const d = parseDateKey(ev.date);
                    const isOpen = editingId === ev.id;
                    return (
                      <li key={ev.id} className={`agenda-row${isOpen ? " is-open" : ""}`}>
                        <div className="agenda-row-main">
                          <button
                            type="button"
                            className="edit-pencil"
                            aria-label={`Edit ${name}`}
                            aria-expanded={isOpen}
                            onClick={() => beginEdit(ev)}
                          >
                            <EditPencilIcon />
                          </button>
                          <div className="agenda-text min-w-0">
                            <span className="agenda-name truncate">{name}</span>
                            <span className="agenda-meta truncate">
                              {formatAgendaDay(d)} · {formatTimeLabel(ev.time)}
                            </span>
                          </div>
                          <div className="agenda-actions">
                            <button
                              type="button"
                              className="agenda-x"
                              aria-label={`Remove ${name}`}
                              onClick={() => removeEvent(ev.id)}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                        {isOpen ? (
                          <form
                            className="agenda-edit-panel"
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveEdit();
                            }}
                          >
                            <label className="sr-only" htmlFor={`edit-title-${ev.id}`}>
                              Title
                            </label>
                            <input
                              id={`edit-title-${ev.id}`}
                              type="text"
                              value={editTitle}
                              maxLength={80}
                              onChange={(e) => setEditTitle(e.target.value)}
                            />
                            <label className="sr-only" htmlFor={`edit-date-${ev.id}`}>
                              Date
                            </label>
                            <input
                              id={`edit-date-${ev.id}`}
                              type="date"
                              value={editDate}
                              onChange={(e) => setEditDate(e.target.value)}
                            />
                            <label className="sr-only" htmlFor={`edit-time-${ev.id}`}>
                              Time
                            </label>
                            <input
                              id={`edit-time-${ev.id}`}
                              type="time"
                              value={editTime}
                              onChange={(e) => setEditTime(e.target.value || "10:30")}
                            />
                            <button type="submit" className="agenda-save" disabled={!editTitle.trim() || !editDate}>
                              Save
                            </button>
                            <button type="button" className="agenda-cancel" onClick={cancelEdit}>
                              Cancel
                            </button>
                          </form>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="empty-note">Nothing planned this month yet.</p>
            )}
          </div>
        </section>

        <div className="suggest-col">
          <section className="todo-card" aria-labelledby="todo-heading">
            <div className="todo-head">
              <h2 id="todo-heading" className="todo-title">
                Personal todo
              </h2>
              <p className="todo-sub">
                {openTodoCount} open
              </p>
            </div>
            <p className="todo-clear-cue">
              Done items <strong>clear end of weekend</strong> (Sunday night).
            </p>
            <ul className="todo-list">
              {todos.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className={`todo-item${t.done ? " is-done" : ""}`}
                    aria-pressed={t.done}
                    onClick={() => toggleTodo(t.id)}
                  >
                    <span className="todo-check" aria-hidden="true">
                      {t.done ? "✓" : ""}
                    </span>
                    <span className="todo-text">{t.text}</span>
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="todo-add"
              onSubmit={(e) => {
                e.preventDefault();
                addTodo();
              }}
            >
              <label className="sr-only" htmlFor="todo-input">
                Add a personal task
              </label>
              <input
                id="todo-input"
                type="text"
                value={todoDraft}
                maxLength={80}
                placeholder="Add a personal task…"
                onChange={(e) => setTodoDraft(e.target.value)}
              />
              <button type="submit" className="btn btn-solid todo-add-btn" disabled={!todoDraft.trim()}>
                Add
              </button>
            </form>
          </section>

          <section className="suggestions-card glass-panel">
            {addEventComposer}

            <div className={`suggest-search-b${searchHits.length > 0 ? " has-results" : ""}`}>
              <div className="suggest-search-b-field">
                <SearchIcon />
                <label className="sr-only" htmlFor="place-search">
                  Search listed and suggested places
                </label>
                <input
                  id="place-search"
                  type="search"
                  value={placeSearch}
                  placeholder="Search listed & suggested…"
                  onChange={(e) => setPlaceSearch(e.target.value)}
                  autoComplete="off"
                />
                {placeSearch ? (
                  <button
                    type="button"
                    className="suggest-search-b-clear"
                    aria-label="Clear search"
                    onClick={() => setPlaceSearch("")}
                  >
                    ×
                  </button>
                ) : null}
              </div>
              {searchHits.length > 0 ? (
                <ul className="suggest-search-b-results" role="listbox" aria-label="Search results">
                  {searchHits.map((hit) => (
                    <li key={hit.id}>
                      <div className="min-w-0">
                        <div className="suggest-search-b-hit truncate">{hit.name}</div>
                        <div className="suggest-search-b-where truncate">
                          {hit.area} · {TYPE_LABELS[hit.type]}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="suggest-search-b-show"
                        onClick={() => showSearchHit(hit)}
                      >
                        Show
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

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
                  <button
                    type="button"
                    className="btn btn-ghost-light"
                    aria-expanded={featuredTimeOpen}
                    onClick={openFeaturedTime}
                  >
                    Add to calendar
                  </button>
                </div>
                {featuredTimeOpen ? (
                  <div className="suggest-time-a">
                    <div className="time-inline">
                      <span className="time-chip">
                        Selected day · {formatAgendaDay(parseDateKey(selectedDate))}
                      </span>
                      <label className="sr-only" htmlFor="featured-add-time">
                        Time
                      </label>
                      <input
                        id="featured-add-time"
                        type="time"
                        value={featuredTime}
                        onChange={(e) => setFeaturedTime(e.target.value || "18:30")}
                      />
                      <button
                        type="button"
                        className="time-confirm"
                        onClick={() => addToCalendar(featuredTime)}
                      >
                        Add with time
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </article>
          ) : (
            <div className="featured featured--empty">
              <p>No places match. Open Prefs or pick More.</p>
              <button type="button" className="btn btn-solid" onClick={() => setPrefsOpen(true)}>
                Open Prefs
              </button>
            </div>
            )}
          </section>
        </div>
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
            className="prefs-sheet glass-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={prefsTitleId}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") setPrefsOpen(false);
            }}
          >
            <div className="prefs-head">
              <h2 id={prefsTitleId} className="panel-title">
                Preferences
              </h2>
              <button
                type="button"
                className="btn btn-text"
                aria-label="Close preferences"
                onClick={() => setPrefsOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="prefs-age">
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
