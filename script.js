// Glasswing page controller (Origin A).
import { DOC_SNAPSHOTS, DOC_SNAPSHOT_LIST } from "./js/doc-snapshots.js";
import {
  DEFAULT_MODELS,
  aggregateDocMatrix,
  buildAnnotatedSrcdoc,
  buildDocReceipt,
  buildDocTasks,
  evaluateDocSignals,
  generateExports,
  runLiveDocBench,
} from "./js/glasswing-engine.js";

const ALLOWED_TAGS = ["pre-pr-audit", "v2-migration", "post-fix-verified"];

function escapeHtml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightCodeCell(text, docProfile) {
  const safe = escapeHtml(text || "");
  const spec = docProfile.expectedSpec || {};
  const badTerms = (spec.forbiddenApis || []).filter(Boolean);
  const goodTerms = [...(spec.requiredImports || []), ...(spec.requiredPatterns || []), docProfile.domain].filter(Boolean);

  const tokens = [];
  const seen = new Set();
  const push = (t, cls) => {
    const k = t.toLowerCase();
    if (!t || t.length < 3 || seen.has(k)) return;
    seen.add(k);
    tokens.push({ t, cls });
  };
  for (const b of badTerms) push(b, "hl-bad");
  for (const g of goodTerms) push(g, "hl-good");
  if (!tokens.length) return safe;

  tokens.sort((a, b) => b.t.length - a.t.length);
  const map = new Map(tokens.map((x) => [x.t.toLowerCase(), x.cls]));
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rx = new RegExp(`(${tokens.map((x) => esc(x.t)).join("|")})`, "gi");
  return safe.replace(rx, (m) => `<span class="${map.get(m.toLowerCase()) || "hl-good"}">${m}</span>`);
}

class GlasswingPage {
  constructor() {
    this.version = 1;
    this.snapshotId = "pydantic";
    this.isLiveRun = false;
    this.docProfile = structuredClone(DOC_SNAPSHOTS.pydantic);
    this.tasks = buildDocTasks(this.docProfile);
    this.models = DEFAULT_MODELS.map((m) => ({ ...m }));
    this.responses = structuredClone(DOC_SNAPSHOTS.pydantic.responses);
    this.signals = evaluateDocSignals(this.docProfile);
    this.matrix = aggregateDocMatrix({
      docProfile: this.docProfile,
      models: this.models,
      tasks: this.tasks,
      responses: this.responses,
    });
    this.exports = generateExports(this.docProfile);
    this.previewMode = "before";
    this.focusedPin = "01";
    this.activeTab = "preview";
    this.activeExport = "llmsTxt";
    this.selectedModelId = this.models[0].id;
    this.selectedTaskId = this.tasks[1].id;
    this.receipts = [];
    this.bound = false;
  }

  snapshotIds() {
    return Object.keys(DOC_SNAPSHOTS);
  }

  releaseTags() {
    return [...ALLOWED_TAGS];
  }

  initDom() {
    if (typeof document === "undefined" || this.bound) return;
    if (!document.querySelector("#url-input")) return;
    this.bound = true;

    const netEl = document.querySelector("#network-url-display");
    if (netEl && typeof window !== "undefined") {
      netEl.textContent = new URL("glasswing", window.location.href).href;
    }

    document.querySelector("#url-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const raw = document.querySelector("#url-input")?.value?.trim();
      if (raw) await this.scanLiveUrl(raw);
    });

    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.addEventListener("click", () => this.switchTab(b.dataset.tab));
    });

    document.querySelector("#btn-mode-before")?.addEventListener("click", () => this.setPreviewMode("before"));
    document.querySelector("#btn-mode-after")?.addEventListener("click", () => this.setPreviewMode("after"));

    document.querySelectorAll("#export-switcher .mini-tab").forEach((b) => {
      b.addEventListener("click", () => {
        this.activeExport = b.dataset.export;
        this.renderExports();
      });
    });

    document.querySelector("#btn-copy-export")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(this.exports[this.activeExport] || "");
        const btn = document.querySelector("#btn-copy-export");
        if (btn) {
          btn.textContent = "Copied";
          setTimeout(() => { btn.textContent = "Copy"; }, 1100);
        }
      } catch {}
    });

    document.querySelector("#btn-run-live")?.addEventListener("click", () => this.triggerLiveRun());

    document.querySelector("#btn-seal-quick")?.addEventListener("click", async () => {
      const res = await this.sealDocReceipt({
        projectName: this.docProfile.projectName,
        releaseTag: this.previewMode === "after" ? "post-fix-verified" : "pre-pr-audit",
        expectedVersion: this.version,
      });
      this.setFeedback(res.ok ? `Sealed ${res.receipt.receiptId}.` : `Cannot seal: ${res.reason}`);
    });

    document.querySelector("#btn-verify-peer")?.addEventListener("click", () => {
      const summary = this.buildPeerProbeSummary();
      const prompt = `Ask CodeJudge across origins to verify this code against our doc spec: ${summary}`;
      const inp = document.querySelector("#ns-input");
      if (inp) {
        inp.value = prompt;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        inp.focus();
      }
      document.querySelector("#assistant")?.scrollIntoView({ behavior: "smooth" });
      this.setFeedback("Cross-origin CodeJudge verification prompt filled in Agent chat below.");
    });

    document.querySelectorAll("#prompt-bar .prompt-chip").forEach((b) => {
      b.addEventListener("click", () => {
        const text = b.dataset.prompt || "";
        const inp = document.querySelector("#ns-input");
        if (inp) {
          inp.value = text;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          inp.focus();
        }
      });
    });

    this.renderAll();
  }

  async scanLiveUrl(rawUrl) {
    const btn = document.querySelector("#btn-scan-url");
    if (btn) { btn.disabled = true; btn.textContent = "Scanning…"; }
    this.setFeedback(`Fetching real HTML from ${rawUrl}…`);

    try {
      const res = await fetch(`/api/fetch-doc?url=${encodeURIComponent(rawUrl)}`);
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        throw new Error("Live URL fetcher runs on Vercel HTTPS deployment (use snapshots locally).");
      }
      const data = await res.json();
      if (!data.ok) throw new Error(data.reason || "Could not fetch documentation page.");

      const matched = DOC_SNAPSHOT_LIST.find((s) => rawUrl.toLowerCase().includes(s.domain));
      this.snapshotId = matched ? matched.id : null;
      this.isLiveRun = false;
      this.docProfile = {
        ...data,
        expectedSpec: matched?.expectedSpec || {
          versionPin: data.versionAnchor || `${data.projectName.toLowerCase()}>=2`,
          requiredImports: [],
          forbiddenApis: ["@validator", "class Config:", ".dict()", "@app.on_event", "@tailwind base"],
          requiredPatterns: [],
          docUrl: data.url,
        },
        fixedCodeExample: matched?.fixedCodeExample || data.sampleCode || `# Pinned ${data.projectName} quickstart\n# Docs: ${data.url}`,
      };
      this.tasks = buildDocTasks(this.docProfile);
      this.responses = matched
        ? structuredClone(matched.responses)
        : Object.fromEntries(
            this.models.map((m) => [
              m.id,
              Object.fromEntries(
                this.tasks.map((t) => [t.id, `# Real HTML loaded from ${data.domain}.\n# Go to "03 Live Run" and add an Otari or OpenRouter key to benchmark ${m.shortName}.`])
              ),
            ])
          );
      this.previewMode = "before";
      this.focusedPin = "01";
      this.version += 1;
      this.recompute();
      this.renderAll();
      this.switchTab("preview");
      this.setFeedback(`Rendered live HTML from ${data.domain} (${this.signals.passedCount}/4 doc signals passed).`);
    } catch (err) {
      const matched = DOC_SNAPSHOT_LIST.find((s) => rawUrl.toLowerCase().includes(s.domain) || rawUrl.toLowerCase().includes(s.id));
      if (matched) {
        this.loadSnapshot(matched.id);
        this.setFeedback(`Loaded built-in ${matched.label} snapshot (${err.message}).`);
      } else {
        this.setFeedback(err.message);
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Scan"; }
    }
  }

  loadSnapshot(id) {
    const snap = DOC_SNAPSHOTS[id];
    if (!snap) return { ok: false, field: "snapshotId", reason: `Unknown snapshotId "${id}".` };
    this.snapshotId = id;
    this.isLiveRun = false;
    this.docProfile = structuredClone(snap);
    this.tasks = buildDocTasks(this.docProfile);
    this.responses = structuredClone(snap.responses);
    this.previewMode = "before";
    this.focusedPin = "01";
    this.version += 1;
    const inp = document.querySelector("#url-input");
    if (inp) inp.value = snap.url;
    this.recompute();
    this.renderAll();
    return { ok: true, version: this.version, projectName: snap.projectName, docScore: this.signals.score };
  }

  applyPreviewFix() {
    this.previewMode = "after";
    this.docProfile.versionAnchor = this.docProfile.expectedSpec?.versionPin || "v2+";
    this.docProfile.hasInstallCmd = true;
    this.docProfile.hasRunnableImports = true;
    this.docProfile.hasTablesOrTypes = true;
    this.docProfile.hasLlmsTxt = true;
    this.docProfile.hasAgentManifest = true;
    this.version += 1;
    this.recompute();
    this.renderAll();
    return { ok: true, version: this.version, docScore: this.signals.score, mode: this.previewMode };
  }

  async triggerLiveRun() {
    const key = document.querySelector("#live-key")?.value?.trim() || "";
    const provider = document.querySelector("#live-provider")?.value || "otari";
    const prog = document.querySelector("#live-progress");
    const btn = document.querySelector("#btn-run-live");

    document.querySelectorAll("[data-edit-task]").forEach((ta) => {
      const t = this.tasks.find((x) => x.id === ta.dataset.editTask);
      if (t && ta.value.trim()) t.prompt = ta.value.trim();
    });

    const activeModels = this.models.filter((m) => m.enabled);
    if (!activeModels.length) {
      if (prog) prog.textContent = "Select at least one model.";
      return;
    }
    if (!key) {
      if (prog) prog.textContent = "Paste your Otari (otk_...) or OpenRouter (sk-or-...) key first.";
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "Running…"; }
    if (prog) prog.textContent = `Running ${activeModels.length} × ${this.tasks.length} live calls…`;
    try {
      const { responses, errors, baseUrl } = await runLiveDocBench({
        apiKey: key,
        provider,
        models: activeModels,
        tasks: this.tasks,
        onProgress: (d, tot, nm) => {
          if (prog) prog.textContent = `${d}/${tot} done (${nm})`;
        },
      });
      this.responses = { ...this.responses, ...responses };
      this.isLiveRun = true;
      this.version += 1;
      this.recompute();
      this.renderAll();
      this.switchTab("matrix");
      const summary = errors.length ? `Done with ${errors.length} error(s): ${errors[0]}` : `Live benchmark complete via ${new URL(baseUrl).host}.`;
      if (prog) prog.textContent = summary;
      this.setFeedback(summary);
    } catch (err) {
      if (prog) prog.textContent = err.message;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Run Live Benchmark"; }
    }
  }

  recompute() {
    this.signals = evaluateDocSignals(this.docProfile);
    const active = this.models.filter((m) => m.enabled);
    this.matrix = aggregateDocMatrix({
      docProfile: this.docProfile,
      models: active.length ? active : this.models,
      tasks: this.tasks,
      responses: this.responses,
    });
    this.exports = generateExports(this.docProfile);
    if (!this.matrix.rows.some((r) => r.modelId === this.selectedModelId)) {
      this.selectedModelId = this.matrix.rows[0]?.modelId || this.models[0].id;
    }
  }

  buildPeerProbeSummary() {
    const spec = this.docProfile.expectedSpec || {};
    const sampleRow = this.matrix.rows.find((r) => r.driftFreePct < 100) || this.matrix.rows[0];
    const sampleCode = sampleRow?.cells?.find((c) => c.taskId === "core")?.responseText || "";
    const shortSnippet = sampleCode.replace(/\s+/g, " ").slice(0, 62);
    const msg = `${this.docProfile.projectName} (${spec.versionPin || "latest"}): check "${shortSnippet}"`;
    return msg.slice(0, 136);
  }

  getState() {
    const partnerHref =
      typeof document !== "undefined"
        ? document.querySelector("#partner-page-link")?.href || "https://codejudge-peer.vercel.app/"
        : "https://codejudge-peer.vercel.app/";
    return {
      version: this.version,
      snapshotId: this.snapshotId,
      projectName: this.docProfile.projectName,
      url: this.docProfile.url,
      previewMode: this.previewMode,
      docSignals: this.signals,
      expectedSpec: this.docProfile.expectedSpec,
      modelAccuracySummary: {
        isLiveRun: this.isLiveRun,
        overall: this.matrix.overall,
        models: this.matrix.rows.map((r) => ({
          model: r.shortName,
          installPct: r.installPct,
          apiPct: r.apiPct,
          driftFreePct: r.driftFreePct,
          citedPct: r.citedPct,
        })),
      },
      peerVerifySummary: this.buildPeerProbeSummary(),
      availableSnapshots: this.snapshotIds(),
      allowedReleaseTags: ALLOWED_TAGS,
      partnerLinks: { codeJudge: partnerHref },
      receipts: this.receipts.map((r) => ({ ...r })),
    };
  }

  checkSealReceipt(args = {}) {
    const name = String(args.projectName || "").trim();
    if (!name || name.length > 80) return { ok: false, field: "projectName", reason: "Provide projectName (1-80 chars)." };
    const tag = String(args.releaseTag || "pre-pr-audit").trim();
    if (!ALLOWED_TAGS.includes(tag)) return { ok: false, field: "releaseTag", reason: `releaseTag must be one of: ${ALLOWED_TAGS.join(", ")}.` };
    if (args.expectedVersion !== this.version) {
      return { ok: false, field: "expectedVersion", reason: `Stale version: expected ${this.version}, got ${args.expectedVersion}.` };
    }
    return {
      ok: true,
      projectName: name,
      releaseTag: tag,
      expectedVersion: this.version,
      docScore: this.signals.score,
      driftFreePct: this.matrix.overall.driftFreePct,
    };
  }

  async sealDocReceipt(args = {}) {
    const check = this.checkSealReceipt(args);
    if (!check.ok) return check;
    const receipt = await buildDocReceipt({
      docProfile: { ...this.docProfile, projectName: check.projectName },
      signals: this.signals,
      matrix: this.matrix,
      releaseTag: check.releaseTag,
    });
    this.receipts.unshift(receipt);
    this.renderReceipts();
    return { ok: true, receipt };
  }

  setPreviewMode(mode) {
    this.previewMode = mode;
    document.querySelector("#btn-mode-before")?.classList.toggle("active", mode === "before");
    document.querySelector("#btn-mode-after")?.classList.toggle("active", mode === "after");
    this.renderIframe();
    this.renderPins();
  }

  focusPin(num) {
    this.focusedPin = num;
    this.renderPins();
    const frame = document.querySelector("#doc-iframe");
    try {
      const fdoc = frame?.contentDocument;
      if (fdoc) {
        fdoc.querySelectorAll(".dl-focus").forEach((n) => n.classList.remove("dl-focus"));
        const target = fdoc.querySelector(`[data-dl-pin="${num}"]`);
        if (target) {
          target.classList.add("dl-focus");
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
      }
    } catch {}
    this.renderIframe();
  }

  switchTab(tabId) {
    this.activeTab = tabId;
    if (typeof document === "undefined") return;
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const act = b.dataset.tab === tabId;
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", String(act));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      const act = p.id === `tab-${tabId}`;
      p.classList.toggle("active", act);
      p.hidden = !act;
    });
  }

  setFeedback(msg) {
    if (typeof document === "undefined") return;
    const el = document.querySelector("#wb-feedback");
    if (el) el.textContent = msg;
  }

  logCrossOriginTrace(msg, status = "idle") {
    if (typeof document === "undefined") return;
    const strip = document.querySelector("#xorigin-trace");
    const line = document.querySelector("#trace-line");
    if (strip) {
      strip.classList.remove("is-allowed", "is-declined");
      if (status === "allowed") strip.classList.add("is-allowed");
      if (status === "declined") strip.classList.add("is-declined");
    }
    if (line) line.textContent = msg;
  }

  // ---------------- DOM Rendering ----------------

  renderAll() {
    if (typeof document === "undefined") return;
    const v = document.querySelector("#state-ver");
    if (v) v.textContent = `v${this.version}`;
    const tag = document.querySelector("#run-mode-tag");
    if (tag) tag.textContent = this.isLiveRun ? "Live BYOK run" : "Cached snapshot";

    const sbar = document.querySelector("#snapshot-bar");
    if (sbar) {
      sbar.replaceChildren();
      for (const s of DOC_SNAPSHOT_LIST) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `sample-link${this.snapshotId === s.id ? " active" : ""}`;
        b.textContent = s.label;
        b.addEventListener("click", () => {
          this.loadSnapshot(s.id);
          this.setFeedback("");
        });
        sbar.append(b);
      }
    }

    this.renderKpis();
    this.renderIframe();
    this.renderPins();
    this.renderExports();
    this.renderMatrix();
    this.renderInspector();
    this.renderTasksAndModels();
    this.renderReceipts();
  }

  renderKpis() {
    const set = (sel, txt) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = txt;
    };
    const docScore = this.previewMode === "after" ? 100 : this.signals.score;
    set("#kpi-doc", `${docScore}/100`);
    set("#kpi-api", `${this.matrix.overall.apiPct}%`);
    set("#kpi-drift", `${this.matrix.overall.driftFreePct}%`);
    set("#kpi-cite", `${this.matrix.overall.citedPct}%`);
  }

  renderIframe() {
    const lbl = document.querySelector("#frame-url-label");
    if (lbl) lbl.textContent = (this.docProfile.url || this.docProfile.domain || "").replace(/^https?:\/\//, "");
    const frame = document.querySelector("#doc-iframe");
    if (!frame) return;
    frame.srcdoc = buildAnnotatedSrcdoc({
      docProfile: this.docProfile,
      mode: this.previewMode,
      focusedPin: this.focusedPin,
    });
  }

  renderPins() {
    const list = document.querySelector("#pins-list");
    if (!list) return;
    list.replaceChildren();
    const isAfter = this.previewMode === "after";

    for (const item of this.signals.items) {
      const ok = isAfter || item.passed;
      const row = document.createElement("div");
      row.className = `pin-row ${ok ? "pass" : "fail"}${this.focusedPin === item.num ? " is-active" : ""}`;
      row.innerHTML = `
        <span class="pin-num">${item.num}</span>
        <div>
          <div class="pin-title">${escapeHtml(item.title)}</div>
          <div class="pin-sub">${escapeHtml(ok ? "Ready for AI coding agents" : item.issue)}</div>
        </div>
        <span class="pin-st">${ok ? "PASS" : "FIX"}</span>`;
      row.addEventListener("click", () => this.focusPin(item.num));
      list.append(row);
    }
    this.renderKpis();
  }

  renderExports() {
    const pre = document.querySelector("#export-code");
    if (!pre) return;
    document.querySelectorAll("#export-switcher .mini-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.export === this.activeExport);
    });
    pre.textContent = this.exports[this.activeExport] || "";
  }

  renderMatrix() {
    const body = document.querySelector("#matrix-body");
    if (!body) return;
    body.replaceChildren();
    const tone = (p) => (p >= 75 ? "good" : p >= 50 ? "mid" : "bad");

    for (const r of this.matrix.rows) {
      const tr = document.createElement("tr");
      if (r.modelId === this.selectedModelId) tr.className = "is-selected";
      tr.innerHTML = `
        <td><span class="m-name">${escapeHtml(r.shortName)}</span><span class="m-fam">${escapeHtml(r.family)}</span></td>
        <td><span class="dot-val"><i class="dot ${tone(r.installPct)}"></i>${r.installPct}%</span></td>
        <td><span class="dot-val"><i class="dot ${tone(r.apiPct)}"></i>${r.apiPct}%</span></td>
        <td><span class="dot-val"><i class="dot ${tone(r.driftFreePct)}"></i>${r.driftFreePct}%</span></td>
        <td><span class="dot-val"><i class="dot ${tone(r.citedPct)}"></i>${r.citedPct}%</span></td>`;
      tr.addEventListener("click", () => {
        this.selectedModelId = r.modelId;
        this.renderMatrix();
        this.renderInspector();
      });
      body.append(tr);
    }
  }

  renderInspector() {
    const row = this.matrix.rows.find((r) => r.modelId === this.selectedModelId) || this.matrix.rows[0];
    if (!row) return;
    const cell = row.cells.find((c) => c.taskId === this.selectedTaskId) || row.cells[0];

    const lbl = document.querySelector("#inspect-model-label");
    if (lbl) lbl.textContent = `${row.shortName} · ${cell.label}`;

    const tabs = document.querySelector("#inspect-task-tabs");
    if (tabs) {
      tabs.replaceChildren();
      for (const c of row.cells) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `mini-tab${c.taskId === cell.taskId ? " active" : ""}`;
        b.textContent = c.label;
        b.addEventListener("click", () => {
          this.selectedTaskId = c.taskId;
          this.renderInspector();
        });
        tabs.append(b);
      }
    }

    const box = document.querySelector("#inspect-code");
    if (box) box.innerHTML = highlightCodeCell(cell.responseText, this.docProfile);
  }

  renderTasksAndModels() {
    const tlist = document.querySelector("#task-editor-list");
    if (tlist) {
      tlist.replaceChildren();
      for (const t of this.tasks) {
        const div = document.createElement("div");
        div.className = "task-item";
        const lbl = document.createElement("label");
        lbl.className = "mono-cap";
        lbl.textContent = t.label;
        const ta = document.createElement("textarea");
        ta.rows = 2;
        ta.dataset.editTask = t.id;
        ta.value = t.prompt;
        div.append(lbl, ta);
        tlist.append(div);
      }
    }

    const mlist = document.querySelector("#model-checklist");
    if (mlist) {
      mlist.replaceChildren();
      for (const m of this.models) {
        const lbl = document.createElement("label");
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = m.enabled;
        cb.addEventListener("change", () => { m.enabled = cb.checked; });
        const sp = document.createElement("span");
        sp.textContent = `${m.shortName} (${m.id})`;
        lbl.append(cb, sp);
        mlist.append(lbl);
      }
    }
  }

  renderReceipts() {
    if (typeof document === "undefined") return;
    const wrap = document.querySelector("#receipts-wrap");
    const list = document.querySelector("#receipts-list");
    if (!list) return;
    list.replaceChildren();
    if (wrap) wrap.hidden = this.receipts.length === 0;
    for (const r of this.receipts) {
      const div = document.createElement("div");
      div.className = "rcpt-item";
      div.innerHTML = `<strong>${escapeHtml(r.receiptId)}</strong> · ${escapeHtml(r.projectName)} (${escapeHtml(r.releaseTag)}) · Doc ${r.docScore}/100<div class="rcpt-hash">${escapeHtml(r.sha256)}</div>`;
      list.append(div);
    }
  }
}

export class App {
  static page = new GlasswingPage();
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.initDom());
  } else {
    App.page.initDom();
  }
}
