---
project: "Glasswing"
aesthetic: "Gallery-white Australian coastal natural history archive"
mode: "light-first"
tokens:
  colors:
    bg: "#FFFFFF"
    surface: "#F5F6F5"
    ink: "#111C19"
    ink_muted: "#576560"
    border: "#DFE4E1"
    accent: "#165B7A"
    accent_hover: "#0F4660"
    ok: "#1F6A4A"
    warn: "#A63D24"
  fonts:
    sans: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    serif_latin: "'Newsreader', Georgia, serif"
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
  radius:
    sm: "4px"
    md: "8px"
    pill: "999px"
  spacing_base: "4px"
---

# Design Intent

## Domain & Audience
- **Who uses this**: Sydney & NSW coastal birders, wildlife photographers, and citizen scientists submitting checklists to eBird.
- **Primary job**: Decide in 5 seconds whether tomorrow's dawn wind, light, and tide are worth the trip from your suburb, and export verified field sightings to eBird CSV.
- **Visual signature**: Unboxed 1848 Elizabeth & John Gould lithograph plates resting directly on crisp gallery-white walls (`#FFFFFF`) inside quiet neutral mounts (`#F5F6F5`), letting the authentic hand-colored Victorian paper patina carry all visual warmth while the interface stays razor-sharp, cool, and restrained.

## Typography & Hierarchy
- Display and UI copy use `Plus Jakarta Sans` with tight display tracking (`-0.03em`) and real scale contrast (`48px / 30px / 20px / 15px / 13px`).
- `Newsreader` italic is restricted exclusively to scientific Latin binomials (*Ardea plumifera*) and archival Gould inscriptions — never used for hero headlines or body copy.
- `JetBrains Mono` with `font-variant-numeric: tabular-nums` is restricted exclusively to coordinates, golden-hour times, wind metrics, and SHA-256 fingerprints.
- Zero uppercase monospace eyebrow kickers above section titles; zero decorative `→`/`↓` suffixes on action buttons (`↗` reserved strictly for external links to `tidemark-sky.vercel.app`).

## Layout & Component Rules
- Prefer open gallery whitespace, typography scale, and crisp `1px` structural hairlines over nested bordered cards.
- Asymmetric exhibition wall: featured wide plate sits alongside the Dawn Planner; species plates hang flush without outer card borders or drop shadows.
- The Dawn Field Brief renders as a full-width editorial ledger band separated by top/bottom `1px` rules, with unboxed tabular metric columns.
- Full-height slide-over drawer uses `height: 100dvh` / `min-height: 100dvh` (never `100vh`).
- Animate only `transform` and `opacity`; disable transitions under `prefers-reduced-motion: reduce`.
- Every control ships with `hover`, `focus-visible`, `disabled`, loading, and empty states; desktop nav/buttons use `white-space: nowrap`.

## Copy & Data Guardrails
- Concrete action verbs only (`Plan dawn`, `Log sighting`, `Export eBird CSV`, `Check live tide with AI`, `Verify peer hash`).
- Zero fake prices, fake bookings, fake testimonials, or invented counts; all weather/tide/distance/SHA-256 outputs are live or deterministically computed.

## Intentional Choices & Exemptions
- None required: zero SD1–SD10 slop patterns are used.
