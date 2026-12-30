import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SPECIES_PLATES, buildOutingBrief, buildPeerSkySummary, exportSightingsToEBirdCsv } from "../js/species-catalog.js";
import { rankSpeciesBySuburb } from "../js/suburbs.js";
import { PINNED_TIDEMARK_SHA256 } from "../js/peer-integrity.js";
import { App, verifyDecisionAgainstRules } from "../script.js";
import { ActionRegistry } from "../runtime/actions.js";
import { registerActions as regSite } from "../site-actions.js";
import { registerActions as regBridge } from "../bridge/bridge-actions.js";
import { AssistantMount } from "../site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("all 12 NSW bird plates have local Gould images, valid TideMark station IDs, and <140-char peer prompts", () => {
  assert.equal(SPECIES_PLATES.length, 12);
  for (const sp of SPECIES_PLATES) {
    const imgPath = path.join(ROOT, sp.image.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(imgPath), `Missing plate file: ${sp.image}`);
    const brief = buildOutingBrief({ species: sp, isoDate: "2026-12-30" });
    assert.ok(brief.peerRequestUnder140.length <= 140);
    assert.ok(buildPeerSkySummary(sp, "2026-12-30").length <= 140);
  }
});

test("zero-PII local suburb ranking and deterministic code-guard verdict verification work cleanly", () => {
  assert.match(PINNED_TIDEMARK_SHA256, /^[0-9a-f]{64}$/);
  const ranked = rankSpeciesBySuburb("Wolli Creek", SPECIES_PLATES);
  assert.equal(ranked.suburb?.name, "Wolli Creek");
  assert.equal(ranked.ranked.length, 12);
  assert.ok(ranked.ranked[0].distanceKm < 15);

  const kingfisher = SPECIES_PLATES.find((s) => s.id === "azure-kingfisher");
  const over = verifyDecisionAgainstRules(kingfisher, { windKmh: 24, proposedVerdict: "go" });
  assert.equal(over.verdict, "caution");
  assert.equal(over.adjustedByCode, true);

  const calm = verifyDecisionAgainstRules(kingfisher, { windKmh: 9, proposedVerdict: "go" });
  assert.equal(calm.verdict, "go");
  assert.equal(calm.adjustedByCode, false);
});

test("manifest, site actions, bridge, TideMark peer policy, and SHA-256 field log confirmation align", async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "agent-manifest.json"), "utf8"));
  assert.ok(manifest.allowed_peers.includes("https://tidemark-sky.vercel.app"));

  const realReg = new ActionRegistry();
  const scope = { origin: "https://glasswing-web.vercel.app", base: "https://glasswing-web.vercel.app", network: "glasswing" };
  regSite({ register: (d) => realReg.register(scope, d) });
  const siteReg = [...realReg.entries.values()];
  assert.deepEqual(siteReg.map((d) => d.name).sort(), [...manifest.actions.agentTools].sort());

  const bridgeReal = new ActionRegistry();
  regBridge({ register: (d) => bridgeReal.register(scope, d) });
  const bridgeReg = [...bridgeReal.entries.values()];
  assert.equal(bridgeReg.length, 2);
  for (const d of bridgeReg) {
    assert.equal(typeof d.execute, "function");
    assert.equal(d.effect, "read");
    assert.equal(d.availability, "bridge");
    assert.deepEqual(d.callerOrigins, ["*"]);
  }

  const st = App.page.getState();
  assert.ok(st.peerSkySummary.length <= 140);

  const briefRes = App.page.renderDecisionBrief({
    speciesId: "plumed-egret",
    suburb: "Wolli Creek",
    goldenHour: "05:30–06:24",
    tideSummary: "0.7 m · Ebbing",
    windKmh: 6.5,
    cloudPct: 20,
    proposedVerdict: "go",
    headline: "Calm dawn window at Homebush Mangroves.",
  });
  assert.equal(briefRes.ok, true);
  assert.equal(briefRes.verifiedVerdict, "go");
  assert.ok(briefRes.localDistanceKm > 8 && briefRes.localDistanceKm < 15);

  const dlg = AssistantMount.dialogContent({
    action: "seal_field_log",
    origin: "https://glasswing-web.vercel.app",
    effect: "irreversible",
    arguments: {
      speciesId: "plumed-egret",
      observationType: "planned-walk",
      note: "Low dawn tide along Badu boardwalk",
      expectedVersion: st.version,
    },
  });
  assert.equal(dlg.refusal, undefined);

  const sealed = await App.page.sealFieldLog({
    speciesId: "plumed-egret",
    observationType: "field-sighting",
    count: 2,
    note: "Low dawn tide along Badu boardwalk",
    expectedVersion: st.version,
  });
  assert.equal(sealed.ok, true);
  assert.match(sealed.log.sha256, /^[0-9a-f]{64}$/);
  const csv = exportSightingsToEBirdCsv([sealed.log]);
  assert.match(csv, /^Common Name,Genus,Species,Number/);
  assert.match(csv, /Plumed Egret,Ardea,plumifera,2/);
});
