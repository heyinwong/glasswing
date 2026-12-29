// Read-only cross-origin bridge actions shared by Glasswing (callerOrigins: ["*"]).
import { evaluateDocSignals, generateExports } from "../js/glasswing-engine.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "audit_doc_snippet",
      description: "Deterministically score a public documentation HTML/Markdown excerpt for AI coding-agent readability (version anchor, runnable install/imports, API table, llms.txt/manifest). Pure read-only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["docSnippet"],
        properties: {
          projectName: { type: "string", maxLength: 80 },
          docSnippet: { type: "string", minLength: 15, maxLength: 24000 },
        },
      },
      execute: (args) => {
        const txt = String(args.docSnippet || "");
        if (txt.trim().length < 15) return { ok: false, reason: "Provide >= 15 characters." };
        const profile = {
          projectName: args.projectName || "Submitted Docs",
          domain: "docs.example.org",
          url: "https://docs.example.org/",
          h1: args.projectName || "Docs",
          versionAnchor: (txt.match(/\bv?\d+\.\d+(?:\.\d+)?\b/i) || [null])[0],
          hasInstallCmd: /(pip install|uv add|npm install|pnpm add|bun add)/i.test(txt),
          hasRunnableImports: /(?:from\s+\w+\s+import|import\s+\{?[\w,\s]+\}?\s+from|@import\s+["'])/i.test(txt),
          hasTablesOrTypes: /<table\b|\|\s*---|\b(?:ConfigDict|str|int|float|interface\s+\w+)\b/i.test(txt),
          hasLlmsTxt: /llms\.txt/i.test(txt),
          blocksAiBots: false,
          hasAgentManifest: /agent-manifest\.json/i.test(txt),
        };
        return { ok: true, signals: evaluateDocSignals(profile) };
      },
    });

    actions.register({
      name: "generate_doc_exports",
      description: "Generate starter llms.txt, PR diff, and Open Agentic Web agent-manifest.json for a public docs site. Pure read-only.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          projectName: { type: "string", maxLength: 80 },
          domain: { type: "string", maxLength: 120 },
          url: { type: "string", maxLength: 240 },
        },
      },
      execute: (args = {}) => ({
        ok: true,
        ...generateExports({
          projectName: args.projectName || "OpenSourceDocs",
          domain: args.domain || "docs.example.org",
          url: args.url || "https://docs.example.org/",
          h1: args.projectName || "Documentation",
        }),
      }),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
