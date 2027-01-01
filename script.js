// Glasswing page controller (Origin A — Product-Native Coastal NSW Field Journal + Slide-Over Agent Drawer).
import {
  SPECIES_PLATES,
  buildFieldLogEntry,
  buildOutingBrief,
  buildPeerSkySummary,
  exportSightingsToEBirdCsv,
  findSpecies,
  sha256Hex,
} from "./js/species-catalog.js";
import { fetchSpeciesDawnSnapshot, fetchSpeciesThreeDayDawn } from "./js/live-sky-preview.js";
import { fetchRecentNswSightings } from "./js/inaturalist.js";
import { NSW_SUBURBS, rankSpeciesBySuburb } from "./js/suburbs.js";
import { PINNED_TIDEMARK_SHA256, verifyTideMarkFingerprint } from "./js/peer-integrity.js";

const ALLOWED_OBS_TYPES = ["field-sighting", "planned-walk"];

function escapeHtml(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function tomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function verifyDecisionAgainstRules(species, { windKmh, rainPct, proposedVerdict = "go" } = {}) {
  const rawVerdict = ["go", "adjust", "caution"].includes(proposedVerdict) ? proposedVerdict : "go";
  const wind = typeof windKmh === "number" && Number.isFinite(windKmh) ? windKmh : null;
  const rain = typeof rainPct === "number" && Number.isFinite(rainPct) ? rainPct : null;

  let verdict = rawVerdict;
  let adjustedByCode = false;
  let guardNote = `Verified by local code: conditions within ${species.commonName} thresholds (≤ ${species.maxWindKmh} km/h).`;

  if (wind !== null && wind > species.maxWindKmh) {
    if (verdict === "go") adjustedByCode = true;
    verdict = "caution";
    guardNote = adjustedByCode
      ? `Code guard overrode model's GO → CAUTION: dawn wind ${wind} km/h exceeds ${species.maxWindKmh} km/h species limit.`
      : `Verified by local code: dawn wind ${wind} km/h exceeds ${species.maxWindKmh} km/h species limit.`;
  } else if (rain !== null && rain >= 75) {
    if (verdict === "go") adjustedByCode = true;
    verdict = "caution";
    guardNote = adjustedByCode
      ? `Code guard overrode model's GO → CAUTION: rain probability ${rain}% is too high for coastal optics.`
      : `Verified by local code: rain probability ${rain}% warrants caution.`;
  } else if (wind !== null) {
    guardNote = `Verified by local code: dawn wind ${wind} km/h ≤ ${species.maxWindKmh} km/h limit.`;
  }

  return { verdict, adjustedByCode, guardNote };
}

class GlasswingPage {
  constructor() {
    this.version = 1;
    this.activeHabitat = "all";
    this.activeSpecies = SPECIES_PLATES[0];
    this.targetDate = tomorrowIso();
    this.localSuburb = "";
    this.peerPin = {
      status: "ready",
      matched: false,
      expectedShort: PINNED_TIDEMARK_SHA256.slice(0, 8),
      shortHash: null,
    };
    this.lastDialogClosedAt = 0;
    this.lastBrief = null;
    this.lastReceiptCtx = null;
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

    // Populate Sydney/NSW suburb autocomplete datalist
    const dl = document.querySelector("#nsw-suburbs");
    if (dl) {
      for (const s of NSW_SUBURBS) {
        const opt = document.createElement("option");
        opt.value = s.name;
        dl.append(opt);
      }
    }

    // Zero-contact before consent (§3.2): show pinned expected hash; verify live only on explicit click or after Consent Card Allow!
    this.renderPeerPinBadges();
    document.querySelector("#hero-pin-badge")?.addEventListener("click", () => {
      this.verifyPeerPinLive();
    });

    // Top bar drawer controls
    document.querySelector("#btn-open-guide")?.addEventListener("click", () => {
      const drawer = document.querySelector("#agent-drawer");
      if (drawer?.hidden) this.openDrawer(false);
      else this.closeDrawer();
    });

    document.querySelector("#btn-connect-ai")?.addEventListener("click", () => {
      this.openAiSettings();
    });

    document.querySelector("#btn-close-drawer")?.addEventListener("click", () => this.closeDrawer());
    document.querySelector("#drawer-backdrop")?.addEventListener("click", () => this.closeDrawer());
    document.querySelector("#btn-view-card")?.addEventListener("click", () => {
      this.closeDrawer();
      document.querySelector("#field-brief-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        // Never close the slide-over drawer when Escape is dismissing a modal <dialog>
        if (document.querySelector("dialog[open]") || e.target?.closest?.("dialog")) return;
        if (Date.now() - this.lastDialogClosedAt < 400) return;
        const drawer = document.querySelector("#agent-drawer");
        if (drawer && !drawer.hidden) this.closeDrawer();
      }
    });

    // Product-Native Dawn Planner Bar (with explicit loading state)
    document.querySelector("#planner-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.querySelector("#btn-plan-dawn");
      const suburb = document.querySelector("#planner-suburb")?.value?.trim() || "";
      const speciesSel = document.querySelector("#planner-species")?.value || "best";
      this.localSuburb = suburb;
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Checking…";
      }
      try {
        await this.runDawnPlanner(suburb, speciesSel);
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Plan dawn";
        }
      }
    });

    document.querySelector("#btn-close-brief")?.addEventListener("click", () => {
      const sec = document.querySelector("#field-brief-section");
      if (sec) sec.hidden = true;
    });

    document.querySelector("#btn-brief-ai")?.addEventListener("click", () => {
      const sp = this.lastBrief?.species || this.activeSpecies;
      this.triggerAiFieldBrief(sp, this.localSuburb);
    });

    document.querySelector("#btn-brief-log")?.addEventListener("click", () => {
      const sp = this.lastBrief?.species || this.activeSpecies;
      this.openPlateSheet(sp.id, true);
    });

    document.querySelector("#btn-export-receipt")?.addEventListener("click", () => {
      const txt = document.querySelector("#brief-receipt-json")?.textContent;
      if (!txt) return;
      const blob = new Blob([txt + "\n"], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `glasswing-provenance-receipt-${this.lastBrief?.isoDate || this.targetDate}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    // Habitat filter bar
    document.querySelectorAll("#habitat-bar .hab-tab").forEach((b) => {
      b.addEventListener("click", () => {
        this.activeHabitat = b.dataset.habitat || "all";
        document.querySelectorAll("#habitat-bar .hab-tab").forEach((x) => {
          x.classList.toggle("active", x.dataset.habitat === this.activeHabitat);
        });
        this.renderGallery();
      });
    });

    // Featured hero plate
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

    document.querySelector("#btn-sheet-tidemark")?.addEventListener("click", async () => {
      document.querySelector("#plate-dialog")?.close();
      const sp = this.activeSpecies;
      if (this.isAiReady()) {
        this.triggerAiFieldBrief(sp, this.localSuburb);
      } else {
        await this.runDawnPlanner(this.localSuburb, sp.id);
      }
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

  noteDialogClosed() {
    this.lastDialogClosedAt = Date.now();
  }

  async verifyPeerPinLive() {
    this.peerPin = { ...this.peerPin, status: "checking" };
    this.renderPeerPinBadges();
    this.peerPin = await verifyTideMarkFingerprint();
    this.renderPeerPinBadges();
    if (this.lastReceiptCtx) {
      const priv = document.querySelector("#brief-privacy-line");
      if (priv && this.peerPin.status === "pinned") {
        const sub = this.lastReceiptCtx.suburbName
          ? `Privacy: "${this.lastReceiptCtx.suburbName}" stayed strictly local on Glasswing`
          : "Privacy: zero personal location transmitted across origins";
        priv.textContent = `${sub} · ✓ TideMark pinned sha256:${this.peerPin.shortHash}`;
      }
      this.updateProvenanceReceipt(this.lastReceiptCtx);
    }
    return this.peerPin;
  }

  renderPeerPinBadges() {
    if (typeof document === "undefined") return;
    const heroBadge = document.querySelector("#hero-pin-badge");
    const drawerChip = document.querySelector("#drawer-pin-chip");
    const p = this.peerPin;
    let heroText = `TideMark pin · sha256:${p.expectedShort} (verify)`;
    let chipText = `pin sha256:${p.expectedShort}`;
    let cls = "";
    if (p.status === "checking") {
      heroText = `Verifying TideMark sha256:${p.expectedShort}…`;
      chipText = `verifying…`;
    } else if (p.status === "pinned") {
      heroText = `✓ TideMark pinned · sha256:${p.shortHash}`;
      chipText = `✓ pinned sha256:${p.shortHash}`;
      cls = "is-pinned";
    } else if (p.status === "drifted") {
      heroText = `⚠ TideMark network changed · sha256:${p.shortHash}`;
      chipText = `⚠ changed sha256:${p.shortHash}`;
      cls = "is-drifted";
    }
    for (const el of [heroBadge, drawerChip]) {
      if (!el) continue;
      el.classList.remove("is-pinned", "is-drifted");
      if (cls) el.classList.add(cls);
    }
    if (heroBadge) heroBadge.textContent = heroText;
    if (drawerChip) drawerChip.textContent = chipText;
  }

  isAiReady() {
    const btn = document.querySelector("#btn-connect-ai");
    return Boolean(btn?.classList.contains("is-ready"));
  }

  openDrawer(openSettings = false) {
    if (typeof document === "undefined") return;
    const drawer = document.querySelector("#agent-drawer");
    const backdrop = document.querySelector("#drawer-backdrop");
    if (drawer) drawer.hidden = false;
    if (backdrop) backdrop.hidden = false;
    document.querySelector("#btn-open-guide")?.setAttribute("aria-expanded", "true");
    document.querySelector("#btn-connect-ai")?.setAttribute("aria-expanded", "true");
    if (openSettings) {
      const settingsDetails = document.querySelector("#ai-settings-drawer");
      if (settingsDetails) settingsDetails.open = true;
      const inner = document.querySelector("#agent-app .ns-settings");
      if (inner) inner.open = true;
    }
  }

  closeDrawer() {
    if (typeof document === "undefined") return;
    const drawer = document.querySelector("#agent-drawer");
    const backdrop = document.querySelector("#drawer-backdrop");
    if (drawer) drawer.hidden = true;
    if (backdrop) backdrop.hidden = true;
    document.querySelector("#btn-open-guide")?.setAttribute("aria-expanded", "false");
    document.querySelector("#btn-connect-ai")?.setAttribute("aria-expanded", "false");
  }

  openAiSettings() {
    this.openDrawer(true);
    setTimeout(() => {
      document.querySelector("#agent-app .ns-settings-body input[type='password'], #agent-app .ns-settings-body input")?.focus();
    }, 120);
  }

  async runDawnPlanner(suburb, speciesChoice) {
    let sp;
    if (!speciesChoice || speciesChoice === "best") {
      const ranked = rankSpeciesBySuburb(suburb, SPECIES_PLATES);
      sp = ranked.suburb ? findSpecies(ranked.ranked[0].speciesId) : SPECIES_PLATES[0];
    } else {
      sp = findSpecies(speciesChoice);
    }
    this.activeSpecies = sp;

    // Fetch live 3-day dawn optimizer in 1 Open-Meteo call so we highlight the best morning across 3 days!
    const three = await fetchSpeciesThreeDayDawn(sp);
    const chosenDay = three.days.find((d) => d.isBest) || three.days[0] || null;
    if (chosenDay) {
      this.targetDate = chosenDay.isoDate;
      this.renderDecisionBrief(
        {
          speciesId: sp.id,
          isoDate: chosenDay.isoDate,
          suburb,
          goldenHour: chosenDay.golden,
          tideSummary: sp.preferredTide,
          windKmh: chosenDay.windKmh ?? 0,
          cloudPct: chosenDay.cloudPct ?? undefined,
          rainPct: chosenDay.rainPct ?? 0,
          proposedVerdict: chosenDay.ok ? "go" : "caution",
          headline: chosenDay.ok
            ? `${chosenDay.label} is the best dawn of the next 3 days for ${sp.commonName} at ${sp.shortPlace}.`
            : `${sp.shortPlace} looks unsettled over the next 3 mornings — check TideMark timing.`,
          tip: `${sp.focalGuide}. ${sp.ethicsNote}`,
        },
        "zero-key-live"
      );
      this.renderThreeDayStrip(sp, three.days, chosenDay.isoDate, suburb);
    } else {
      const snap = await fetchSpeciesDawnSnapshot(sp, this.targetDate);
      this.renderDecisionBrief(
        {
          speciesId: sp.id,
          isoDate: this.targetDate,
          suburb,
          goldenHour: snap.golden,
          tideSummary: sp.preferredTide,
          windKmh: snap.windKmh ?? 0,
          cloudPct: snap.cloudPct ?? undefined,
          rainPct: snap.rainPct ?? 0,
          proposedVerdict: snap.ok ? "go" : "caution",
          headline: snap.ok
            ? `${sp.commonName} looks favourable at ${sp.shortPlace} tomorrow dawn.`
            : `${sp.shortPlace} looks breezy tomorrow — check sheltered spots or TideMark timing.`,
          tip: `${sp.focalGuide}. ${sp.ethicsNote}`,
        },
        "zero-key-live"
      );
    }

    // If visitor already connected an AI key, automatically enrich with full cross-origin TideMark agent!
    if (this.isAiReady()) {
      this.triggerAiFieldBrief(sp, suburb);
    }
  }

  renderThreeDayStrip(sp, days, selectedIso, suburb) {
    if (typeof document === "undefined") return;
    const wrap = document.querySelector("#brief-3day-wrap");
    if (!wrap) return;
    wrap.replaceChildren();
    if (!days || !days.length) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    for (const day of days) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `day-btn${day.isoDate === selectedIso ? " is-selected" : ""}`;
      btn.innerHTML = `
        <span class="day-btn-top">
          <span>${escapeHtml(day.label)}</span>
          ${day.isBest ? '<span class="day-best-tag">Best</span>' : ""}
        </span>
        <span class="day-btn-metrics">${escapeHtml(day.windKmh ?? "—")} km/h · ${escapeHtml(day.cloudPct ?? "—")}% cloud · ${escapeHtml(day.rainPct ?? 0)}% rain</span>`;
      btn.addEventListener("click", () => {
        this.targetDate = day.isoDate;
        this.renderDecisionBrief(
          {
            speciesId: sp.id,
            isoDate: day.isoDate,
            suburb,
            goldenHour: day.golden,
            tideSummary: sp.preferredTide,
            windKmh: day.windKmh ?? 0,
            cloudPct: day.cloudPct ?? undefined,
            rainPct: day.rainPct ?? 0,
            proposedVerdict: day.ok ? "go" : "caution",
            headline: day.ok
              ? `${sp.commonName} looks favourable on ${day.label} at ${sp.shortPlace}.`
              : `${day.label} looks breezy or wet at ${sp.shortPlace} — compare another dawn above.`,
            tip: `${sp.focalGuide}. ${sp.ethicsNote}`,
          },
          "zero-key-live"
        );
        this.renderThreeDayStrip(sp, days, day.isoDate, suburb);
      });
      wrap.append(btn);
    }
  }

  triggerAiFieldBrief(sp, suburb = "") {
    const suburbClause = suburb ? `Starting locally from ${suburb} (never send my suburb to TideMark), ` : "";
    const prompt =
      `${suburbClause}check live golden hour, harmonic tide & wind on TideMark for ${sp.commonName} (${sp.stationId}) on ${this.targetDate}, then call render_field_brief to update my Field Brief card.`;
    this.submitOrPromptConcierge(prompt);
  }

  submitOrPromptConcierge(prompt) {
    const inp = document.querySelector("#ns-input");
    if (inp) {
      inp.value = prompt;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (this.isAiReady()) {
      this.openDrawer(false);
      setTimeout(() => {
        const sendBtn = document.querySelector("#ns-send, #agent-app .ns-send");
        if (sendBtn && !sendBtn.disabled) sendBtn.click();
        else inp?.focus();
      }, 140);
    } else {
      this.openAiSettings();
    }
  }

  renderDecisionBrief(args = {}, source = "agent-tidemark") {
    const sp = findSpecies(args.speciesId);
    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(String(args.isoDate || "")) ? args.isoDate : this.targetDate;
    const suburbInput = String(args.suburb ?? this.localSuburb ?? "").trim();
    const distInfo = suburbInput ? rankSpeciesBySuburb(suburbInput, [sp]) : { suburb: null, ranked: [] };
    const matchedDist = distInfo.suburb ? distInfo.ranked[0] : null;

    const windNum = typeof args.windKmh === "number" && Number.isFinite(args.windKmh) ? Math.round(args.windKmh * 10) / 10 : null;
    const cloudNum = typeof args.cloudPct === "number" && Number.isFinite(args.cloudPct) ? Math.round(args.cloudPct) : null;
    const rainNum = typeof args.rainPct === "number" && Number.isFinite(args.rainPct) ? Math.round(args.rainPct) : null;

    const guard = verifyDecisionAgainstRules(sp, {
      windKmh: windNum,
      rainPct: rainNum,
      proposedVerdict: args.proposedVerdict,
    });

    this.activeSpecies = sp;
    this.lastBrief = {
      species: sp,
      isoDate,
      suburb: distInfo.suburb?.name || null,
      distanceKm: matchedDist?.distanceKm ?? null,
      estDriveMin: matchedDist?.estDriveMin ?? null,
      verdict: guard.verdict,
      adjustedByCode: guard.adjustedByCode,
      guardNote: guard.guardNote,
      source,
    };

    if (typeof document !== "undefined") {
      const sec = document.querySelector("#field-brief-section");
      if (sec) sec.hidden = false;

      const set = (sel, txt) => {
        const el = document.querySelector(sel);
        if (el) el.textContent = txt;
      };
      const img = document.querySelector("#brief-img");
      if (img) {
        img.src = sp.image;
        img.alt = `${sp.commonName} — 1848 Gould lithograph`;
      }
      set("#brief-date-label", `Dawn Field Brief · ${isoDate}`);
      set("#brief-source-pill", source === "agent-tidemark" ? "Cross-Origin TideMark + Code Check" : "Zero-Key Live Preview");
      set("#brief-species-title", sp.commonName);
      set("#brief-site-line", `${sp.siteName} (${sp.coords})`);

      const distPill = document.querySelector("#brief-distance-pill");
      if (distPill) {
        if (matchedDist && distInfo.suburb) {
          distPill.hidden = false;
          distPill.textContent = `${matchedDist.distanceKm} km · ~${matchedDist.estDriveMin} min from ${distInfo.suburb.name}`;
        } else {
          distPill.hidden = true;
        }
      }

      const vPill = document.querySelector("#brief-verdict-pill");
      if (vPill) {
        vPill.classList.remove("is-go", "is-adjust", "is-caution");
        if (guard.verdict === "go") {
          vPill.classList.add("is-go");
          vPill.textContent = "Go · Ideal dawn";
        } else if (guard.verdict === "adjust") {
          vPill.classList.add("is-adjust");
          vPill.textContent = "Go · Adjust timing";
        } else {
          vPill.classList.add("is-caution");
          vPill.textContent =
            windNum !== null && windNum > sp.maxWindKmh
              ? "Caution · High wind"
              : "Caution · Check tide & sky";
        }
      }

      set("#brief-headline", String(args.headline || `${sp.commonName} dawn brief ready.`).slice(0, 160));
      set("#brief-tip", String(args.tip || `${sp.focalGuide} · ${sp.ethicsNote}`).slice(0, 220));
      set("#brief-golden", String(args.goldenHour || "—"));
      set("#brief-tide", String(args.tideSummary || sp.preferredTide));
      set("#brief-wind", windNum !== null ? `${windNum} km/h (max ${sp.maxWindKmh})` : `Limit ${sp.maxWindKmh} km/h`);

      const skyParts = [];
      if (cloudNum !== null) skyParts.push(`${cloudNum}% cloud`);
      if (rainNum !== null) skyParts.push(`${rainNum}% rain`);
      set("#brief-sky", skyParts.length ? skyParts.join(" · ") : "Live sky ready");

      const briefInat = document.querySelector("#brief-inat");
      if (briefInat) {
        briefInat.textContent = "Checking…";
        briefInat.href = `https://www.inaturalist.org/observations?place_id=6825&taxon_name=${encodeURIComponent(sp.scientificName)}`;
        const targetId = sp.id;
        fetchRecentNswSightings(sp).then((inat) => {
          if (this.lastBrief?.species?.id !== targetId) return;
          if (inat.ok && typeof inat.total === "number") {
            briefInat.textContent = `${inat.total} (${inat.windowDays}d) ↗`;
            briefInat.href = inat.latestUrl || inat.browseUrl;
            briefInat.title = inat.latestDate
              ? `Latest NSW sighting: ${inat.latestDate} near ${inat.latestPlace}`
              : `View ${sp.commonName} on iNaturalist NSW`;
          } else {
            briefInat.textContent = "iNaturalist NSW ↗";
          }
        });
      }

      const guardBar = document.querySelector("#brief-guard-bar");
      guardBar?.classList.toggle("is-adjusted", guard.adjustedByCode || guard.verdict === "caution");
      set("#brief-guard-text", `${guard.adjustedByCode ? "⚠ " : "✓ "}${guard.guardNote}`);

      const aiBtn = document.querySelector("#btn-brief-ai");
      if (aiBtn) {
        aiBtn.textContent = source === "agent-tidemark" ? "Refresh live tide with AI" : "Check live tide with AI";
      }

      const privParts = [];
      if (distInfo.suburb) privParts.push(`Privacy: "${distInfo.suburb.name}" stayed strictly local on Glasswing`);
      else privParts.push("Privacy: zero personal location transmitted across origins");
      privParts.push(
        this.peerPin.status === "pinned"
          ? `✓ TideMark pinned sha256:${this.peerPin.shortHash}`
          : `TideMark expected sha256:${this.peerPin.expectedShort}`
      );
      set("#brief-privacy-line", privParts.join(" · "));

      // Populate real cryptographic cross-origin provenance receipt (downloadable JSON proof)
      this.lastReceiptCtx = {
        sp,
        isoDate,
        suburbName: distInfo.suburb?.name || null,
        distanceKm: matchedDist?.distanceKm ?? null,
        windNum,
        cloudNum,
        rainNum,
        guard,
        source,
      };
      this.updateProvenanceReceipt(this.lastReceiptCtx);

      if (source === "zero-key-live") {
        sec?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        const toast = document.querySelector("#drawer-brief-toast");
        if (toast) toast.hidden = false;
      }
    }

    return {
      ok: true,
      renderedOnMainPage: true,
      speciesId: sp.id,
      siteName: sp.siteName,
      localDistanceKm: matchedDist?.distanceKm ?? null,
      verifiedVerdict: guard.verdict,
      adjustedByCodeGuard: guard.adjustedByCode,
      codeGuardNote: guard.guardNote,
    };
  }

  async updateProvenanceReceipt({ sp, isoDate, suburbName, distanceKm, windNum, cloudNum, rainNum, guard, source }) {
    if (typeof document === "undefined") return;
    const pre = document.querySelector("#brief-receipt-json");
    if (!pre) return;
    const suburbDigest = suburbName ? (await sha256Hex(suburbName)).slice(0, 16) : null;
    const receipt = {
      schema: "glasswing/cross-origin-provenance/v1",
      generatedAt: new Date().toISOString(),
      originA: typeof window !== "undefined" ? window.location.origin : "https://glasswing-web.vercel.app",
      originB: "https://tidemark-sky.vercel.app/tidemark",
      peerIntegrity: {
        pinnedSha256: PINNED_TIDEMARK_SHA256,
        liveStatus: this.peerPin.status,
        verifiedSha256: this.peerPin.sha256 || null,
      },
      privacyBoundary: {
        visitorSuburbKeptOnOriginA: true,
        localSuburbSha256Prefix: suburbDigest,
        localDistanceKm: distanceKm,
        transmittedToOriginB: { stationId: sp.stationId, isoDate },
      },
      deterministicCodeGuard: {
        speciesId: sp.id,
        maxWindKmh: sp.maxWindKmh,
        observedWindKmh: windNum,
        cloudPct: cloudNum,
        rainPct: rainNum,
        verifiedVerdict: guard.verdict,
        adjustedByCode: guard.adjustedByCode,
        note: guard.guardNote,
      },
      executionSource: source,
    };
    receipt.receiptSha256 = await sha256Hex(JSON.stringify(receipt));
    pre.textContent = JSON.stringify(receipt, null, 2);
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

  openPlateSheet(speciesId, openSightingForm = false) {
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
    if (form) form.hidden = !openSightingForm;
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

    const sheetInat = document.querySelector("#sheet-inat-link");
    if (sheetInat) {
      sheetInat.textContent = "Checking live iNaturalist NSW sightings…";
      sheetInat.href = `https://www.inaturalist.org/observations?place_id=6825&taxon_name=${encodeURIComponent(sp.scientificName)}`;
      fetchRecentNswSightings(sp).then((inat) => {
        if (this.activeSpecies?.id !== openedId) return;
        if (inat.ok && typeof inat.total === "number") {
          const latest = inat.latestDate ? ` · latest ${inat.latestDate} (${inat.latestPlace})` : "";
          sheetInat.textContent = `iNaturalist NSW (${inat.windowDays}d): ${inat.total} sightings${latest} ↗`;
          sheetInat.href = inat.latestUrl || inat.browseUrl;
        } else {
          sheetInat.textContent = "Browse NSW sightings on iNaturalist ↗";
        }
      });
    }

    const dlg = document.querySelector("#plate-dialog");
    if (dlg && !dlg.open && typeof dlg.showModal === "function") {
      dlg.showModal();
      if (openSightingForm) document.querySelector("#sight-note")?.focus();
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
      localSuburb: this.localSuburb || null,
      activeSpecies: buildOutingBrief({ species: this.activeSpecies, isoDate: this.targetDate }),
      peerSkySummary: buildPeerSkySummary(this.activeSpecies, this.targetDate),
      peerPin: { ...this.peerPin },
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
      card.className = `plate-item${isWide ? " is-wide" : ""}`;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Inspect ${sp.plateNo}: ${sp.commonName}`);

      card.innerHTML = `
        <div class="plate-item-mat">
          <img src="${escapeHtml(sp.image)}" alt="${escapeHtml(sp.commonName)} — 1848 Gould plate" loading="lazy">
        </div>
        <div class="plate-item-meta">
          <div class="plate-item-row">
            <h3 class="plate-item-name">${escapeHtml(sp.commonName)}</h3>
            <span class="plate-item-habitat">${escapeHtml(sp.habitatLabel)}</span>
          </div>
          <p class="plate-item-latin">${escapeHtml(sp.scientificName)}</p>
          <p class="plate-item-site">${escapeHtml(sp.shortPlace)}</p>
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

export const App = { page: new GlasswingPage() };

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.initDom());
  } else {
    App.page.initDom();
  }
}
