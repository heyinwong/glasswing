// Glasswing page controller (Origin A — Guided Coastal NSW Birding & Photo Walks).
import {
  SPECIES_PLATES,
  buildFieldLogEntry,
  buildOutingBrief,
  buildPeerSkySummary,
  findSpecies,
} from "./js/species-catalog.js";
import { fetchSpeciesDawnSnapshot } from "./js/live-sky-preview.js";

const ALLOWED_OBS_TYPES = ["planned-walk", "field-sighting"];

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

    // Top-right Login-style Connect AI button
    document.querySelector("#btn-connect-ai")?.addEventListener("click", () => {
      this.openAiSettings();
    });

    // Direct Hero Spotlight Ask Bar
    document.querySelector("#hero-ask-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.querySelector("#hero-ask-input")?.value?.trim();
      const prompt = q || `Which guided birding walk has the calmest wind tomorrow (${this.targetDate})? Check live sun, tide & wind via TideMark.`;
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
      const prompt = `Check live golden hour, tide & wind on TideMark for ${sp.commonName} (${sp.siteName}) on ${this.targetDate}, and tell me if tomorrow's A$${sp.walkPriceAud} dawn walk is a Go.`;
      this.submitOrPromptConcierge(prompt);
    });

    document.querySelector("#btn-toggle-reserve")?.addEventListener("click", () => {
      const form = document.querySelector("#demo-book-form");
      if (form) {
        form.hidden = !form.hidden;
        if (!form.hidden) document.querySelector("#book-name")?.focus();
      }
    });

    document.querySelector("#book-guests")?.addEventListener("change", () => this.updateDemoTotal());

    document.querySelector("#demo-book-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.querySelector("#book-name")?.value?.trim();
      const guests = Number(document.querySelector("#book-guests")?.value || 1);
      if (!name) return;
      const res = await this.sealFieldLog({
        speciesId: this.activeSpecies.id,
        observationType: "planned-walk",
        guests,
        note: `Demo dawn pass for ${name} (${guests} guest${guests > 1 ? "s" : ""})`,
        expectedVersion: this.version,
      });
      const out = document.querySelector("#sheet-book-result");
      if (out && res.ok) {
        out.hidden = false;
        out.textContent = `Demo Pass ${res.log.logId} confirmed (A$${res.log.totalAud} pay on arrival · SHA-256 ${res.log.sha256.slice(0, 14)}…).`;
        const form = document.querySelector("#demo-book-form");
        if (form) form.hidden = true;
      }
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

  updateDemoTotal() {
    const guests = Number(document.querySelector("#book-guests")?.value || 1);
    const total = (this.activeSpecies?.walkPriceAud || 95) * guests;
    const el = document.querySelector("#book-total-note");
    if (el) el.textContent = `Demo total A$${total} (pay on arrival · no payment collected · issues SHA-256 pass).`;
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
    set("#sheet-price", `A$${sp.walkPriceAud} · ${sp.walkDuration} · ${sp.spotsLeft} spots`);
    set("#sheet-title", sp.commonName);
    set("#sheet-latin", sp.scientificName);
    set("#sheet-note", sp.fieldNote);
    set("#sheet-site", `${sp.siteName} (${sp.coords})`);
    set("#sheet-tide", `${sp.preferredTide} · ${sp.preferredLight}`);
    set("#sheet-optics", `${sp.focalGuide} · Max ${sp.maxGuests} guests`);

    const form = document.querySelector("#demo-book-form");
    if (form) form.hidden = true;
    const out = document.querySelector("#sheet-book-result");
    if (out) { out.hidden = true; out.textContent = ""; }
    this.updateDemoTotal();

    // Live zero-key dawn window readout inside monograph sheet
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
    const type = String(args.observationType || "planned-walk").trim();
    if (!ALLOWED_OBS_TYPES.includes(type)) {
      return { ok: false, field: "observationType", reason: `observationType must be one of: ${ALLOWED_OBS_TYPES.join(", ")}.` };
    }
    const note = String(args.note || "").trim();
    if (!note || note.length > 160) {
      return { ok: false, field: "note", reason: "Provide a short note (1–160 chars)." };
    }
    if (args.expectedVersion !== this.version) {
      return { ok: false, field: "expectedVersion", reason: `Stale version: expected ${this.version}, got ${args.expectedVersion}.` };
    }
    return {
      ok: true,
      species: sp,
      observationType: type,
      guests: Number(args.guests || 1),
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
      guests: check.guests,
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
            <span class="plate-price">A$${sp.walkPriceAud}</span>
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
      const price = l.totalAud ? ` · A$${l.totalAud}` : "";
      div.innerHTML = `<strong>${escapeHtml(l.logId)}</strong> · ${escapeHtml(l.commonName)} (${escapeHtml(l.date)}${price}) — ${escapeHtml(l.note)}<div class="log-hash">${escapeHtml(l.sha256)}</div>`;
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
