"use client";

import { useMemo, useState } from "react";
import { PLACES } from "@/lib/places";
import type { UserEvent } from "@/lib/types";
import { FilterIcon, HeartIcon, SearchIcon } from "./Icons";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toKey(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function monthLabel(y: number, m: number) {
  return new Date(y, m, 1).toLocaleString("en-HK", { month: "long", year: "numeric" });
}

export function CalendarView({
  events,
  onAdd,
  onRemove,
}: {
  events: UserEvent[];
  onAdd: (event: Omit<UserEvent, "id">) => void;
  onRemove: (id: string) => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(toKey(now.getFullYear(), now.getMonth(), now.getDate()));
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = new Date(year, month, 1).getDay();
  const eventDates = useMemo(() => new Set(events.map((e) => e.date)), [events]);

  const dayEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((e) => e.date === selected)
      .filter((e) => !q || `${e.title} ${e.note ?? ""}`.toLowerCase().includes(q));
  }, [events, selected, query]);

  const ideaCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLACES.filter((p) => !q || `${p.name} ${p.blurb}`.toLowerCase().includes(q)).slice(0, 5);
  }, [query]);

  function shiftMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  }

  function submitEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({ title: title.trim(), date: selected, note: note.trim() || undefined });
    setTitle("");
    setNote("");
    setShowForm(false);
  }

  const cells: Array<number | null> = [
    ...Array.from({ length: startWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedLabel = (() => {
    const [y, m, d] = selected.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleString("en-HK", { month: "short", day: "numeric" });
  })();

  return (
    <div className="calendar-layout">
      <section className="panel">
        <div className="panel-pad">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button type="button" className="btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                ‹
              </button>
              <h1 className="panel-title">{monthLabel(year, month)}</h1>
              <button type="button" className="btn" aria-label="Next month" onClick={() => shiftMonth(1)}>
                ›
              </button>
            </div>
            <button type="button" className="btn" onClick={() => setShowForm(true)}>
              + Add my event
            </button>
          </div>

          <div className="cal-grid" role="grid" aria-label="Month calendar">
            {WEEKDAYS.map((d) => (
              <div key={d} className="cal-head" role="columnheader">
                {d}
              </div>
            ))}
            {cells.map((day, idx) => {
              if (day == null) {
                return <button key={`e-${idx}`} type="button" className="cal-cell" disabled />;
              }
              const key = toKey(year, month, day);
              return (
                <button
                  key={key}
                  type="button"
                  className="cal-cell"
                  data-selected={key === selected}
                  data-has-event={eventDates.has(key)}
                  onClick={() => setSelected(key)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="panel">
        <div
          className="panel-pad"
          style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1, minHeight: 0 }}
        >
          <div className="search-row">
            <SearchIcon />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events, hikes, views..."
              aria-label="Search events"
            />
            <span className="icon-btn" aria-hidden>
              <FilterIcon />
            </span>
          </div>

          <div className="place-list">
            {dayEvents.map((ev) => (
              <div key={ev.id} className="place-row" style={{ gridTemplateColumns: "78px 1fr auto" }}>
                <span className="place-thumb" style={{ background: "linear-gradient(135deg,#c9d9e4,#e8dcc8)" }} />
                <div className="place-meta">
                  <h3>{ev.title}</h3>
                  <p className="when">
                    {selectedLabel} · your event
                  </p>
                  <p>{ev.note || "Your outing"}</p>
                </div>
                <button type="button" className="btn" onClick={() => onRemove(ev.id)}>
                  Remove
                </button>
              </div>
            ))}

            {ideaCards.map((p) => (
              <button
                key={p.id}
                type="button"
                className="place-row"
                onClick={() => {
                  setTitle(p.name);
                  setNote(p.blurb);
                  setShowForm(true);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="place-thumb" src={p.thumb} alt="" />
                <span className="place-meta">
                  <h3>{p.name}</h3>
                  <p className="when">
                    {selectedLabel} · 09:00 AM
                  </p>
                  <p>{p.blurb}</p>
                </span>
                <span className="icon-btn" aria-hidden>
                  <HeartIcon />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {showForm && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowForm(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submitEvent}>
            <h2 className="panel-title" style={{ fontSize: "1.25rem" }}>
              Add my event
            </h2>
            <p className="panel-sub" style={{ marginTop: 0 }}>
              Date: {selected}
            </p>
            <label>
              <span className="field-label">Title</span>
              <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </label>
            <label>
              <span className="field-label">Note</span>
              <input className="field" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save event
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
