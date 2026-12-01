"use client";

import { useEffect, useMemo, useState } from "react";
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
import type { FreeHit } from "@/lib/freeSearch";
import { getPlace } from "@/lib/places";
import { firstWeekendKey, seedAroundMonth, seedWeekendEvents } from "@/lib/seed";
import {
  DEFAULT_HOME,
  loadAge,
  loadEvents,
  loadFavorites,
  loadHome,
  loadTodos,
  loadVisited,
  saveAge,
  saveEvents,
  saveFavorites,
  saveHome,
  saveTodos,
  saveVisited,
  type VisitedPlace,
} from "@/lib/storage";
import { formatEtaLine, rankSuggestions } from "@/lib/suggestRank";
import type { CalendarEvent, PersonalTodo } from "@/lib/types";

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

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" />
      <path d="M19 11a7 7 0 0 1-14 0" />
      <path d="M12 19v2" />
    </svg>
  );
}

function isFavoriteHit(hit: FreeHit, favoriteSet: Set<string>): boolean {
  if (favoriteSet.has(hit.id)) return true;
  if (hit.id.startsWith("local-") && favoriteSet.has(hit.id.slice(6))) return true;
  for (const placeId of favoriteSet) {
    const place = getPlace(placeId);
    if (!place) continue;
    const names = [place.name, place.nameZh].map((n) => n.toLowerCase());
    const titles = [hit.title, hit.titleAlt || ""].map((n) => n.toLowerCase()).filter(Boolean);
    if (titles.some((t) => names.some((n) => t.includes(n) || n.includes(t)))) return true;
  }
  return false;
}

function formatBeenDate(key: string): string {
  const d = parseDateKey(key);
  return `${formatMonthShort(d)} ${d.getDate()}`;
}

function beenDateForHit(hit: FreeHit, visitedById: Map<string, string>): string | undefined {
  if (visitedById.has(hit.id)) return visitedById.get(hit.id);
  // Also match seeded local place visits by name (Hong Kong Park, etc.)
  for (const [placeId, date] of visitedById) {
    const place = getPlace(placeId);
    if (!place) continue;
    const names = [place.name, place.nameZh].map((n) => n.toLowerCase());
    const titles = [hit.title, hit.titleAlt || ""].map((n) => n.toLowerCase()).filter(Boolean);
    if (titles.some((t) => names.some((n) => t.includes(n) || n.includes(t)))) return date;
  }
  return undefined;
}

export default function WeekendApp() {
  const [hydrated, setHydrated] = useState(false);
  const [age, setAge] = useState(2.5);
  const [home, setHome] = useState(DEFAULT_HOME);
  const [panelPrefsOpen, setPanelPrefsOpen] = useState(false);
  const [beenOnly, setBeenOnly] = useState(false);
  const [visited, setVisited] = useState<VisitedPlace[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [todos, setTodos] = useState<PersonalTodo[]>([]);
  const [todoDraft, setTodoDraft] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customDate, setCustomDate] = useState(() => toDateKey(nextSaturday()));
  const [customTime, setCustomTime] = useState("10:30");
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(nextSaturday()));
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(nextSaturday()));
  const [toast, setToast] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("10:30");
  const [placeSearch, setPlaceSearch] = useState("I want to explore the nature");
  const [searchDraft, setSearchDraft] = useState("I want to explore the nature");
  const [freeHits, setFreeHits] = useState<FreeHit[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rowDate, setRowDate] = useState(() => toDateKey(nextSaturday()));
  const [rowTime, setRowTime] = useState("15:00");
  const [listening, setListening] = useState(false);

  useEffect(() => {
    const a = loadAge();
    const h = loadHome();
    const td = loadTodos();
    const vis = loadVisited();
    const fav = loadFavorites();
    const month = startOfMonth(nextSaturday());
    let ev = loadEvents();
    if (ev.length === 0) {
      ev = seedAroundMonth(month);
      saveEvents(ev);
    }
    setAge(a);
    setHome(h);
    setTodos(td);
    saveTodos(td);
    setVisited(vis);
    saveVisited(vis);
    setFavorites(fav);
    setEvents(ev);
    setViewMonth(month);
    const weekend = firstWeekendKey(month);
    setSelectedDate(weekend);
    setCustomDate(weekend);
    setRowDate(weekend);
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

  const visitedById = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of visited) map.set(v.placeId, v.date);
    return map;
  }, [visited]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  useEffect(() => {
    if (!hydrated) return;
    const q = placeSearch.trim();
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const url = `/api/hk-search?q=${encodeURIComponent(q || "週末")}&age=${encodeURIComponent(String(age))}`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`search ${res.status}`);
        const data = (await res.json()) as { results?: FreeHit[] };
        setFreeHits(Array.isArray(data.results) ? data.results : []);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setFreeHits([]);
      } finally {
        setSearchLoading(false);
      }
    }, 280);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [placeSearch, age, hydrated]);

  const placeList = useMemo(() => {
    const beenIds = new Set<string>();
    for (const hit of freeHits) {
      if (beenDateForHit(hit, visitedById)) beenIds.add(hit.id);
    }
    const favIds = new Set<string>();
    for (const hit of freeHits) {
      if (isFavoriteHit(hit, favoriteSet)) favIds.add(hit.id);
    }
    for (const id of favoriteSet) favIds.add(id);
    return rankSuggestions(freeHits, {
      age,
      home,
      beenOnly,
      favoriteIds: favIds,
      beenIds,
      query: placeSearch,
    });
  }, [freeHits, beenOnly, visitedById, favoriteSet, age, home, placeSearch]);

  const runSuggest = (q?: string) => {
    const next = (q ?? searchDraft).trim() || "I want to explore the nature";
    setSearchDraft(next);
    setPlaceSearch(next);
    setExpandedId(null);
    setAnnounce(`Suggesting for ${next}`);
  };

  const onHomeChange = (value: string) => {
    setHome(value);
    saveHome(value);
    setAnnounce(`Home set to ${value.trim() || DEFAULT_HOME}`);
  };

  const toggleExpand = (hitId: string) => {
    setExpandedId((cur) => {
      if (cur === hitId) return null;
      setRowDate(customDate || selectedDate);
      setRowTime(customTime || "15:00");
      return hitId;
    });
  };

  const addFromSuggestion = (hit: FreeHit) => {
    const date = rowDate || selectedDate;
    const time = rowTime || "15:00";
    const item: CalendarEvent = {
      id: `suggest-${date}-${Date.now()}`,
      date,
      time,
      title: hit.title.slice(0, 80),
    };
    setEvents((prev) => {
      const next = [...prev, item];
      saveEvents(next);
      return next;
    });
    setSelectedDate(date);
    setViewMonth(startOfMonth(parseDateKey(date)));
    setExpandedId(null);
    setToast("Added to calendar");
    setAnnounce(`Added ${hit.title}`);
  };

  const startDictation = () => {
    type Recog = {
      lang: string;
      interimResults: boolean;
      onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const W = window as unknown as {
      SpeechRecognition?: new () => Recog;
      webkitSpeechRecognition?: new () => Recog;
    };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) {
      setToast("Voice not available in this browser");
      return;
    }
    const recog = new Ctor();
    recog.lang = "en-HK";
    recog.interimResults = false;
    setListening(true);
    recog.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript?.trim();
      if (text) {
        setSearchDraft(text);
        setPlaceSearch(text);
      }
    };
    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);
    try {
      recog.start();
    } catch {
      setListening(false);
      setToast("Could not start microphone");
    }
  };

  const shiftMonth = (delta: number) => {
    const next = addMonths(viewMonth, delta);
    setViewMonth(next);
    const selected = parseDateKey(selectedDate);
    if (!sameMonth(selected, next)) {
      setSelectedDate(toDateKey(next));
    }
  };

  const onAgeChange = (value: number) => {
    setAge(value);
    saveAge(value);
    setAnnounce(`Age set to ${ageLabel(value)}.`);
  };

  const toggleFavorite = (placeId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(placeId)
        ? prev.filter((id) => id !== placeId)
        : [...prev, placeId];
      saveFavorites(next);
      return next;
    });
  };

  const pickPlaceIntoComposer = (hit: FreeHit) => {
    setCustomTitle(hit.title);
    setAnnounce(`Ready to add ${hit.title}`);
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
          <p className="panel-lede">Pick a day, then add a place — or your own.</p>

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

          <section className="add-event-panel glass-panel">{addEventComposer}</section>

          <div className={`panel-prefs glass-panel${panelPrefsOpen ? " is-open" : ""}`}>
            <button
              type="button"
              className="panel-prefs-sum"
              aria-expanded={panelPrefsOpen}
              onClick={() => setPanelPrefsOpen((o) => !o)}
            >
              <strong>Preferences</strong>
              <span>
                Age {ageLabel(age)} · Home {home.trim() || DEFAULT_HOME}
              </span>
              <span className="panel-prefs-chevron" aria-hidden="true">
                ▸
              </span>
            </button>
            <div className={`panel-prefs-collapse${panelPrefsOpen ? " is-open" : ""}`}>
              <div className="panel-prefs-collapse-inner">
                <div className="panel-prefs-body">
                  <div className="panel-prefs-age">
                    <label className="prefs-label" htmlFor="age-dial">
                      Age
                    </label>
                    <input
                      id="age-dial"
                      className="panel-age-dial"
                      type="range"
                      min={0}
                      max={12}
                      step={0.5}
                      value={age}
                      name="child-age"
                      autoComplete="off"
                      aria-valuetext={ageLabel(age)}
                      onChange={(e) => onAgeChange(Number(e.target.value))}
                    />
                    <span className="panel-age-val" aria-hidden="true">
                      {ageLabel(age)}
                    </span>
                  </div>
                  <div className="panel-prefs-filter">
                    <span className="prefs-label" id="been-filter-label">
                      Places we’ve been
                    </span>
                    <button
                      type="button"
                      className={`been-toggle${beenOnly ? " on" : ""}`}
                      role="switch"
                      aria-checked={beenOnly}
                      aria-labelledby="been-filter-label"
                      onClick={() => setBeenOnly((v) => !v)}
                    >
                      <span className="been-toggle-track" aria-hidden="true">
                        <span className="been-toggle-knob" />
                      </span>
                      <span className="been-toggle-state">{beenOnly ? "On" : "Off"}</span>
                    </button>
                  </div>
                  <div className="panel-prefs-home">
                    <label className="prefs-label" htmlFor="home-location">
                      Home
                    </label>
                    <input
                      id="home-location"
                      className="panel-home-input"
                      type="text"
                      value={home}
                      maxLength={60}
                      placeholder="e.g. Kowloon Tong"
                      autoComplete="address-level2"
                      onChange={(e) => onHomeChange(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <section className="suggestions-card glass-panel" aria-labelledby="suggest-heading">
            <h2 id="suggest-heading" className="sr-only">
              Suggestions
            </h2>

            <form
              className="g2-capsule"
              onSubmit={(e) => {
                e.preventDefault();
                runSuggest();
              }}
            >
              <button
                type="button"
                className={`g2-mic${listening ? " is-on" : ""}`}
                aria-label={listening ? "Listening…" : "Dictate search"}
                onClick={startDictation}
              >
                <MicIcon />
              </button>
              <label className="sr-only" htmlFor="place-search">
                What do you want this weekend?
              </label>
              <input
                id="place-search"
                type="search"
                value={searchDraft}
                placeholder="I want to explore the nature"
                onChange={(e) => setSearchDraft(e.target.value)}
                autoComplete="off"
              />
              <button type="submit" className="btn btn-solid g2-suggest-btn" disabled={searchLoading}>
                Suggest
              </button>
            </form>

            <div className="g2-list-wrap">
              {placeList.length > 0 ? (
                <ul className="g2-rows" aria-label="Suggested places">
                  {placeList.map((hit) => {
                    const beenDate = beenDateForHit(hit, visitedById);
                    const isFav = isFavoriteHit(hit, favoriteSet);
                    const open = expandedId === hit.id;
                    return (
                      <li key={hit.id} className={`g2-row${open ? " is-open" : ""}${beenDate ? " is-been" : ""}`}>
                        <div className="g2-row-main">
                          <button
                            type="button"
                            className="g2-expand-btn"
                            aria-expanded={open}
                            aria-label={open ? `Collapse ${hit.title}` : `Add ${hit.title} to calendar`}
                            onClick={() => toggleExpand(hit.id)}
                          >
                            {open ? "▾" : "+"}
                          </button>
                          <button
                            type="button"
                            className="g2-row-body"
                            onClick={() => pickPlaceIntoComposer(hit)}
                          >
                            <span className="g2-row-title">{hit.title}</span>
                            <span className="g2-row-sub">
                              {formatEtaLine(hit.etaMins, hit.nearHome)}
                            </span>
                          </button>
                          <div className="g2-row-aside">
                            {beenDate ? (
                              <span className="g2-been" title={`Been ${formatBeenDate(beenDate)}`}>
                                ✓ BEEN
                              </span>
                            ) : null}
                            <button
                              type="button"
                              className={`g2-star${isFav ? " on" : ""}`}
                              aria-label={isFav ? `Unfavorite ${hit.title}` : `Favorite ${hit.title}`}
                              aria-pressed={isFav}
                              onClick={() => toggleFavorite(hit.id)}
                            >
                              ★
                            </button>
                          </div>
                        </div>
                        {open ? (
                          <form
                            className="g2-expand-slot"
                            onSubmit={(e) => {
                              e.preventDefault();
                              addFromSuggestion(hit);
                            }}
                          >
                            <label className="sr-only" htmlFor={`row-date-${hit.id}`}>
                              Date
                            </label>
                            <input
                              id={`row-date-${hit.id}`}
                              type="date"
                              value={rowDate}
                              onChange={(e) => setRowDate(e.target.value || selectedDate)}
                            />
                            <label className="sr-only" htmlFor={`row-time-${hit.id}`}>
                              Time
                            </label>
                            <input
                              id={`row-time-${hit.id}`}
                              type="time"
                              value={rowTime}
                              onChange={(e) => setRowTime(e.target.value || "15:00")}
                            />
                            <button type="submit" className="btn btn-solid g2-add-btn">
                              Add
                            </button>
                          </form>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="g2-empty">
                  {searchLoading
                    ? "Suggesting from free HK sources…"
                    : beenOnly
                      ? "No visited places match. Turn Places we’ve been off to see more."
                      : "Try Suggest for nature, parks, or 行山."}
                </p>
              )}
            </div>
          </section>
        </div>
      </main>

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
