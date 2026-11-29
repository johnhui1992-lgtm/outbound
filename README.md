# OutBound

Hong Kong family weekend outings — harbour walks, light 行山, parks, and seasonal spots.

## Run locally

```bash
npm install
cp .env.example .env.local   # then add GOOGLE_MAPS_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Secrets / APIs

| Env | Purpose |
| --- | --- |
| `GOOGLE_MAPS_API_KEY` | **Server-only.** Powers `GET /api/places` (Places API New `searchText`, zh-HK) and `GET /api/places/photo` (photo media proxy). Never passed to client components or `NEXT_PUBLIC_*`. |

**Enable in Google Cloud:** Places API (New). Restrict the key to server use (not Maps JavaScript in the browser).

**Cursor publish:** bind app secret `GOOGLE_MAPS_API_KEY`. Without the key the UI still works on seed places and shows a graceful note.

### Weekly map

Weekly uses a **soft transparent cream HK landmass** (PNG overlay with roads/districts) + SVG labels (Lantau / Kowloon / Hong Kong / Shek O / Stanley) and teal / orange / green teardrop pins with white centers. Monthly never shows a map. Beach + skyline is the full-bleed page background (`public/hk-bg.jpg`).

### Places (Google)

- Catalog + search go through `/api/places` (zh-HK `displayName` as primary card title; English seed name as secondary).
- Photos use proxied Google Places photo URLs via `/api/places/photo?name=…` so the API key stays server-side.
- Missing key → seed catalog + note in the Places column.

## Single-page home

- **Left** — Weekly (week strip + stylized soft HK map) ↔ Monthly (month grid + day list, no map)
- **Right** — Suggested for selected day + Places in HK (Chinese-primary cards, search / filter / Been + Add to day)
- **Header** — OutBound wordmark + Age dial chip / This Sat / Prefs
- **Packing** — Water, Snacks, Wipes + Featured/day packing hint
- Prefs / Been / events persist in `localStorage`; mode/day/place/prefs sync to the URL

Desktop-first cream glass on a scenic HK beach background.
