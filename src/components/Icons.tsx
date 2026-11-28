export function MountainMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden>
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
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16.5 16.5 L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function HeartIcon({ filled }: { filled?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} aria-hidden>
      <path
        d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8.2a3.8 3.8 0 0 1 7 2.6C19 15.6 12 20 12 20Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SuitcaseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9 7 V5.5 A1.5 1.5 0 0 1 10.5 4 h3 A1.5 1.5 0 0 1 15 5.5 V7" stroke="currentColor" strokeWidth="1.7" />
      <path d="M3 12 h18" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

export function SunCloudIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="9" cy="10" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 4.5 V5.8 M9 14.2 V15.5 M4.5 10 H5.8 M12.2 10 H13.5 M5.8 6.8 L6.7 7.7 M11.3 12.3 L12.2 13.2 M12.2 6.8 L11.3 7.7 M5.8 13.2 L6.7 12.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M10 16.5 h7.2 a3 3 0 0 0 .2-6 4.2 4.2 0 0 0-7.8 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 7 h16 M7 12 h10 M10 17 h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
