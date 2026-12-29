// Site actions for Glasswing (Origin A — Coastal NSW Field Monograph).
import { App } from "./script.js";
import { SPECIES_PLATES, buildOutingBrief, findSpecies } from "./js/species-catalog.js";

export function registerActions(registry) {
  registry.register({
    name: "get_journal_state",
    description:
      "Read the active Glasswing bird plate, target date, version, peer TideMark link, pre-formatted <140-char TideMark sky request, and sealed field logs.",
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
    description: "List Glasswing's 7 NSW coastal and woodland bird plates, optionally filtered by habitat (coast, wetland, woodland).",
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
          walkPriceAud: s.walkPriceAud,
          walkDuration: s.walkDuration,
          spotsLeft: s.spotsLeft,
          preferredLight: s.preferredLight,
          preferredTide: s.preferredTide,
          maxWindKmh: s.maxWindKmh,
        })),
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
    name: "seal_field_log",
    description:
      "Irreversibly seal a Web Crypto SHA-256 birding outing or sighting log entry. Call website_get_journal_state in the same turn for expectedVersion. The browser asks the visitor to confirm first.",
    effect: "irreversible",
    availability: "local-only",
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string", enum: SPECIES_PLATES.map((s) => s.id) },
        observationType: { type: "string", enum: ["planned-walk", "field-sighting"] },
        guests: { type: "integer", minimum: 1, maximum: 6, description: "Number of guests for a planned dawn walk (defaults to 1)." },
        note: { type: "string", description: "Short guest name or field note (1-160 chars)." },
        expectedVersion: { type: "integer", description: "Current version from website_get_journal_state." },
      },
      required: ["speciesId", "observationType", "note", "expectedVersion"],
    },
    execute: async (args) => App.page.sealFieldLog(args),
  });
}
