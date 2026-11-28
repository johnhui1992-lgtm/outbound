# OutBound

Hong Kong family weekend outings — harbour walks, light 行山, parks, and seasonal spots.

## Run locally

```bash
npm install
cp .env.example .env.local   # then add your Maps key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Google Maps API key

Weekly view uses the **Maps JavaScript API** with this-week HK pins.

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Maps JavaScript API**.
2. Create an API key; restrict it by **HTTP referrer** (`http://localhost:3000/*`, your published app origin).
3. **Local:** put the key in `.env.local`:

```bash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_key_here
```

4. Restart `npm run dev`. Without a key, the weekly map is hidden. Monthly view never shows a map.

**Cursor publish:** Bind secret name **`GOOGLE_MAPS_API_KEY`** (not `NEXT_PUBLIC_`). The server passes it into the weekly map.

## Single-page home

- **Left** — Weekly (week strip + map or day agenda) ↔ Monthly (month grid + day list, no map)
- **Right** — Suggested for selected day + Places in HK (search / filter / Been + Add to day)
- **Header** — OutBound wordmark + Age dial chip / This Sat / Prefs (Prefs overlay with ± age)
- **Packing** — Water, Snacks, Wipes (icons) + Featured/day packing hint
- Prefs / Been / events persist in `localStorage`; mode/day/place/prefs sync to the URL

Desktop-first cream glass on a scenic HK beach background. Without a Maps key, weekly shows a one-line map note and the day agenda.
