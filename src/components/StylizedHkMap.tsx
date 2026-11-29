"use client";

import type { Place } from "@/lib/types";
import { placePrimaryName } from "@/lib/places";

/** Teal / burnt orange / sage — style ref */
const PIN_COLORS = ["#2a9d9a", "#c46a3a", "#7a8f5a"] as const;

const REGION_LABELS: { text: string; x: number; y: number; size?: number }[] = [
  { text: "LANTAU ISLAND", x: 20, y: 58, size: 1.9 },
  { text: "KOWLOON", x: 52, y: 34, size: 2.2 },
  { text: "HONG KONG", x: 54, y: 62, size: 2.4 },
  { text: "Stanley", x: 62, y: 78, size: 2.0 },
  { text: "Shek O", x: 78, y: 72, size: 2.0 },
];

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - 113.84) / (114.42 - 113.84)) * 90 + 5;
  const y = ((22.55 - lat) / (22.55 - 22.17)) * 80 + 8;
  return {
    x: Math.min(95, Math.max(5, x)),
    y: Math.min(92, Math.max(6, y)),
  };
}

function shortLabel(place: Place): string {
  const primary = placePrimaryName(place);
  // Prefer short English location tags for map when Chinese is long
  if (/[\u4e00-\u9fff]/.test(primary) && primary.length > 4) {
    const en = place.name
      .replace(/ Beach$/, "")
      .replace(/ Promenade$/, "")
      .replace(/^Christmas harbour lights.*/, "Victoria Harbour")
      .replace(/^Avenue of Stars$/, "Victoria Harbour");
    return en.length > 16 ? `${en.slice(0, 14)}…` : en;
  }
  const name = primary
    .replace(/ Beach$/, "")
    .replace(/ Park$/, "")
    .replace(/ Promenade$/, "")
    .replace(/^Christmas harbour lights.*/, "Victoria Harbour");
  return name.length > 16 ? `${name.slice(0, 14)}…` : name;
}

function pickSpread(places: Place[], limit = 4): Place[] {
  const picked: Place[] = [];
  for (const p of places) {
    const pos = project(p.lat, p.lng);
    const tooClose = picked.some((q) => {
      const o = project(q.lat, q.lng);
      const dx = pos.x - o.x;
      const dy = pos.y - o.y;
      return dx * dx + dy * dy < 70;
    });
    if (!tooClose) picked.push(p);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function StylizedHkMap({
  places,
  selectedId,
  onSelect,
}: {
  places: Place[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
}) {
  const ordered = [
    ...(selectedId ? places.filter((p) => p.id === selectedId) : []),
    ...places.filter((p) => p.id !== selectedId),
  ];
  const shown = pickSpread(ordered, 4);

  return (
    <div className="stylized-map" role="img" aria-label="This week on a stylized Hong Kong map">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="stylized-map-plate"
        src="/hk-map-land.png"
        alt=""
        width={1280}
        height={720}
        draggable={false}
      />

      <svg className="stylized-map-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="pinShadow" x="-60%" y="-50%" width="220%" height="220%">
            <feDropShadow dx="0.2" dy="0.55" stdDeviation="0.4" floodColor="#1a2f4a" floodOpacity="0.3" />
          </filter>
        </defs>

        <g fill="rgba(26,47,74,0.45)" fontFamily="var(--font-ui), Manrope, sans-serif" fontWeight="700">
          {REGION_LABELS.map((l) => (
            <text
              key={l.text}
              x={l.x}
              y={l.y}
              textAnchor="middle"
              fontSize={l.size ?? 2.1}
              letterSpacing={/[A-Z]/.test(l.text) && l.text === l.text.toUpperCase() ? "0.12" : "0.02"}
            >
              {l.text}
            </text>
          ))}
        </g>

        {shown.map((place, i) => {
          const { x, y } = project(place.lat, place.lng);
          const color = PIN_COLORS[i % PIN_COLORS.length];
          const selected = place.id === selectedId;
          const label = shortLabel(place);
          const labelLeft = x > 58;
          const tipY = y + 3.5;
          const headY = y - 1.15;
          return (
            <g
              key={place.id}
              className={`map-pin${selected ? " is-selected" : ""}`}
              style={{ cursor: "pointer" }}
              filter="url(#pinShadow)"
              onClick={() => onSelect(place.id)}
              role="button"
              tabIndex={0}
              aria-label={placePrimaryName(place)}
              aria-pressed={selected}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(place.id);
                }
              }}
            >
              <path
                d={`M ${x} ${tipY}
                    C ${x - 3.2} ${y + 0.55}, ${x - 3.2} ${y - 3.5}, ${x} ${y - 4.15}
                    C ${x + 3.2} ${y - 3.5}, ${x + 3.2} ${y + 0.55}, ${x} ${tipY} Z`}
                fill="#fff"
              />
              <path
                d={`M ${x} ${tipY - 0.6}
                    C ${x - 2.3} ${y + 0.3}, ${x - 2.3} ${y - 2.75}, ${x} ${y - 3.25}
                    C ${x + 2.3} ${y - 2.75}, ${x + 2.3} ${y + 0.3}, ${x} ${tipY - 0.6} Z`}
                fill={color}
              />
              <circle cx={x} cy={headY} r="0.9" fill="#fff" />
              <text
                x={labelLeft ? x - 3.4 : x + 3.4}
                y={y + 0.35}
                textAnchor={labelLeft ? "end" : "start"}
                fill="#1a2f4a"
                fontSize="2.35"
                fontWeight="650"
                fontFamily="var(--font-ui), Manrope, sans-serif"
                style={{ pointerEvents: "none" }}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="map-chrome" aria-hidden="true">
        <div className="map-zoom">
          <span>+</span>
          <span>−</span>
        </div>
      </div>
    </div>
  );
}
