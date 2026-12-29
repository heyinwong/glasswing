# Glasswing — Coastal NSW Birding Field Journal

**Glasswing** is a 100% static, browser-native **Open Agentic Website** (MVP Profile 0.3, Origin A) for real coastal NSW birding planning and citizen-science logging — **zero fake prices, zero fake bookings**. Illustrated with 19th-century John & Elizabeth Gould lithographs (*The Birds of Australia*, 1840–1848, Public Domain) and paired across origins with **TideMark** (`https://tidemark-sky.vercel.app/`).

## Dual-Origin Architecture
```text
Origin A · Glasswing (https://glasswing-web.vercel.app)
  ├── 7 Curated NSW Bird Plates  (Elizabeth & John Gould, Public Domain)
  ├── Live Dawn Window Verdict   (NOAA solar golden hour + live Open-Meteo wind vs species limits)
  ├── 2-Agent Network            (field_naturalist + outing_planner)
  ├── Verified Sighting Journal  (Web Crypto SHA-256 seal behind confirmation + expectedVersion)
  └── 1-Click eBird CSV Export   (official 19-column Cornell Lab eBird Record Format)
            │
            │  Browser Consent Card (<140 chars: stationId, coords, date)
            ▼
Origin B · TideMark (https://tidemark-sky.vercel.app/tidemark)
  ├── In-browser NOAA Solar Arc  (sunrise, sunset, civil twilight, golden hour)
  ├── Harmonic Tide Model        (M2/S2/K1 tidal extrema & dawn mudflat exposure)
  └── Live Open-Meteo Forecast   (real-time cloud cover %, wind km/h, temperature)
```

## Attribution & License
- Lithograph plates: Elizabeth Gould (1804–1841) & H. C. Richter for John Gould, *The Birds of Australia* (1840–1848), Public Domain via Wikimedia Commons.
- Code: MIT (browser runtime in `runtime/` is Apache-2.0 from Cognizant AI Labs `agentic-web`).
