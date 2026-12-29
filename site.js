// Mounts Open Agentic Web browser runtime inside Glasswing's right Slide-Over Drawer
// with visible Cross-Origin TideMark Trace, SHA-256 Peer Pinning, and native confirmation dialog.
import { App } from "./script.js";
import { ChatFollow } from "./chat-follow.js";

export class AssistantMount {
  static GREETING =
    "Use the Dawn Planner on the page or ask here — I rank Sydney distances locally (zero PII sent out), check live light, tide & wind on TideMark after your approval, and render a code-verified Field Brief card directly on Glasswing.";

  static DIALOGS = {
    seal_field_log: {
      title: "Record this verified field sighting?",
      sentence: "This saves a timestamped SHA-256 citizen-science sighting entry to your journal (exportable as eBird CSV).",
      confirm: "Save sighting",
      decline: "Cancel",
    },
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      ChatFollow.start(document.querySelector("#agent-app"));
      const syncConnectButton = () => {
        const needsKey = AssistantMount.needsKey(booted.engine);
        const btn = document.querySelector("#btn-connect-ai");
        const lbl = document.querySelector("#btn-connect-label");
        if (btn) btn.classList.toggle("is-ready", !needsKey);
        if (lbl) lbl.textContent = needsKey ? "Connect AI" : "AI Ready";
        if (!needsKey) {
          const drawer = document.querySelector("#ai-settings-drawer");
          if (drawer) drawer.open = false;
        }
        if (status) {
          status.textContent = needsKey
            ? "Connect an AI key in AI model settings to chat."
            : "Connected · TideMark observatory linked";
        }
      };
      syncConnectButton();
      const appEl = document.querySelector("#agent-app");
      if (appEl && typeof MutationObserver !== "undefined") {
        new MutationObserver(syncConnectButton).observe(appEl, { childList: true, subtree: true, characterData: true });
      }
      if (!AssistantMount.needsKey(booted.engine)) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      if (status) status.textContent = "Runtime offline";
      console.error("Glasswing assistant startup failed", error);
      return null;
    }
  }

  static needsKey(engine) {
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  static async review(items) {
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`"${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) throw new Error(content.refusal);
      const ok = await new Promise(AssistantMount.openDialog.bind(null, content));
      AssistantMount.keepFocusInChat();
      return ok;
    }
    const ok = await AssistantMount.defaultReview(items);
    AssistantMount.keepFocusInChat();
    return ok;
  }

  static async consent(info) {
    // Ensure slide-over drawer is visible so the visitor always sees the Consent Card!
    App.page.openDrawer(false);
    const host = info?.host || info?.origin || "tidemark-sky.vercel.app";
    App.page.logCrossOriginTrace(`Consent requested → ${host}`, "idle");

    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;

    const allowed = decision === true || decision === "allow" || decision === "always";
    if (allowed) {
      App.page.verifyPeerPinLive();
    }
    App.page.logCrossOriginTrace(
      allowed ? `Allowed → ${host} (live sky & tide fetched)` : `Declined → ${host} (nothing sent)`,
      allowed ? "allowed" : "declined"
    );

    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) return;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) return;
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    const check = item.action === "seal_field_log" ? App.page.checkSealFieldLog(item.arguments) : { ok: true };
    if (!check.ok) return { refusal: check.reason };
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: {
        Species: `${check.species.commonName} (${check.species.scientificName})`,
        Site: check.species.siteName,
        Entry: check.observationType,
        Count: String(check.count),
        Date: check.isoDate,
        Note: check.note,
        Version: `v${check.expectedVersion}`,
      },
      exact: `${item.action} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    const h = document.createElement("h2");
    h.textContent = content.title;
    const p = document.createElement("p");
    p.textContent = content.sentence;
    dialog.append(h, p);

    const dl = document.createElement("dl");
    for (const [k, v] of Object.entries(content.details || {})) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = String(v);
      dl.append(dt, dd);
    }
    dialog.append(dl);

    const exact = document.createElement("details");
    const sum = document.createElement("summary");
    sum.textContent = "Technical details";
    const pre = document.createElement("pre");
    pre.textContent = content.exact;
    exact.append(sum, pre);

    const okBtn = document.createElement("button");
    okBtn.textContent = content.confirm;
    okBtn.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const noBtn = document.createElement("button");
    noBtn.className = "assistant-decline";
    noBtn.textContent = content.decline;
    noBtn.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", () => {
      App.page.noteDialogClosed();
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });
    dialog.append(exact, okBtn, noBtn);
    document.body.append(dialog);
    dialog.showModal();
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
