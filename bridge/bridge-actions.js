// Read-only cross-origin bridge actions shared by Glasswing (callerOrigins: ["*"]).
import { SPECIES_PLATES, buildOutingBrief, findSpecies } from "../js/species-catalog.js";

export function registerActions(registry) {
  registry.register({
    name: "list_species_catalog",
    description: "List coastal NSW bird species documented in Glasswing, optionally filtered by habitat.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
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
          preferredTide: s.preferredTide,
          maxWindKmh: s.maxWindKmh,
        })),
      };
    },
  });

  registry.register({
    name: "build_outing_brief",
    description: "Return field-craft, lens, tide, wind, and ethical observation guidelines for a NSW bird species.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {
        speciesId: { type: "string" },
        isoDate: { type: "string" },
      },
      required: ["speciesId"],
    },
    execute: async (args = {}) => {
      const species = findSpecies(args.speciesId);
      const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(String(args.isoDate || "")) ? args.isoDate : new Date().toISOString().slice(0, 10);
      return buildOutingBrief({ species, isoDate });
    },
  });
}
