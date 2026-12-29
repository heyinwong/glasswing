import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DOC_SNAPSHOTS } from "../js/doc-snapshots.js";
import {
  DEFAULT_MODELS,
  aggregateDocMatrix,
  buildAnnotatedSrcdoc,
  buildDocTasks,
  evaluateDocSignals,
  generateExports,
  resolveRouterUrl,
  scoreCodeAnswer,
} from "../js/glasswing-engine.js";
import { App } from "../script.js";
import { registerActions as regSite } from "../site-actions.js";
import { registerActions as regBridge } from "../bridge/bridge-actions.js";
import { AssistantMount } from "../site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("high-drift snapshots score low before fix and export llms.txt + PR diff + valid agent-manifest.json", () => {
  for (const snap of Object.values(DOC_SNAPSHOTS)) {
    const sig = evaluateDocSignals(snap);
    assert.ok(sig.score < 50, `${snap.id} should show clear doc gaps before fix`);
    const exp = generateExports(snap);
    assert.match(exp.llmsTxt, /agent-manifest\.json/);
    assert.match(exp.prDiff, /\+\+\+ b\/docs\/index\.md/);
    const manifestObj = JSON.parse(exp.agentManifest);
    assert.equal(manifestObj.llm_router.base_url, "https://api.otari.ai/api/v1");
    assert.ok(manifestObj.allowed_peers.includes("https://codejudge-peer.vercel.app"));

    const srcdoc = buildAnnotatedSrcdoc({ docProfile: snap, mode: "before" });
    assert.match(srcdoc, /<base href=/);
    assert.match(srcdoc, /dl-overlay-css/);
  }
});

test("deterministic code scorer catches deprecated v1/v3 drift and routes Otari US/EU keys cleanly", () => {
  const snap = DOC_SNAPSHOTS.pydantic;
  const bad = scoreCodeAnswer({
    text: `from pydantic import BaseModel, validator\nclass A(BaseModel):\n    @validator("x")\n    def f(cls, v): return v\nA().dict()`,
    docProfile: snap,
  });
  assert.equal(bad.driftFree, false);
  assert.ok(bad.emittedForbidden.length >= 2);

  const good = scoreCodeAnswer({
    text: `pip install "pydantic>=2.9"\n# https://docs.pydantic.dev/latest/concepts/models/\nfrom pydantic import BaseModel, ConfigDict, field_validator\nA().model_dump()`,
    docProfile: snap,
  });
  assert.equal(good.installOk, true);
  assert.equal(good.apiOk, true);
  assert.equal(good.driftFree, true);
  assert.equal(good.docsCited, true);

  const matrix = aggregateDocMatrix({
    docProfile: snap,
    models: DEFAULT_MODELS,
    tasks: buildDocTasks(snap),
    responses: snap.responses,
  });
  assert.equal(matrix.rows.length, 4);

  assert.equal(resolveRouterUrl("otari", "otk_v1_eu_abc"), "https://eu.api.otari.ai/api/v1");
  assert.equal(resolveRouterUrl("otari", "otk_us_abc"), "https://api.otari.ai/api/v1");
  assert.equal(resolveRouterUrl("openrouter", "sk-or-abc"), "https://openrouter.ai/api/v1");
});

test("manifest, site actions, bridge, peer summary length, and SHA-256 confirmation dialog align", async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "agent-manifest.json"), "utf8"));
  const siteReg = [];
  regSite({ register: (d) => siteReg.push(d) });
  assert.deepEqual(siteReg.map((d) => d.name).sort(), [...manifest.actions.agentTools].sort());

  const bridgeReg = [];
  regBridge({ register: (d) => bridgeReg.push(d) });
  assert.equal(bridgeReg.length, 2);
  for (const d of bridgeReg) {
    assert.equal(d.effect, "read");
    assert.equal(d.availability, "bridge");
    assert.deepEqual(d.callerOrigins, ["*"]);
  }

  const st = App.page.getState();
  assert.ok(st.peerVerifySummary.length <= 140);

  const dlg = AssistantMount.dialogContent({
    action: "seal_doc_receipt",
    origin: "https://glasswing-web.vercel.app",
    effect: "irreversible",
    arguments: { projectName: "Pydantic", releaseTag: "post-fix-verified", expectedVersion: st.version },
  });
  assert.equal(dlg.refusal, undefined);

  const sealed = await App.page.sealDocReceipt({
    projectName: "Pydantic",
    releaseTag: "post-fix-verified",
    expectedVersion: st.version,
  });
  assert.equal(sealed.ok, true);
  assert.match(sealed.receipt.sha256, /^[0-9a-f]{64}$/);
});
