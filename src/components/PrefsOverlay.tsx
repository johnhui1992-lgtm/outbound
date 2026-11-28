"use client";

import { useEffect, useState } from "react";
import { PLACES, TYPE_LABELS } from "@/lib/places";
import type { District, PlaceType, Prefs } from "@/lib/types";

const TYPE_OPTIONS: PlaceType[] = ["harbour", "hike", "park", "seasonal", "beach"];

const DISTRICT_OPTIONS: { id: District; label: string }[] = [
  { id: "Hong Kong Island", label: "Central / Island" },
  { id: "Kowloon", label: "Kowloon" },
  { id: "New Territories", label: "New Territories" },
];

export function PrefsOverlay({
  prefs,
  onSave,
  onClose,
}: {
  prefs: Prefs;
  onSave: (next: Prefs) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(prefs);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setDraft(prefs);
  }, [prefs]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggleType(t: PlaceType) {
    setDraft((d) => ({
      ...d,
      favouriteTypes: d.favouriteTypes.includes(t)
        ? d.favouriteTypes.filter((x) => x !== t)
        : [...d.favouriteTypes, t],
    }));
  }

  function toggleDistrict(dist: District) {
    setDraft((d) => ({
      ...d,
      districts: d.districts.includes(dist)
        ? d.districts.filter((x) => x !== dist)
        : [...d.districts, dist],
    }));
  }

  function removeBeen(id: string) {
    setDraft((d) => ({ ...d, beenIds: d.beenIds.filter((x) => x !== id) }));
  }

  function save() {
    onSave(draft);
    setSavedFlash(true);
    window.setTimeout(() => {
      setSavedFlash(false);
      onClose();
    }, 700);
  }

  const beenPlaces = draft.beenIds
    .map((id) => PLACES.find((p) => p.id === id))
    .filter(Boolean);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal prefs-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Preferences"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="prefs-head">
          Preferences
          <button type="button" className="prefs-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="prefs-body">
          <label>
            <span className="field-label">child age</span>
            <input
              className="field"
              value={`${draft.childLabel} ${draft.childAge} yrs`}
              onChange={(e) => {
                const raw = e.target.value.trim();
                const match = raw.match(/^(.*?)(\d+(?:\.\d+)?)\s*yrs?$/i);
                if (match) {
                  setDraft({
                    ...draft,
                    childLabel: match[1].trim() || draft.childLabel,
                    childAge: Number(match[2]),
                  });
                } else {
                  const num = raw.match(/(\d+(?:\.\d+)?)/);
                  setDraft({
                    ...draft,
                    childLabel:
                      raw.replace(/[\d.]+/, "").replace(/yrs?/i, "").trim() || draft.childLabel,
                    childAge: num ? Number(num[1]) : draft.childAge,
                  });
                }
              }}
              aria-label="Child age"
            />
          </label>

          <div>
            <span className="field-label">favourite type</span>
            <div className="filter-pills">
              {TYPE_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="pill"
                  data-on={draft.favouriteTypes.includes(t)}
                  onClick={() => toggleType(t)}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="toggle">
            <span style={{ fontWeight: 600 }}>Avoid soft play</span>
            <button
              type="button"
              className="toggle-track"
              role="switch"
              aria-checked={draft.avoidSoftPlay}
              onClick={() => setDraft({ ...draft, avoidSoftPlay: !draft.avoidSoftPlay })}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div>
            <span className="field-label">districts</span>
            <div className="check-row">
              {DISTRICT_OPTIONS.map((d) => (
                <label key={d.id} className="check-item">
                  <input
                    type="checkbox"
                    checked={draft.districts.includes(d.id)}
                    onChange={() => toggleDistrict(d.id)}
                  />
                  {d.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <span className="field-label">Been visited</span>
            <div className="been-tags">
              {beenPlaces.length === 0 && (
                <span className="panel-sub" style={{ margin: 0 }}>
                  Heart places to mark Been.
                </span>
              )}
              {beenPlaces.map((p) =>
                p ? (
                  <span key={p.id} className="tag">
                    {p.name}
                    <button type="button" aria-label={`Remove ${p.name}`} onClick={() => removeBeen(p.id)}>
                      ×
                    </button>
                  </span>
                ) : null,
              )}
            </div>
          </div>

          <button type="button" className="btn btn-primary btn-block" onClick={save}>
            {savedFlash ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
