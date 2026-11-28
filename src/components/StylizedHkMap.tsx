"use client";

import type { Place } from "@/lib/types";

const PIN_COLORS = ["#6f8140", "#2f8f8a", "#7a5ea8"] as const;

/** Mercator-ish project into viewBox 0–100 (tuned to stylized HK silhouette). */
function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - 113.82) / (114.42 - 113.82)) * 92 + 4;
  const y = ((22.56 - lat) / (22.56 - 22.16)) * 78 + 10;
  return { x: Math.min(96, Math.max(4, x)), y: Math.min(90, Math.max(8, y)) };
}

function pinPos(place: Place): { x: number; y: number } {
  if (typeof place.x === "number" && typeof place.y === "number") {
    return { x: place.x, y: place.y };
  }
  return project(place.lat, place.lng);
}

function shortLabel(place: Place): string {
  const name = place.name
    .replace(/ Beach$/, "")
    .replace(/ Park$/, "")
    .replace(/ Promenade$/, "")
    .replace(/ Waterfront Park$/, "")
    .replace(/ picnic area$/i, "")
    .replace(/^Christmas harbour lights.*/, "Harbour lights")
    .replace(/^Avenue of Stars$/, "Avenue of Stars");
  return name.length > 16 ? `${name.slice(0, 14)}…` : name;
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
  const shown = places.slice(0, 8);

  return (
    <div className="stylized-map" role="img" aria-label="This week on a stylized Hong Kong map">
      <svg className="stylized-map-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="halo" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="waterWash" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(160, 198, 214, 0.35)" />
            <stop offset="55%" stopColor="rgba(180, 210, 220, 0.18)" />
            <stop offset="100%" stopColor="rgba(210, 225, 230, 0.08)" />
          </linearGradient>
        </defs>

        <rect width="100" height="100" fill="url(#waterWash)" />

        {/* Soft blue halo under cream landmass */}
        <g opacity="0.55" filter="url(#halo)">
          <path
            fill="#8ebfd4"
            d="M8 52 C12 40 18 34 28 32 C36 30 42 28 48 22 C54 16 62 14 70 18 C78 22 84 28 88 36 C92 44 94 54 90 62 C86 70 78 74 70 76 C62 78 54 80 46 78 C38 76 30 74 22 70 C14 66 10 60 8 52 Z"
          />
          <path
            fill="#7eb0c8"
            d="M14 58 C18 70 26 78 38 82 C48 85 58 86 66 84 C74 82 80 78 84 72 L78 68 C74 74 68 76 60 76 C50 76 40 74 32 70 C24 66 18 62 14 58 Z"
          />
        </g>

        {/* Cream landmass — Lantau / Island / Kowloon / NT silhouette */}
        <g className="land">
          {/* Lantau */}
          <path
            fill="rgba(255, 252, 245, 0.92)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="0.3"
            d="M10 58 C14 52 20 50 26 52 C30 54 32 58 30 62 C28 66 22 68 16 66 C12 64 10 61 10 58 Z"
          />
          {/* HK Island */}
          <path
            fill="rgba(255, 252, 245, 0.94)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="0.3"
            d="M40 62 C46 58 54 58 60 60 C64 62 66 66 64 70 C60 74 52 76 46 74 C42 72 38 68 40 62 Z"
          />
          {/* Kowloon */}
          <path
            fill="rgba(255, 252, 245, 0.94)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="0.3"
            d="M44 48 C50 44 58 44 64 48 C66 52 64 56 58 58 C52 60 46 58 44 54 C42 52 42 50 44 48 Z"
          />
          {/* New Territories / Sai Kung arm */}
          <path
            fill="rgba(255, 252, 245, 0.92)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="0.3"
            d="M48 18 C56 14 66 16 74 22 C80 28 84 36 82 44 C80 50 74 52 68 50 C62 48 58 42 56 36 C54 30 52 24 48 18 Z"
          />
          {/* Bridge hint Lantau–Kowloon */}
          <path
            d="M28 56 C34 54 40 52 46 52"
            fill="none"
            stroke="rgba(255,252,245,0.75)"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </g>

        {/* Region whispers */}
        <g className="region-labels" fill="rgba(26,47,74,0.38)" fontSize="2.4" fontFamily="var(--font-ui), sans-serif">
          <text x="16" y="60">Lantau</text>
          <text x="50" y="42">Kowloon</text>
          <text x="46" y="68">Hong Kong</text>
          <text x="68" y="30">New Territories</text>
        </g>

        {shown.map((place, i) => {
          const { x, y } = pinPos(place);
          const color = PIN_COLORS[i % PIN_COLORS.length];
          const selected = place.id === selectedId;
          const label = shortLabel(place);
          const labelLeft = x > 55;
          return (
            <g
              key={place.id}
              className={`map-pin${selected ? " is-selected" : ""}`}
              style={{ cursor: "pointer" }}
              onClick={() => onSelect(place.id)}
              role="button"
              tabIndex={0}
              aria-label={place.name}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(place.id);
                }
              }}
            >
              {/* teardrop */}
              <path
                d={`M ${x} ${y + 3.2}
                    C ${x - 2.6} ${y + 0.2}, ${x - 2.6} ${y - 2.8}, ${x} ${y - 3.4}
                    C ${x + 2.6} ${y - 2.8}, ${x + 2.6} ${y + 0.2}, ${x} ${y + 3.2} Z`}
                fill={color}
                stroke={selected ? "rgba(26,47,74,0.55)" : "rgba(255,255,255,0.55)"}
                strokeWidth={selected ? 0.45 : 0.25}
              />
              <circle cx={x} cy={y - 1.1} r="1.05" fill="#fff" />
              <text
                x={labelLeft ? x - 2.8 : x + 2.8}
                y={y - 0.2}
                textAnchor={labelLeft ? "end" : "start"}
                fill="#1a2f4a"
                fontSize="2.55"
                fontWeight="650"
                fontFamily="var(--font-ui), Manrope, sans-serif"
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
