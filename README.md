# OutBound

Hong Kong family weekend outings — harbour walks, light 行山, parks, and seasonal spots.

## Run locally

```bash
npm install
cp .env.example .env.local   # then add your Maps key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Weekly map

Weekly uses a **stylized cream HK landmass** (SVG) with olive / teal / purple teardrop pins — not Google Maps. Monthly never shows a map.

Optional legacy env (`GOOGLE_MAPS_API_KEY` / `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`) is unused by the weekly stylized map.

## Single-page home

- **Left** — Weekly (week strip + stylized HK map with teardrop pins) ↔ Monthly (month grid + day list, no map)
- **Right** — Suggested for selected day + Places in HK (search / filter / Been + Add to day)
- **Header** — OutBound wordmark + Age dial chip / This Sat / Prefs (Prefs overlay with ± age)
- **Packing** — Water, Snacks, Wipes (icons) + Featured/day packing hint
- Prefs / Been / events persist in `localStorage`; mode/day/place/prefs sync to the URL

Desktop-first cream glass on a scenic HK beach background. Without a Maps key, weekly shows a one-line map note and the day agenda.
