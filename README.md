# Glasswing — Coastal NSW Birding Field Journal

**Glasswing** is a 100% static, browser-native **Open Agentic Website** (MVP Profile 0.3, Origin A) designed as a **product-native field planner** (not a generic page-bottom chatbot) — **zero fake prices, zero fake bookings**. Illustrated with 19th-century John & Elizabeth Gould lithographs (*The Birds of Australia*, 1840–1848, Public Domain) and paired across origins with **TideMark** (`https://tidemark-sky.vercel.app/`).

## Dual-Origin Architecture & Trust Safeguards
```text
Origin A · Glasswing (https://glasswing-web.vercel.app)
  ├── Product-Native Dawn Planner  (local zero-PII Sydney suburb Haversine distance ranking)
  ├── Live Field Brief Card        (rendered directly on main page by zero-key OR AI action)
  ├── Deterministic Code Guard     (verifies LLM GO/CAUTION verdicts against species wind limits)
  ├── SHA-256 Peer Pinning         (verifies TideMark's published tidemark.network.json hash)
  ├── Right Slide-Over AI Drawer   (2-agent Neuro SAN network + Consent Card trace)
  └── Citizen-Science Journal      (Web Crypto SHA-256 seal + 19-col official eBird CSV export)
            │
            │  Browser Consent Card (<140 chars: stationId & date ONLY — never user suburb!)
            ▼
Origin B · TideMark (https://tidemark-sky.vercel.app/tidemark)
  ├── In-browser NOAA Solar Arc    (sunrise, sunset, civil twilight, golden hour)
  ├── Harmonic Tide Model          (M2/S2/K1 tidal extrema & dawn mudflat exposure)
  └── Live Open-Meteo Forecast     (real-time cloud cover %, wind km/h, temperature)
```

## Attribution & License
- Lithograph plates: Elizabeth Gould (1804–1841) & H. C. Richter for John Gould, *The Birds of Australia* (1840–1848), Public Domain via Wikimedia Commons.
- Code: MIT (browser runtime in `runtime/` is Apache-2.0 from Cognizant AI Labs `agentic-web`).
