"use client";

import { useMemo } from "react";
import {
  dayShort,
  formatKey,
  monthLabel,
  parseKey,
  toKey,
  weekDays,
} from "@/lib/dates";
import { PLACES } from "@/lib/places";
import type { UserEvent } from "@/lib/types";
import { HkMap } from "./HkMap";

const WEEKDAY_HEADS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type CalMode = "weekly" | "monthly";

export function CalendarPanel({
  mode,
  onMode,
  selectedKey,
  onSelectDay,
  events,
  mapsApiKey,
  mapPlaceIds,
  onSelectPlace,
}: {
  mode: CalMode;
  onMode: (m: CalMode) => void;
  selectedKey: string;
  onSelectDay: (key: string) => void;
  events: UserEvent[];
  mapsApiKey?: string;
  mapPlaceIds: string[];
  onSelectPlace: (id: string) => void;
}) {
  const selected = parseKey(selectedKey);
  const week = weekDays(selected);
  const year = selected.getFullYear();
  const month = selected.getMonth();

  const eventDates = useMemo(() => new Set(events.map((e) => e.date)), [events]);

  const dayEvents = useMemo(
    () => events.filter((e) => e.date === selectedKey),
    [events, selectedKey],
  );

  const weekRange = `${week[0].getDate()}–${week[6].getDate()} ${week[0].toLocaleString("en-HK", { month: "short" })}`;
  const selectedNice = selected.toLocaleString("en-HK", { weekday: "short", day: "numeric" });

  const title = mode === "weekly" ? "This week" : monthLabel(year, month);
  const sub =
    mode === "weekly"
      ? `${weekRange} · ${selectedNice} selected`
      : `Monthly · ${selectedNice} selected`;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = new Date(year, month, 1).getDay();
  const cells: Array<{ day: number; inMonth: boolean; key: string } | null> = [];
  const prevDays = new Date(year, month, 0).getDate();
  for (let i = 0; i < startWeekday; i++) {
    const d = prevDays - startWeekday + 1 + i;
    const dt = new Date(year, month - 1, d);
    cells.push({ day: d, inMonth: false, key: formatKey(dt) });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, inMonth: true, key: toKey(year, month, d) });
  }
  let next = 1;
  while (cells.length % 7 !== 0) {
    const dt = new Date(year, month + 1, next);
    cells.push({ day: next, inMonth: false, key: formatKey(dt) });
    next += 1;
  }

  function shiftMonth(delta: number) {
    const base = new Date(year, month + delta, 1);
    const dim = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const day = Math.min(selected.getDate(), dim);
    onSelectDay(toKey(base.getFullYear(), base.getMonth(), day));
  }

  const mapPlaces = mapPlaceIds
    .map((id) => PLACES.find((p) => p.id === id))
    .filter(Boolean) as typeof PLACES;
  const hasMap = Boolean(mapsApiKey?.trim()) && mode === "weekly";

  return (
    <section className={`panel panel-left ${mode === "monthly" ? "is-monthly" : "is-weekly"}`}>
      <div className="cal-pad">
        <div className="cal-row">
          <div>
            <h1 className="panel-title cal-title">{title}</h1>
            <p className="panel-sub cal-sub">{sub}</p>
          </div>
          <div className="seg" role="group" aria-label="Calendar mode">
            <button
              type="button"
              className={mode === "weekly" ? "on" : undefined}
              onClick={() => onMode("weekly")}
            >
              Weekly
            </button>
            <button
              type="button"
              className={mode === "monthly" ? "on" : undefined}
              onClick={() => onMode("monthly")}
            >
              Monthly
            </button>
          </div>
        </div>

        {mode === "weekly" && (
          <>
            <div className="week-strip" role="list">
              {week.map((d) => {
                const key = formatKey(d);
                const sel = key === selectedKey;
                const has = eventDates.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    role="listitem"
                    className={`week-day${sel ? " sel" : ""}`}
                    onClick={() => onSelectDay(key)}
                  >
                    <span>{dayShort(d)}</span>
                    <span className="n">{d.getDate()}</span>
                    {has ? <span className="dot" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
            {!hasMap && (
              <div className="day-events week-day-events">
                <h3>{selectedNice} · your day</h3>
                {dayEvents.length === 0 && (
                  <p className="empty-day">No plans yet — pick a suggestion.</p>
                )}
                {dayEvents.map((ev) => (
                  <div key={ev.id} className="event-row">
                    <span className="t">{ev.note || "—"}</span>
                    <span>{ev.title}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {mode === "monthly" && (
          <div className="month-block">
            <div className="cal-row month-nav">
              <div className="month-name">{monthLabel(year, month)}</div>
              <div className="month-arrows">
                <button type="button" className="ob-chip tiny" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                  ‹
                </button>
                <button type="button" className="ob-chip tiny" onClick={() => shiftMonth(1)} aria-label="Next month">
                  ›
                </button>
              </div>
            </div>
            <div className="month-grid">
              {WEEKDAY_HEADS.map((h) => (
                <div key={h} className="mh">
                  {h}
                </div>
              ))}
              {cells.map((c) =>
                c ? (
                  <button
                    key={c.key + String(c.inMonth)}
                    type="button"
                    className={`mc${!c.inMonth ? " muted" : ""}${c.key === selectedKey ? " sel" : ""}`}
                    onClick={() => onSelectDay(c.key)}
                  >
                    {c.day}
                    {eventDates.has(c.key) ? <span className="dot" aria-hidden /> : null}
                  </button>
                ) : null,
              )}
            </div>
            <div className="day-events">
              <h3>{selectedNice} · your day</h3>
              {dayEvents.length === 0 && <p className="empty-day">No plans yet — pick a suggestion.</p>}
              {dayEvents.map((ev) => (
                <div key={ev.id} className="event-row">
                  <span className="t">{ev.note || "—"}</span>
                  <span>{ev.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {hasMap && (
        <div className="week-map">
          <span className="map-tag">This week on the map</span>
          <HkMap
            places={mapPlaces.length ? mapPlaces : PLACES.slice(0, 6)}
            selectedId={null}
            onSelect={onSelectPlace}
            apiKey={mapsApiKey}
          />
        </div>
      )}
    </section>
  );
}
