"use client";

import type { Place } from "@/lib/types";
import { placePrimaryName } from "@/lib/places";

/** Teal / burnt orange / sage — style ref */
const PIN_COLORS = ["#2a9d9a", "#c46a3a", "#7a8f5a"] as const;

const REGION_LABELS: { text: string; x: number; y: number; size?: number; weight?: number }[] = [
  { text: "LANTAU ISLAND", x: 22, y: 58, size: 1.85 },
  { text: "KOWLOON", x: 52, y: 33, size: 2.15 },
  { text: "HONG KONG", x: 54, y: 60, size: 2.45, weight: 750 },
];

/** Extra road strokes in viewBox space (match circled ref density). */
const ROAD_PATHS: string[] = [
  // Kowloon grid
  "M 46 30 L 50 32 L 54 34 L 58 36",
  "M 48 28 L 52 30 L 56 32 L 60 35",
  "M 50 36 L 53 34 L 56 33 L 59 32",
  "M 45 34 L 49 36 L 53 38",
  // Harbour / cross
  "M 50 42 L 52 45 L 54 48 L 56 50",
  "M 48 46 L 52 47 L 56 48 L 60 49",
  // HK Island north
  "M 46 55 L 50 56 L 55 57 L 60 58 L 65 59",
  "M 48 58 L 52 59 L 57 60 L 62 61",
  // Island south / Stanley
  "M 52 64 L 56 68 L 60 72 L 63 76",
  "M 55 66 L 58 70 L 61 74",
  // Shek O
  "M 64 62 L 70 64 L 75 67 L 79 70",
  "M 66 66 L 72 68 L 77 71",
  // Lantau
  "M 14 52 L 18 50 L 24 48 L 30 47",
  "M 16 56 L 22 54 L 28 52",
  "M 18 60 L 24 58 L 30 56",
  // NT spine
  "M 42 18 L 48 22 L 52 26 L 55 30",
  "M 50 16 L 54 20 L 58 24 L 60 28",
  "M 58 20 L 62 24 L 66 28",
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
  if (place.id === "christmas-harbour" || place.id === "avenue-of-stars") {
    return "Victoria Harbour";
  }
  if (place.id === "shek-o-beach") return "Shek O Beach";
  if (place.id === "stanley-promenade") return "Stanley";
  if (place.id === "repulse-bay") return "Repulse Bay";

  const primary = placePrimaryName(place);
  if (/[\u4e00-\u9fff]/.test(primary) && primary.length > 4) {
    const en = place.name
      .replace(/ Beach$/, "")
      .replace(/ Promenade$/, "")
      .replace(/^Christmas harbour lights.*/, "Victoria Harbour");
    return en.length > 18 ? `${en.slice(0, 16)}…` : en;
  }
  const name = primary
    .replace(/ Beach$/, "")
    .replace(/ Park$/, "")
    .replace(/ Promenade$/, "")
    .replace(/^Christmas harbour lights.*/, "Victoria Harbour");
  return name.length > 18 ? `${name.slice(0, 16)}…` : name;
}

function pickSpread(places: Place[], limit = 3): Place[] {
  // Match circled ref pin set: harbour + Shek O + Stanley
  const preferred = ["christmas-harbour", "avenue-of-stars", "shek-o-beach", "stanley-promenade"];
  const ordered = [
    ...(preferred.map((id) => places.find((p) => p.id === id)).filter(Boolean) as Place[]),
    ...places.filter((p) => !preferred.includes(p.id)),
  ];
  const picked: Place[] = [];
  for (const p of ordered) {
    const pos = project(p.lat, p.lng);
    const tooClose = picked.some((q) => {
      const o = project(q.lat, q.lng);
      const dx = pos.x - o.x;
      const dy = pos.y - o.y;
      return dx * dx + dy * dy < 55;
    });
    if (!tooClose) picked.push(p);
    if (picked.length >= limit) break;
  }
  // Ensure Stanley label appears even if a closer south pin won
  if (!picked.some((p) => p.id === "stanley-promenade")) {
    const stanley = places.find((p) => p.id === "stanley-promenade");
    if (stanley && picked.length) {
      picked[picked.length - 1] = stanley;
    } else if (stanley) {
      picked.push(stanley);
    }
  }
  return picked.slice(0, limit);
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
  const shown = pickSpread(ordered, 3);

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

        <g
          fill="none"
          stroke="rgba(255,252,245,0.55)"
          strokeWidth="0.28"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        >
          {ROAD_PATHS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>

        <g fill="rgba(26,47,74,0.48)" fontFamily="var(--font-ui), Manrope, sans-serif" fontWeight="700">
          {REGION_LABELS.map((l) => (
            <text
              key={l.text}
              x={l.x}
              y={l.y}
              textAnchor="middle"
              fontSize={l.size ?? 2.1}
              fontWeight={l.weight ?? 700}
              letterSpacing={
                /[A-Z]/.test(l.text) && l.text === l.text.toUpperCase() ? "0.12" : "0.02"
              }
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
                fontSize="2.2"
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
