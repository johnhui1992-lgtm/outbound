export function MountainMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M4 24 L12 10 L16 16 L20 8 L28 24 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="none"
      />
      <path d="M12 24 H22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16.5 16.5 L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Compact “Been” mark — check in a circle (not a heart/favorite). */
export function BeenIcon({ filled }: { filled?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.25"
        stroke="currentColor"
        strokeWidth="1.7"
        fill={filled ? "currentColor" : "none"}
      />
      <path
        d="M8.2 12.2 L10.8 14.8 L15.8 9.4"
        stroke={filled ? "#fff" : "currentColor"}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SuitcaseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M9 7 V5.5 A1.5 1.5 0 0 1 10.5 4 h3 A1.5 1.5 0 0 1 15 5.5 V7"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path d="M3 12 h18" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

export function SunCloudIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9" cy="10" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M9 4.5 V5.8 M9 14.2 V15.5 M4.5 10 H5.8 M12.2 10 H13.5 M5.8 6.8 L6.7 7.7 M11.3 12.3 L12.2 13.2 M12.2 6.8 L11.3 7.7 M5.8 13.2 L6.7 12.3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M10 16.5 h7.2 a3 3 0 0 0 .2-6 4.2 4.2 0 0 0-7.8 1.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7 h16 M7 12 h10 M10 17 h4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WaterBottleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M10 3.5 h4 M11 3.5 V5.5 M13 3.5 V5.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M9 5.5 h6 l1 3.2 V18.5 a2 2 0 0 1 -2 2 h-4 a2 2 0 0 1 -2 -2 V8.7 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M9.2 11.5 h5.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function SnackIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 14.5 c0-3.2 3.1-5.5 7-5.5 s7 2.3 7 5.5 c0 1.2-.6 2.2-1.6 2.9 H6.6 C5.6 16.7 5 15.7 5 14.5 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 9.2 C9.2 7.4 10.4 6.2 12 6.2 c1.6 0 2.8 1.2 3.5 3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WipesIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="4.5" width="14" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 9.5 h8 M8 13 h8 M8 16.5 h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
