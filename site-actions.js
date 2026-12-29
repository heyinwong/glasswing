// Site actions for Glasswing (Origin A).
import { App } from "./script.js";
import { evaluateDocSignals, generateExports } from "./js/glasswing-engine.js";

function auditRawSnippet({ projectName = "Submitted Docs", docSnippet = "" } = {}) {
  const txt = String(docSnippet || "");
  if (txt.trim().length < 15) return { ok: false, reason: "Provide at least 15 characters of documentation HTML or Markdown." };
  const profile = {
    projectName,
    domain: "docs.example.org",
    url: "https://docs.example.org/",
    h1: projectName,
    versionAnchor: (txt.match(/\bv?\d+\.\d+(?:\.\d+)?\b/i) || [null])[0],
    hasInstallCmd: /(pip install|uv add|npm install|pnpm add|bun add)/i.test(txt),
    hasRunnableImports: /(?:from\s+\w+\s+import|import\s+\{?[\w,\s]+\}?\s+from|@import\s+["'])/i.test(txt),
    hasTablesOrTypes: /<table\b|\|\s*---|\b(?:ConfigDict|str|int|float|interface\s+\w+)\b/i.test(txt),
    hasLlmsTxt: /llms\.txt/i.test(txt),
    blocksAiBots: false,
    hasAgentManifest: /agent-manifest\.json/i.test(txt),
  };
  return { ok: true, projectName, signals: evaluateDocSignals(profile) };
}

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_doc_state",
      description: "Read the active Glasswing state: version, active URL, doc signals, extracted expectedSpec, multi-model accuracy matrix, sanitized <140-char peerVerifySummary for CodeJudge, partner link, and sealed receipts.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });

    actions.register({
      name: "load_doc_snapshot",
      description: "Call it only when the visitor asks to switch to another built-in documentation snapshot (pydantic, fastapi, tailwind).",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["snapshotId"],
        properties: {
          snapshotId: { type: "string", enum: App.page.snapshotIds() },
        },
      },
      execute: (args) => App.page.loadSnapshot(args.snapshotId),
    });

    actions.register({
      name: "apply_doc_fix",
      description: "Call it only when the visitor asks to apply the optimized documentation fix preview (After Fix mode with pinned version, runnable example, migration guard, and llms.txt + agent-manifest.json).",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.applyPreviewFix(),
    });

    actions.register({
      name: "seal_doc_receipt",
      description: "Irreversibly seal an append-only Web Crypto SHA-256 Glasswing audit receipt. Call website_get_doc_state in the same turn for expectedVersion. The browser asks the visitor to confirm first.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["projectName", "releaseTag", "expectedVersion"],
        properties: {
          projectName: { type: "string", minLength: 1, maxLength: 80 },
          releaseTag: { type: "string", enum: App.page.releaseTags() },
          expectedVersion: { type: "integer", minimum: 1 },
        },
      },
      execute: (args) => App.page.sealDocReceipt(args),
    });

    actions.register({
      name: "generate_doc_exports",
      description: "Generate the 3 ready-to-paste Open Agentic Web exports for the active documentation page: llms.txt, PR diff, and starter agent-manifest.json.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, projectName: App.page.docProfile.projectName, ...generateExports(App.page.docProfile) }),
    });

    actions.register({
      name: "audit_doc_snippet",
      description: "Deterministically check a provided documentation HTML/Markdown excerpt for version anchors, runnable installs/imports, migration tables, and llms.txt / agent-manifest signals.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["docSnippet"],
        properties: {
          projectName: { type: "string", maxLength: 80 },
          docSnippet: { type: "string", minLength: 15, maxLength: 24000 },
        },
      },
      execute: (args) => auditRawSnippet(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
export { auditRawSnippet };
