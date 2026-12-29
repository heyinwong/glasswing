// Glasswing page controller (Origin A — Coastal NSW Birding & Citizen-Science Field Journal).
import {
  SPECIES_PLATES,
  buildFieldLogEntry,
  buildOutingBrief,
  buildPeerSkySummary,
  exportSightingsToEBirdCsv,
  findSpecies,
} from "./js/species-catalog.js";
import { fetchSpeciesDawnSnapshot } from "./js/live-sky-preview.js";

const ALLOWED_OBS_TYPES = ["field-sighting", "planned-walk"];

function escapeHtml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function tomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

class GlasswingPage {
  constructor() {
    this.version = 1;
    this.activeHabitat = "all";
    this.activeSpecies = SPECIES_PLATES[0];
    this.targetDate = tomorrowIso();
    this.logs = [];
    this.bound = false;
  }

  initDom() {
    if (typeof document === "undefined" || this.bound) return;
    if (!document.querySelector("#plates-grid")) return;
    this.bound = true;

    const netEl = document.querySelector("#network-url-display");
    if (netEl && typeof window !== "undefined") {
      netEl.textContent = new URL("glasswing", window.location.href).href;
    }

    document.querySelector("#btn-connect-ai")?.addEventListener("click", () => {
      this.openAiSettings();
    });

    document.querySelector("#hero-ask-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.querySelector("#hero-ask-input")?.value?.trim();
      const prompt = q || `Which NSW coastal birding spot has the calmest wind and best tide tomorrow (${this.targetDate})? Check TideMark across origins.`;
      this.submitOrPromptConcierge(prompt);
    });

    document.querySelectorAll("#habitat-bar .hab-link").forEach((b) => {
      b.addEventListener("click", () => {
        this.activeHabitat = b.dataset.habitat || "all";
        document.querySelectorAll("#habitat-bar .hab-link").forEach((x) => {
          x.classList.toggle("active", x.dataset.habitat === this.activeHabitat);
        });
        this.renderGallery();
      });
    });

    const openHero = () => this.openPlateSheet(SPECIES_PLATES[0].id);
    const hero = document.querySelector("#hero-plate");
    hero?.addEventListener("click", openHero);
    hero?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openHero();
      }
    });

    document.querySelector("#btn-close-sheet")?.addEventListener("click", () => {
      document.querySelector("#plate-dialog")?.close();
    });

    document.querySelector("#btn-sheet-tidemark")?.addEventListener("click", () => {
      document.querySelector("#plate-dialog")?.close();
      const sp = this.activeSpecies;
      const prompt = `Check live golden hour, tide & wind on TideMark for ${sp.commonName} (${sp.siteName}) on ${this.targetDate}, and tell me if tomorrow dawn is worth the trip.`;
      this.submitOrPromptConcierge(prompt);
    });

    document.querySelector("#btn-toggle-sighting")?.addEventListener("click", () => {
      const form = document.querySelector("#sighting-form");
      if (form) {
        form.hidden = !form.hidden;
        if (!form.hidden) document.querySelector("#sight-note")?.focus();
      }
    });

    document.querySelector("#sighting-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const note = document.querySelector("#sight-note")?.value?.trim();
      const count = Number(document.querySelector("#sight-count")?.value || 1);
      if (!note) return;
      const res = await this.sealFieldLog({
        speciesId: this.activeSpecies.id,
        observationType: "field-sighting",
        count,
        note,
        expectedVersion: this.version,
      });
      const out = document.querySelector("#sheet-book-result");
      if (out && res.ok) {
        out.hidden = false;
        out.textContent = `Logged ${res.log.count} × ${res.log.commonName} (${res.log.logId}) — ready to export as eBird CSV below.`;
        const form = document.querySelector("#sighting-form");
        if (form) {
          form.reset();
          form.hidden = true;
        }
      }
    });

    document.querySelector("#btn-export-ebird")?.addEventListener("click", () => {
      if (!this.logs.length) return;
      const csv = exportSightingsToEBirdCsv(this.logs);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `glasswing-ebird-sightings-${this.targetDate}.csv`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    this.renderGallery();
    this.renderLogs();
  }

  isAiReady() {
    const btn = document.querySelector("#btn-connect-ai");
    return Boolean(btn?.classList.contains("is-ready"));
  }

  openAiSettings() {
    const drawer = document.querySelector("#ai-settings-drawer");
    if (drawer) drawer.open = true;
    const inner = document.querySelector("#agent-app .ns-settings");
    if (inner) inner.open = true;
    document.querySelector("#assistant")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      document.querySelector("#agent-app .ns-settings-body input[type='password'], #agent-app .ns-settings-body input")?.focus();
    }, 320);
  }

  submitOrPromptConcierge(prompt) {
    const inp = document.querySelector("#ns-input");
    if (inp) {
      inp.value = prompt;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (this.isAiReady()) {
      document.querySelector("#assistant")?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => {
        const sendBtn = document.querySelector("#ns-send, #agent-app .ns-send");
        if (sendBtn && !sendBtn.disabled) sendBtn.click();
        else inp?.focus();
      }, 250);
    } else {
      this.openAiSettings();
    }
  }

  selectSpecies(speciesId, openModal = false) {
    const sp = findSpecies(speciesId);
    this.activeSpecies = sp;
    this.version += 1;
    if (openModal) this.openPlateSheet(sp.id);
    return {
      ok: true,
      version: this.version,
      species: buildOutingBrief({ species: sp, isoDate: this.targetDate }),
    };
  }

  openPlateSheet(speciesId) {
    const sp = findSpecies(speciesId);
    this.activeSpecies = sp;
    const set = (sel, txt) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = txt;
    };
    const img = document.querySelector("#sheet-img");
    if (img) {
      img.src = sp.image;
      img.alt = `${sp.commonName} (${sp.scientificName}) — 1848 Gould lithograph`;
    }
    set("#sheet-inscription", sp.gouldInscription);
    set("#sheet-kicker", `${sp.plateNo} · ${sp.habitatLabel}`);
    set("#sheet-title", sp.commonName);
    set("#sheet-latin", sp.scientificName);
    set("#sheet-note", sp.fieldNote);
    set("#sheet-site", `${sp.siteName} (${sp.coords})`);
    set("#sheet-tide", `${sp.preferredTide} · ${sp.preferredLight}`);
    set("#sheet-optics", `${sp.focalGuide} · Wind limit ${sp.maxWindKmh} km/h`);
    set("#sheet-ethics", `Field ethics: ${sp.ethicsNote}`);

    const form = document.querySelector("#sighting-form");
    if (form) form.hidden = true;
    const out = document.querySelector("#sheet-book-result");
    if (out) { out.hidden = true; out.textContent = ""; }

    const liveBox = document.querySelector("#sheet-live-box");
    liveBox?.classList.remove("is-caution");
    set("#sheet-live-date", `Tomorrow (${this.targetDate}) · Dawn`);
    set("#sheet-live-verdict", "Checking live sky…");
    set("#sheet-live-stats", "Loading golden hour, wind & cloud…");

    const openedId = sp.id;
    fetchSpeciesDawnSnapshot(sp, this.targetDate).then((snap) => {
      if (this.activeSpecies?.id !== openedId) return;
      liveBox?.classList.toggle("is-caution", !snap.ok);
      set("#sheet-live-verdict", snap.verdict);
      const parts = [`Golden hour ${snap.golden}`];
      if (snap.live && snap.windKmh != null) {
        parts.push(`${snap.windKmh} km/h wind`);
        if (snap.cloudPct != null) parts.push(`${snap.cloudPct}% cloud`);
        if (snap.tempC != null) parts.push(`${snap.tempC}°C`);
      }
      set("#sheet-live-stats", parts.join(" · "));
    });

    const dlg = document.querySelector("#plate-dialog");
    if (dlg && !dlg.open && typeof dlg.showModal === "function") {
      dlg.showModal();
    }
  }

  getState() {
    const partnerHref =
      typeof document !== "undefined"
        ? document.querySelector("#partner-page-link")?.href || "https://tidemark-sky.vercel.app/"
        : "https://tidemark-sky.vercel.app/";
    return {
      version: this.version,
      targetDate: this.targetDate,
      activeSpecies: buildOutingBrief({ species: this.activeSpecies, isoDate: this.targetDate }),
      peerSkySummary: buildPeerSkySummary(this.activeSpecies, this.targetDate),
      partnerLinks: { tideMark: partnerHref },
      availableSpeciesIds: SPECIES_PLATES.map((s) => s.id),
      allowedObservationTypes: [...ALLOWED_OBS_TYPES],
      sealedLogs: this.logs.map((l) => ({ ...l })),
    };
  }

  checkSealFieldLog(args = {}) {
    const sp = findSpecies(args.speciesId);
    const type = String(args.observationType || "field-sighting").trim();
    if (!ALLOWED_OBS_TYPES.includes(type)) {
      return { ok: false, field: "observationType", reason: `observationType must be one of: ${ALLOWED_OBS_TYPES.join(", ")}.` };
    }
    const note = String(args.note || "").trim();
    if (!note || note.length > 160) {
      return { ok: false, field: "note", reason: "Provide a field observation note (1–160 chars)." };
    }
    if (args.expectedVersion !== this.version) {
      return { ok: false, field: "expectedVersion", reason: `Stale version: expected ${this.version}, got ${args.expectedVersion}.` };
    }
    const rawCount = Number(args.count ?? 1);
    const count = Number.isFinite(rawCount) ? Math.min(200, Math.max(1, Math.round(rawCount))) : 1;
    return {
      ok: true,
      species: sp,
      observationType: type,
      count,
      note,
      isoDate: this.targetDate,
      expectedVersion: this.version,
    };
  }

  async sealFieldLog(args = {}) {
    const check = this.checkSealFieldLog(args);
    if (!check.ok) return check;
    const entry = await buildFieldLogEntry({
      species: check.species,
      isoDate: check.isoDate,
      observationType: check.observationType,
      count: check.count,
      note: check.note,
    });
    this.logs.unshift(entry);
    this.renderLogs();
    return { ok: true, log: entry };
  }

  logCrossOriginTrace(msg, status = "idle") {
    if (typeof document === "undefined") return;
    const tag = document.querySelector("#xorigin-trace");
    const line = document.querySelector("#trace-line");
    if (tag) {
      tag.classList.remove("is-allowed", "is-declined");
      if (status === "allowed") tag.classList.add("is-allowed");
      if (status === "declined") tag.classList.add("is-declined");
    }
    if (line) line.textContent = msg;
  }

  renderGallery() {
    const grid = document.querySelector("#plates-grid");
    if (!grid) return;
    grid.replaceChildren();

    const items =
      this.activeHabitat === "all"
        ? SPECIES_PLATES.slice(1)
        : SPECIES_PLATES.filter((s) => s.habitat === this.activeHabitat);

    for (const sp of items) {
      const card = document.createElement("article");
      const isWide = sp.orientation === "landscape";
      card.className = `plate-card${isWide ? " is-wide" : ""}`;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Open ${sp.plateNo}: ${sp.commonName}`);

      card.innerHTML = `
        <div class="plate-art-wrap">
          <img src="${escapeHtml(sp.image)}" alt="${escapeHtml(sp.commonName)} — 1848 Gould plate" loading="lazy">
        </div>
        <div class="plate-meta">
          <div class="plate-top-line">
            <span>${escapeHtml(sp.plateNo)}</span>
            <span>${escapeHtml(sp.habitatLabel)}</span>
          </div>
          <h3 class="plate-name">${escapeHtml(sp.commonName)}</h3>
          <p class="plate-site">${escapeHtml(sp.shortPlace)}</p>
        </div>`;

      const open = () => this.openPlateSheet(sp.id);
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
      grid.append(card);
    }
  }

  renderLogs() {
    if (typeof document === "undefined") return;
    const wrap = document.querySelector("#logs-wrap");
    const list = document.querySelector("#logs-list");
    if (!list) return;
    list.replaceChildren();
    if (wrap) wrap.hidden = this.logs.length === 0;
    for (const l of this.logs) {
      const div = document.createElement("div");
      div.className = "log-item";
      div.innerHTML = `<strong>${escapeHtml(l.count)} × ${escapeHtml(l.commonName)}</strong> · ${escapeHtml(l.siteName)} (${escapeHtml(l.date)}) — ${escapeHtml(l.note)}<div class="log-hash">${escapeHtml(l.logId)} · SHA-256 ${escapeHtml(l.sha256.slice(0, 20))}…</div>`;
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
