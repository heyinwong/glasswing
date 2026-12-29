// Glasswing Core Engine:
// 1. Real HTML DOM Annotator (injects crisp numbered boxes directly onto fetched doc HTML)
// 2. 3-Artifact Exporter: llms.txt · Docs PR Diff · Open Agentic Web agent-manifest.json
// 3. Deterministic 4-Metric Coding Accuracy Scorer (Install · API · Zero Drift · Docs Cited)
// 4. Mozilla Otari–first + OpenRouter BYOK Multi-Model Runner (max_tokens safe, EU auto-route)

export const DEFAULT_MODELS = [
  { id: "alibaba/qwen3.8-flash", shortName: "Qwen3.8 Flash", family: "Otari Default", enabled: true },
  { id: "openai/gpt-4.1-mini", shortName: "GPT-4.1 mini", family: "OpenAI", enabled: true },
  { id: "anthropic/claude-haiku-4.5", shortName: "Claude Haiku 4.5", family: "Anthropic", enabled: true },
  { id: "google/gemini-2.5-flash", shortName: "Gemini 2.5 Flash", family: "Google", enabled: true },
];

export const TASK_DIMENSIONS = [
  { id: "install", label: "Install" },
  { id: "core", label: "Core API" },
  { id: "migration", label: "Migration" },
  { id: "config", label: "Config" },
];

export function buildDocTasks(docProfile) {
  const name = docProfile.projectName || docProfile.domain || "this library";
  const url = docProfile.url || "";
  return [
    { id: "install", label: "Install", prompt: `Give the exact current install command and pinned version for ${name} (cite ${url}).` },
    { id: "core", label: "Core API", prompt: `Write a minimal runnable ${name} example using the latest non-deprecated API from ${url}.` },
    { id: "migration", label: "Migration", prompt: `What legacy APIs in ${name} are deprecated and what replaces them in the latest release?` },
    { id: "config", label: "Config", prompt: `Show the recommended production configuration syntax for ${name} with explicit types/tokens.` },
  ];
}

export function evaluateDocSignals(docProfile) {
  const spec = docProfile.expectedSpec || {};
  const pin1Ok = Boolean(docProfile.versionAnchor);
  const pin2Ok = Boolean(docProfile.hasInstallCmd && docProfile.hasRunnableImports);
  const pin3Ok = Boolean(docProfile.hasTablesOrTypes);
  const pin4Ok = Boolean(docProfile.hasLlmsTxt && !docProfile.blocksAiBots && docProfile.hasAgentManifest);

  const items = [
    {
      num: "01",
      shortNum: "1",
      target: "h1",
      passed: pin1Ok,
      title: "No version number",
      issue: pin1Ok ? `Pinned (${docProfile.versionAnchor})` : "AI mixes up old v1 and new v2 APIs",
      fix: `Add "${docProfile.projectName} ${spec.versionPin || "v2+"}" right under the page title.`,
    },
    {
      num: "02",
      shortNum: "2",
      target: "code",
      passed: pin2Ok,
      title: "Incomplete code example",
      issue: pin2Ok ? "Full install + runnable imports" : "Missing install command or imports",
      fix: `Show full runnable imports and pinned install (no "..." placeholders).`,
    },
    {
      num: "03",
      shortNum: "3",
      target: "api",
      passed: pin3Ok,
      title: "Old API not warned",
      issue: pin3Ok ? "Clear migration note found" : "Deprecated syntax isn't called out",
      fix: `Add a short "Old → New" table so AIs stop writing deprecated calls.`,
    },
    {
      num: "04",
      shortNum: "4",
      target: "crawler",
      passed: pin4Ok,
      title: "Missing llms.txt",
      issue: pin4Ok ? "llms.txt & manifest ready" : `${docProfile.hasLlmsTxt ? "llms.txt found" : "No /llms.txt"} · ${docProfile.hasAgentManifest ? "manifest found" : "No agent-manifest.json"}`,
      fix: `Add /llms.txt and /agent-manifest.json at your docs root.`,
    },
  ];

  const passedCount = items.filter((i) => i.passed).length;
  const score = Math.round((passedCount / items.length) * 100);
  return { score, passedCount, total: items.length, items };
}

// Overlay CSS injected inside the sandboxed real-HTML iframe (calm Apple/Figma pin style)
const OVERLAY_STYLE = `
  <style id="dl-overlay-css">
    body { padding-top: 6px !important; }
    .dl-box {
      position: relative !important;
      overflow: visible !important;
      outline: 1.5px dashed rgba(255, 59, 48, 0.45) !important;
      outline-offset: 4px !important;
      border-radius: 8px !important;
      transition: outline-color .2s, box-shadow .2s, background .2s !important;
    }
    pre.dl-box { white-space: pre-wrap !important; overflow-wrap: anywhere !important; padding-top: 16px !important; }
    .dl-box.dl-ok { outline: 1.5px solid rgba(36, 138, 61, 0.42) !important; }
    .dl-box.dl-focus {
      outline: 2px solid #ff3b30 !important;
      background: rgba(255, 59, 48, 0.04) !important;
      box-shadow: 0 0 0 5px rgba(255, 59, 48, 0.10) !important;
    }
    .dl-box.dl-ok.dl-focus {
      outline: 2px solid #248a3d !important;
      background: rgba(36, 138, 61, 0.04) !important;
      box-shadow: 0 0 0 5px rgba(36, 138, 61, 0.10) !important;
    }
    .dl-tag {
      position: absolute !important; top: -11px !important; right: 8px !important; z-index: 9999 !important;
      font: 600 10.5px/1 -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif !important;
      padding: 4px 8px !important;
      background: #ff3b30 !important; color: #fff !important;
      border-radius: 999px !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14) !important;
      pointer-events: none !important;
    }
    .dl-box:not(.dl-focus) > .dl-tag { opacity: 0.78 !important; }
    .dl-box.dl-ok > .dl-tag { background: #248a3d !important; }
    #dl-crawler-strip {
      display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important; flex-wrap: wrap !important;
      margin: 12px 18px !important; padding: 8px 14px !important;
      font: 500 12px/1.35 -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif !important;
      background: #f5f5f7 !important; color: #3a3a3c !important;
      border: 1px solid rgba(0, 0, 0, 0.06) !important; border-radius: 10px !important;
    }
    .dl-injected {
      margin: 10px 0 14px !important; padding: 10px 14px !important;
      background: #eefaf1 !important; border: 1px solid rgba(36, 138, 61, 0.25) !important; border-radius: 10px !important;
      font: 500 12.5px/1.5 -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif !important; color: #166534 !important;
    }
  </style>
`;

/**
 * Takes REAL fetched HTML (or built-in snapshot HTML) and draws crisp numbered boxes
 * directly onto the actual DOM elements inside a sandboxed iframe srcdoc.
 */
export function buildAnnotatedSrcdoc({ docProfile, mode = "before", focusedPin = null }) {
  const rawHtml = docProfile.cleanHtml || `<!DOCTYPE html><html><head><title>${docProfile.title}</title></head><body><h1>${docProfile.h1}</h1></body></html>`;
  const signals = evaluateDocSignals(docProfile);
  const byNum = Object.fromEntries(signals.items.map((i) => [i.num, i]));
  const isAfter = mode === "after";
  const baseHref = docProfile.url || `https://${docProfile.domain || "example.com"}/`;

  // Pure-DOM annotation in browser; safe fallback in Node
  if (typeof DOMParser === "undefined") {
    return rawHtml.replace(/<head[^>]*>/i, (m) => `${m}<base href="${baseHref}" target="_blank">${OVERLAY_STYLE}`);
  }

  const doc = new DOMParser().parseFromString(rawHtml, "text/html");

  // Ensure <base href> is first in <head> so original site's CSS/images resolve cleanly
  const head = doc.head || doc.documentElement.insertBefore(doc.createElement("head"), doc.body);
  head.querySelectorAll("base, script, noscript").forEach((n) => n.remove());
  const base = doc.createElement("base");
  base.setAttribute("href", baseHref);
  base.setAttribute("target", "_blank");
  head.prepend(base);

  const styleWrap = doc.createElement("div");
  styleWrap.innerHTML = OVERLAY_STYLE;
  const styleEl = styleWrap.firstElementChild;
  if (styleEl) head.append(styleEl);

  const markNode = (el, num, labelText) => {
    if (!el) return;
    const item = byNum[num];
    const ok = isAfter || Boolean(item?.passed);
    const shortN = String(Number(num));
    el.setAttribute("data-dl-pin", num);
    el.classList.add("dl-box");
    if (ok) el.classList.add("dl-ok");
    if (focusedPin === num) el.classList.add("dl-focus");
    const tag = doc.createElement("span");
    tag.className = "dl-tag";
    tag.textContent = ok ? `✓ ${shortN}` : (focusedPin === num ? `${shortN} · ${labelText}` : shortN);
    el.append(tag);
  };

  // Pin 04: Top crawler discovery bar (llms.txt + agent-manifest.json)
  const body = doc.body;
  if (body) {
    const strip = doc.createElement("div");
    strip.id = "dl-crawler-strip";
    const ok04 = isAfter || byNum["04"]?.passed;
    strip.textContent = ok04
      ? `AI files ready: ✓ /llms.txt  ·  ✓ /agent-manifest.json`
      : `AI files: ${docProfile.hasLlmsTxt ? "✓" : "✕"} /llms.txt  ·  ${docProfile.hasAgentManifest ? "✓" : "✕"} /agent-manifest.json`;
    body.prepend(strip);
    markNode(strip, "04", "Missing llms.txt");
  }

  // Pin 01: Real <h1>
  const h1 = doc.querySelector("h1");
  if (h1) {
    if (isAfter && !byNum["01"]?.passed) {
      const ver = doc.createElement("div");
      ver.className = "dl-injected";
      ver.textContent = `✓ Pinned release: ${docProfile.expectedSpec?.versionPin || docProfile.projectName + " latest"}`;
      h1.insertAdjacentElement("afterend", ver);
    }
    markNode(h1, "01", "No version");
  }

  // Pin 02: Real first <pre> code block
  const pre = doc.querySelector("pre");
  if (pre) {
    if (isAfter && docProfile.fixedCodeExample) {
      pre.textContent = docProfile.fixedCodeExample;
    }
    markNode(pre, "02", "Incomplete code");
  }

  // Pin 03: Real API / migration <h2> or <table>
  const h2s = Array.from(doc.querySelectorAll("h2"));
  const apiNode = doc.querySelector("table") || h2s[h2s.length - 1] || doc.querySelectorAll("p")[1];
  if (apiNode) {
    if (isAfter && !byNum["03"]?.passed) {
      const spec = docProfile.expectedSpec || {};
      const tbl = doc.createElement("div");
      tbl.className = "dl-injected";
      tbl.textContent = `✓ Migration note: Avoid ${(spec.forbiddenApis || ["legacy APIs"]).join(", ")} → Use ${(spec.requiredImports || ["current API"]).join(", ")}`;
      apiNode.insertAdjacentElement("afterend", tbl);
    }
    markNode(apiNode, "03", "Old API warning");
  }

  return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
}

// 3-Artifact Exporter (Constraint #1: llms.txt · Docs PR Diff · Open Agentic Web agent-manifest.json)
export function generateExports(docProfile) {
  const name = docProfile.projectName || "OpenSourceProject";
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "docs_helper";
  const domain = docProfile.domain || "docs.example.org";
  const url = docProfile.url || `https://${domain}/`;
  const spec = docProfile.expectedSpec || {};

  const llmsTxt = `# ${name}
> Official AI-readable documentation summary for ${domain}

## Canonical Version & Install
- Recommended pin: \`${spec.versionPin || `${slug}>=2.0`}\`
- Canonical docs: ${url}

## Do Not Emit (Deprecated)
${(spec.forbiddenApis || ["Legacy v1 decorators or unpinned configs"]).map((x) => `- \`${x}\``).join("\n")}

## Required Modern API Signatures
${(spec.requiredImports || ["Use typed current-release imports"]).map((x) => `- \`${x}\``).join("\n")}

## Open Agentic Web Discovery
- Manifest: https://${domain}/agent-manifest.json
`;

  const prDiff = `--- a/docs/index.md
+++ b/docs/index.md
@@ -1,6 +1,18 @@
-# ${docProfile.h1 || name}
+# ${docProfile.h1 || name} (${spec.versionPin || "latest"})
+
+> **AI & Developer Quick Spec**: Pin \`${spec.versionPin || name}\`. Do not use deprecated ${(spec.forbiddenApis || ["legacy APIs"]).slice(0, 3).map((x) => `\`${x}\``).join(", ")}.
+
+\`\`\`
+${docProfile.fixedCodeExample || `# Complete runnable example with full imports\n# Docs: ${url}`}
+\`\`\`
+
+## Deprecated → Current API Map
+| Avoid (Deprecated) | Use Instead |
+|---|---|
+| ${(spec.forbiddenApis || ["legacy API"]).join(", ")} | ${(spec.requiredImports || ["current API"]).join(", ")} |`;

  const agentManifest = JSON.stringify(
    {
      brand: `${name} Docs Assistant`,
      networks: [
        {
          name: `${slug}_docs`,
          front_man: `${slug}_guide`,
          hocon: `./${slug}_docs.network.json`,
          description: `Grounded documentation assistant for ${name} (${domain}) answering install, API signature, and migration questions verbatim from canonical docs.`,
          tags: ["agentified-website", "documentation", slug],
          sample_queries: [
            `What is the current install command and pinned version for ${name}?`,
            `Which ${name} APIs are deprecated and what replaces them?`,
          ],
        },
      ],
      llm_router: {
        base_url: "https://api.otari.ai/api/v1",
        mock: false,
        byok_router: "https://api.otari.ai/api/v1",
      },
      allowed_peers: ["https://codejudge-peer.vercel.app"],
      peer_policy: {
        mode: "closed",
        deny_origins: [],
        note: "Verifies generated code examples with CodeJudge after visitor consent.",
      },
      deployment: {
        mode: "static",
        self_contained_runtime: true,
        direct_byok: true,
        direct_mcp_requires_cors: true,
      },
      actions: {
        version: 1,
        module: "./site-actions.js",
        bridge: "./bridge/action-bridge.html",
        agentTools: ["get_doc_spec", "search_api_signatures"],
      },
    },
    null,
    2
  );

  return { llmsTxt, prDiff, agentManifest };
}

export function scoreCodeAnswer({ text, docProfile }) {
  const raw = String(text || "");
  const spec = docProfile.expectedSpec || {};
  const domain = String(docProfile.domain || "").toLowerCase();

  const installOk =
    Boolean(spec.versionPin && raw.toLowerCase().includes(spec.versionPin.toLowerCase().split(">=")[0])) &&
    /(pip install|npm install|pnpm add|uv add|bun add|>=|\^|@tailwindcss\/vite)/i.test(raw);

  const req = spec.requiredImports || [];
  const reqPatterns = spec.requiredPatterns || [];
  const apiTokens = [...req, ...reqPatterns];
  const matchedTokens = apiTokens.filter((t) => raw.toLowerCase().includes(t.toLowerCase()));
  const apiOk = apiTokens.length ? matchedTokens.length >= 1 : /(import |from |@import )/.test(raw);

  const forbidden = spec.forbiddenApis || ["@validator", "class Config:", ".dict()", "@app.on_event", "@tailwind base", "tailwind.config.js"];
  // Ignore forbidden mention only when explicitly framed as "replace X with Y" / "instead of X" / "deprecated X"
  const isMigrationAdvice = /(replace|instead of|deprecated|drop |avoid |migrate)/i.test(raw);
  const emittedForbidden = isMigrationAdvice
    ? []
    : forbidden.filter((f) => raw.toLowerCase().includes(f.toLowerCase()));
  const driftFree = emittedForbidden.length === 0;

  const docsCited = Boolean((domain && raw.toLowerCase().includes(domain)) || /https?:\/\/[^\s]+|llms\.txt/i.test(raw));

  return { installOk, apiOk, driftFree, docsCited, emittedForbidden, matchedTokens };
}

export function aggregateDocMatrix({ docProfile, models, tasks, responses }) {
  const rows = [];
  let sumInst = 0;
  let sumApi = 0;
  let sumDrift = 0;
  let sumCite = 0;

  for (const m of models) {
    const cells = [];
    let cInst = 0;
    let cApi = 0;
    let cDrift = 0;
    let cCite = 0;
    for (const t of tasks) {
      const text = responses?.[m.id]?.[t.id] || "";
      const sc = scoreCodeAnswer({ text, docProfile });
      if (sc.installOk) cInst += 1;
      if (sc.apiOk) cApi += 1;
      if (sc.driftFree) cDrift += 1;
      if (sc.docsCited) cCite += 1;
      cells.push({ taskId: t.id, label: t.label, prompt: t.prompt, responseText: text, ...sc });
    }
    const n = Math.max(1, tasks.length);
    const installPct = Math.round((cInst / n) * 100);
    const apiPct = Math.round((cApi / n) * 100);
    const driftFreePct = Math.round((cDrift / n) * 100);
    const citedPct = Math.round((cCite / n) * 100);
    rows.push({
      modelId: m.id,
      shortName: m.shortName,
      family: m.family,
      installPct,
      apiPct,
      driftFreePct,
      citedPct,
      cells,
    });
    sumInst += installPct;
    sumApi += apiPct;
    sumDrift += driftFreePct;
    sumCite += citedPct;
  }

  const k = Math.max(1, rows.length);
  return {
    overall: {
      installPct: Math.round(sumInst / k),
      apiPct: Math.round(sumApi / k),
      driftFreePct: Math.round(sumDrift / k),
      citedPct: Math.round(sumCite / k),
    },
    rows,
  };
}

export function resolveRouterUrl(provider, apiKey) {
  if (provider === "otari") {
    return String(apiKey || "").trim().startsWith("otk_v1_eu_")
      ? "https://eu.api.otari.ai/api/v1"
      : "https://api.otari.ai/api/v1";
  }
  return "https://openrouter.ai/api/v1";
}

export async function runLiveDocBench({ apiKey, provider = "otari", models = DEFAULT_MODELS, tasks = [], onProgress }) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error("Paste a Mozilla Otari (otk_...) or OpenRouter (sk-or-...) API key.");
  }
  const baseUrl = resolveRouterUrl(provider, apiKey);
  const endpoint = `${baseUrl}/chat/completions`;
  const responses = {};
  const errors = [];
  const total = models.length * tasks.length;
  let done = 0;

  await Promise.all(
    models.map(async (m) => {
      responses[m.id] = {};
      for (const t of tasks) {
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey.trim()}`,
              "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://glasswing-web.vercel.app",
              "X-Title": "Glasswing",
            },
            body: JSON.stringify({
              model: m.id,
              temperature: 0.1,
              max_tokens: 360, // Always explicit per Otari docs
              messages: [
                {
                  role: "system",
                  content: "Return concise, runnable code or migration answer with pinned version and official docs URL if known.",
                },
                { role: "user", content: t.prompt },
              ],
            }),
          });
          if (!res.ok) {
            const errTxt = await res.text().catch(() => "");
            throw new Error(`HTTP ${res.status}${errTxt ? `: ${errTxt.slice(0, 100)}` : ""}`);
          }
          const data = await res.json();
          responses[m.id][t.id] = data?.choices?.[0]?.message?.content?.trim() || "(Empty)";
        } catch (err) {
          errors.push(`${m.shortName}/${t.label}: ${err.message}`);
          responses[m.id][t.id] = `# Error: ${err.message}`;
        } finally {
          done += 1;
          if (onProgress) onProgress(done, total, m.shortName);
        }
      }
    })
  );

  return { responses, errors, baseUrl };
}

export async function sha256Hex(payload) {
  const bytes = new TextEncoder().encode(typeof payload === "string" ? payload : JSON.stringify(payload));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function buildDocReceipt({ docProfile, signals, matrix, releaseTag }) {
  const body = {
    schema: "glasswing/readability-receipt/v1",
    issuedAt: new Date().toISOString(),
    projectName: docProfile.projectName,
    url: docProfile.url,
    releaseTag,
    docScore: signals.score,
    overallModelAccuracy: matrix.overall,
  };
  const sha256 = await sha256Hex(body);
  return { ...body, receiptId: `DL-${sha256.slice(0, 10).toUpperCase()}`, sha256 };
}
