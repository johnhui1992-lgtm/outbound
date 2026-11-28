"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { PLACES, TYPE_LABELS } from "@/lib/places";
import type { District, PlaceType, Prefs } from "@/lib/types";

const TYPE_OPTIONS: PlaceType[] = ["harbour", "hike", "park", "seasonal", "beach"];

const DISTRICT_OPTIONS: { id: District; label: string }[] = [
  { id: "Hong Kong Island", label: "Central / Island" },
  { id: "Kowloon", label: "Kowloon" },
  { id: "New Territories", label: "New Territories" },
];

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
}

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
  const [ageError, setAgeError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const softPlayId = useId();

  useEffect(() => {
    setDraft(prefs);
  }, [prefs]);

  useLayoutEffect(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const node = closeRef.current;
    node?.focus();
    return () => {
      restoreFocusRef.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const nodes = focusableIn(dialogRef.current);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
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

  function bumpAge(delta: number) {
    setAgeError(null);
    setDraft((d) => {
      const next = Math.round((d.childAge + delta) * 10) / 10;
      return { ...d, childAge: Math.min(12, Math.max(0.5, next)) };
    });
  }

  function onAgeInput(raw: string) {
    const cleaned = raw.trim().replace(/,/g, ".");
    if (!cleaned) {
      setAgeError("Enter an age in years");
      return;
    }
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0.5 || num > 12) {
      setAgeError("Use a number between 0.5 and 12");
      return;
    }
    setAgeError(null);
    setDraft((d) => ({ ...d, childAge: Math.round(num * 10) / 10 }));
  }

  function save() {
    if (ageError) return;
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
        ref={dialogRef}
        className="modal prefs-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Preferences"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="prefs-head">
          Preferences
          <button
            ref={closeRef}
            type="button"
            className="prefs-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="prefs-body">
          <div className="age-fields">
            <label>
              <span className="field-label">Child label</span>
              <input
                className="field"
                name="child-label"
                autoComplete="off"
                spellCheck={false}
                value={draft.childLabel}
                onChange={(e) => setDraft({ ...draft, childLabel: e.target.value })}
              />
            </label>
            <div>
              <span className="field-label" id="child-age-label">
                Child age (years)
              </span>
              <div className="age-dial">
                <button
                  type="button"
                  className="age-step"
                  aria-label="Decrease age"
                  onClick={() => bumpAge(-0.5)}
                >
                  −
                </button>
                <input
                  className="field age-input"
                  name="child-age"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  aria-labelledby="child-age-label"
                  aria-invalid={Boolean(ageError)}
                  aria-describedby={ageError ? "child-age-error" : undefined}
                  value={String(draft.childAge)}
                  onChange={(e) => onAgeInput(e.target.value)}
                />
                <button
                  type="button"
                  className="age-step"
                  aria-label="Increase age"
                  onClick={() => bumpAge(0.5)}
                >
                  +
                </button>
                <span className="age-unit" aria-hidden="true">
                  yrs
                </span>
              </div>
              {ageError && (
                <p id="child-age-error" className="field-error" role="alert">
                  {ageError}
                </p>
              )}
            </div>
          </div>

          <div>
            <span className="field-label">Favourite type</span>
            <div className="filter-pills">
              {TYPE_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="pill"
                  aria-pressed={draft.favouriteTypes.includes(t)}
                  onClick={() => toggleType(t)}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="toggle">
            <span id={softPlayId} style={{ fontWeight: 600 }}>
              Avoid soft play
            </span>
            <button
              type="button"
              className="toggle-track"
              role="switch"
              aria-checked={draft.avoidSoftPlay}
              aria-labelledby={softPlayId}
              onClick={() => setDraft({ ...draft, avoidSoftPlay: !draft.avoidSoftPlay })}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <div>
            <span className="field-label">Districts</span>
            <div className="check-row">
              {DISTRICT_OPTIONS.map((d) => (
                <label key={d.id} className="check-item">
                  <input
                    type="checkbox"
                    name="district"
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
                  Mark places as Been so Suggest skips them.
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

          <button type="button" className="btn btn-primary btn-block" onClick={save} disabled={Boolean(ageError)}>
            {savedFlash ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
