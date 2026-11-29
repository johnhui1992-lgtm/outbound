"use client";

import type { Place } from "@/lib/types";

/** Teal / burnt orange / sage — style ref */
const PIN_COLORS = ["#2a9d9a", "#c46a3a", "#7a8f5a"] as const;

/**
 * Project WGS84 into the stylized HK map image (percent 0–100).
 * Calibrated to /hk-map-land.png (harbour gap + Lantau west).
 */
function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - 113.84) / (114.42 - 113.84)) * 90 + 5;
  const y = ((22.55 - lat) / (22.55 - 22.17)) * 80 + 8;
  return {
    x: Math.min(95, Math.max(5, x)),
    y: Math.min(92, Math.max(6, y)),
  };
}

function shortLabel(place: Place): string {
  const name = place.name
    .replace(/ Beach$/, "")
    .replace(/ Park$/, "")
    .replace(/ Promenade$/, "")
    .replace(/ Waterfront Park$/, "")
    .replace(/ picnic area$/i, "")
    .replace(/^Christmas harbour lights.*/, "Victoria Harbour")
    .replace(/^Avenue of Stars$/, "Tsim Sha Tsui");
  return name.length > 15 ? `${name.slice(0, 13)}…` : name;
}

function pickSpread(places: Place[], limit = 5): Place[] {
  const scored = [...places];
  const picked: Place[] = [];
  for (const p of scored) {
    const pos = project(p.lat, p.lng);
    const tooClose = picked.some((q) => {
      const o = project(q.lat, q.lng);
      const dx = pos.x - o.x;
      const dy = pos.y - o.y;
      return dx * dx + dy * dy < 64; // ~8% apart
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
  // Prefer featured/selected first so it always appears
  const ordered = [
    ...(selectedId ? places.filter((p) => p.id === selectedId) : []),
    ...places.filter((p) => p.id !== selectedId),
  ];
  const shown = pickSpread(ordered, 5);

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
          fill="rgba(26,47,74,0.4)"
          fontSize="2.1"
          fontWeight="700"
          letterSpacing="0.12"
          fontFamily="var(--font-ui), Manrope, sans-serif"
        >
          <text x="52" y="36" textAnchor="middle">
            KOWLOON
          </text>
          <text x="54" y="64" textAnchor="middle">
            HONG KONG
          </text>
          <text x="20" y="60" textAnchor="middle">
            LANTAU
          </text>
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
              aria-label={place.name}
              aria-pressed={selected}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(place.id);
                }
              }}
            >
              {/* White outer ring teardrop */}
              <path
                d={`M ${x} ${tipY}
                    C ${x - 3.2} ${y + 0.55}, ${x - 3.2} ${y - 3.5}, ${x} ${y - 4.15}
                    C ${x + 3.2} ${y - 3.5}, ${x + 3.2} ${y + 0.55}, ${x} ${tipY} Z`}
                fill="#fff"
              />
              {/* Colored fill */}
              <path
                d={`M ${x} ${tipY - 0.6}
                    C ${x - 2.3} ${y + 0.3}, ${x - 2.3} ${y - 2.75}, ${x} ${y - 3.25}
                    C ${x + 2.3} ${y - 2.75}, ${x + 2.3} ${y + 0.3}, ${x} ${tipY - 0.6} Z`}
                fill={color}
              />
              {/* White center hole */}
              <circle cx={x} cy={headY} r="0.9" fill="#fff" />
              <text
                x={labelLeft ? x - 3.4 : x + 3.4}
                y={y + 0.35}
                textAnchor={labelLeft ? "end" : "start"}
                fill="#1a2f4a"
                fontSize="2.4"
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
