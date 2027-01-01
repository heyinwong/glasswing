// Site actions for Glasswing (Origin A — Coastal NSW Field Journal).
import { App } from "./script.js";
import { SPECIES_PLATES, buildOutingBrief, findSpecies } from "./js/species-catalog.js";
import { rankSpeciesBySuburb } from "./js/suburbs.js";
import { fetchRecentNswSightings } from "./js/inaturalist.js";

export function registerActions(registry) {
  registry.register({
    name: "get_journal_state",
    description:
      "Read the active Glasswing bird plate, visitor's local starting suburb, date, version, TideMark SHA-256 peer pin status, peer link, <140-char TideMark query, and sealed field logs.",
    effect: "read",
    availability: "local-only",
    inputSchema: { type: "object", properties: {} },
    execute: async () => App.page.getState(),
  });

  registry.register({
    name: "select_species_plate",
    description: "Focus or open a specific bird plate on the Glasswing monograph page.",
    effect: "write",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string", enum: SPECIES_PLATES.map((s) => s.id) },
      },
      required: ["speciesId"],
    },
    execute: async (args) => App.page.selectSpecies(args?.speciesId, false),
  });

  registry.register({
    name: "list_species_catalog",
    description: "List Glasswing's 12 NSW coastal, wetland, and woodland bird plates, optionally filtered by habitat (coast, wetland, woodland).",
    effect: "read",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        habitat: { type: "string", enum: ["all", "coast", "wetland", "woodland"] },
      },
    },
    execute: async (args = {}) => {
      const h = String(args.habitat || "all").toLowerCase();
      const items = h === "all" ? SPECIES_PLATES : SPECIES_PLATES.filter((s) => s.habitat === h);
      return {
        count: items.length,
        species: items.map((s) => ({
          id: s.id,
          plateNo: s.plateNo,
          commonName: s.commonName,
          scientificName: s.scientificName,
          habitat: s.habitat,
          siteName: s.siteName,
          stationId: s.stationId,
          preferredLight: s.preferredLight,
          preferredTide: s.preferredTide,
          maxWindKmh: s.maxWindKmh,
        })),
      };
    },
  });

  registry.register({
    name: "rank_nearby_sites",
    description:
      "Compute exact local Haversine distance (km) and dawn drive time from a Sydney/NSW suburb to Glasswing birding sites without ever sending the visitor's suburb to external origins.",
    effect: "read",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        suburb: { type: "string", description: "Sydney or NSW starting suburb (e.g. Wolli Creek, Sydney CBD, Parramatta, Manly)." },
        speciesId: { type: "string", description: "Optional speciesId to focus on." },
      },
      required: ["suburb"],
    },
    execute: async (args = {}) => {
      const list = args.speciesId ? [findSpecies(args.speciesId)] : SPECIES_PLATES;
      const result = rankSpeciesBySuburb(args.suburb, list);
      return {
        privacyBoundary: "Computed 100% locally in Glasswing; never transmitted to TideMark.",
        matchedSuburb: result.suburb ? result.suburb.name : null,
        sites: result.ranked,
      };
    },
  });

  registry.register({
    name: "build_outing_brief",
    description:
      "Build a structured ethical field-walk brief for a species and ISO date, including stationId, lens guide, wind/tide thresholds, ethics note, and a <140-char TideMark query.",
    effect: "read",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string" },
        isoDate: { type: "string", description: "Target YYYY-MM-DD date." },
      },
      required: ["speciesId"],
    },
    execute: async (args = {}) => {
      const species = findSpecies(args.speciesId);
      const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(String(args.isoDate || "")) ? args.isoDate : App.page.targetDate;
      return buildOutingBrief({ species, isoDate });
    },
  });

  registry.register({
    name: "get_recent_sightings",
    description:
      "Fetch live citizen-science NSW observation counts and the most recent sighting date/location for a species from the public iNaturalist API (30-day window, auto-expanding to 90 days for rare species).",
    effect: "read",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string", enum: SPECIES_PLATES.map((s) => s.id) },
      },
      required: ["speciesId"],
    },
    execute: async (args = {}) => {
      const species = findSpecies(args.speciesId);
      return fetchRecentNswSightings(species);
    },
  });

  registry.register({
    name: "render_field_brief",
    description:
      "Render a structured Dawn Decision Card directly onto the main Glasswing page canvas after checking live conditions. Deterministic site code verifies windKmh against the species limit before displaying the Go/Caution verdict.",
    effect: "write",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string", enum: SPECIES_PLATES.map((s) => s.id) },
        isoDate: { type: "string", description: "Target YYYY-MM-DD date." },
        suburb: { type: "string", description: "Optional local starting suburb (never sent to TideMark)." },
        goldenHour: { type: "string", description: "Dawn golden-hour window from TideMark, e.g. '05:29–06:23'." },
        tideSummary: { type: "string", description: "Short dawn tide note from TideMark, e.g. '0.88 m · Ebbing'." },
        windKmh: { type: "number", description: "Dawn wind speed in km/h from TideMark." },
        cloudPct: { type: "number", description: "Dawn cloud cover % from TideMark." },
        rainPct: { type: "number", description: "Optional rain probability %." },
        proposedVerdict: { type: "string", enum: ["go", "adjust", "caution"] },
        headline: { type: "string", description: "Crisp 1-sentence recommendation (max 140 chars)." },
        tip: { type: "string", description: "Specific arrival time, boardwalk/perch tip, or tide timing advice (max 200 chars)." },
      },
      required: ["speciesId", "goldenHour", "tideSummary", "windKmh", "proposedVerdict", "headline"],
    },
    execute: async (args = {}) => App.page.renderDecisionBrief(args, "agent-tidemark"),
  });

  registry.register({
    name: "seal_field_log",
    description:
      "Irreversibly seal a Web Crypto SHA-256 birding outing or sighting log entry. Call website_get_journal_state in the same turn for expectedVersion. The browser asks the visitor to confirm first.",
    effect: "irreversible",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string", enum: SPECIES_PLATES.map((s) => s.id) },
        observationType: { type: "string", enum: ["field-sighting", "planned-walk"] },
        count: { type: "integer", minimum: 1, maximum: 200, description: "Number of individual birds observed (defaults to 1)." },
        note: { type: "string", description: "Short field observation note (1-160 chars)." },
        expectedVersion: { type: "integer", description: "Current version from website_get_journal_state." },
      },
      required: ["speciesId", "observationType", "note", "expectedVersion"],
    },
    execute: async (args) => App.page.sealFieldLog(args),
  });
}
