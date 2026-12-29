// Read-only, SSRF-guarded documentation HTML fetcher for Glasswing (Vercel Serverless Function).
// Strips scripts/event handlers for safe sandboxed iframe preview while preserving real CSS & layout.

const MAX_BYTES = 420_000;

function isPrivateHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (!h || h === "localhost" || h === "::1" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^0\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  if (/^(fc|fd|fe80):/i.test(h)) return true;
  return false;
}

function decodeEntities(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html) {
  return decodeEntities(
    String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function sanitizeHtmlForPreview(rawHtml) {
  return String(rawHtml || "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, "")
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object\b[\s\S]*?<\/object>/gi, "")
    .replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

async function fetchCapped(url, timeoutMs = 6800) {
  const res = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; Glasswing-Audit/1.0; +https://glasswing-web.vercel.app)",
      Accept: "text/html,text/plain,application/json;q=0.9,*/*;q=0.8",
    },
  });
  if (!res.ok) return { ok: false, status: res.status, finalUrl: res.url, text: "" };
  const reader = res.body?.getReader();
  if (!reader) return { ok: true, status: res.status, finalUrl: res.url, text: (await res.text()).slice(0, MAX_BYTES) };
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    chunks.push(value);
    if (total >= MAX_BYTES) {
      try { await reader.cancel(); } catch {}
      break;
    }
  }
  const buf = Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, MAX_BYTES);
  return { ok: true, status: res.status, finalUrl: res.url, text: buf.toString("utf8") };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");

  const rawUrl = String(req.query?.url || "").trim();
  if (!rawUrl) return res.status(400).json({ ok: false, reason: "Missing ?url= parameter." });

  let parsed;
  try {
    parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
  } catch {
    return res.status(400).json({ ok: false, reason: "Invalid URL." });
  }
  if (!["http:", "https:"].includes(parsed.protocol) || isPrivateHost(parsed.hostname)) {
    return res.status(400).json({ ok: false, reason: "Only public HTTP(S) documentation URLs are allowed." });
  }

  try {
    const origin = parsed.origin;
    const [pageRes, llmsRes, robotsRes] = await Promise.all([
      fetchCapped(parsed.href, 6800),
      fetchCapped(`${origin}/llms.txt`, 2800).catch(() => ({ ok: false, text: "" })),
      fetchCapped(`${origin}/robots.txt`, 2800).catch(() => ({ ok: false, text: "" })),
    ]);

    if (!pageRes.ok) {
      return res.status(502).json({ ok: false, reason: `Target returned HTTP ${pageRes.status}.` });
    }

    let raw = pageRes.text;
    let finalUrl = pageRes.finalUrl || parsed.href;
    // Follow a single public <meta http-equiv="refresh"> redirect (common on MkDocs/FastAPI legacy routes)
    const metaRefresh = raw.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["']?\d+\s*;\s*url=([^"'>\s]+)["']?/i);
    if (metaRefresh && raw.length < 4000) {
      try {
        const nextUrl = new URL(metaRefresh[1], finalUrl);
        if (["http:", "https:"].includes(nextUrl.protocol) && !isPrivateHost(nextUrl.hostname)) {
          const hop = await fetchCapped(nextUrl.href, 6000);
          if (hop.ok && hop.text) {
            raw = hop.text;
            finalUrl = hop.finalUrl || nextUrl.href;
          }
        }
      } catch {}
    }
    const cleanHtml = sanitizeHtmlForPreview(raw);

    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? stripTags(titleMatch[1]) : parsed.hostname;
    const h1Match = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const h1 = h1Match ? stripTags(h1Match[1]) : title;

    const codeBlocks = [];
    const preRe = /<pre\b[^>]*>([\s\S]*?)<\/pre>/gi;
    let pm;
    while ((pm = preRe.exec(raw)) !== null && codeBlocks.length < 8) {
      const txt = stripTags(pm[1]);
      if (txt.length >= 8) codeBlocks.push(txt.slice(0, 600));
    }

    const allCode = codeBlocks.join("\n");
    const plain = stripTags(raw);
    const versionMatch = (title + " " + h1 + " " + plain.slice(0, 2000)).match(/\bv?\d+\.\d+(?:\.\d+)?\b/i);
    const hasInstallCmd = /(pip install|uv add|npm install|pnpm add|bun add|cargo add|go get)/i.test(allCode || plain.slice(0, 4000));
    const hasRunnableImports = /(?:from\s+\w+\s+import|import\s+\{?[\w,\s]+\}?\s+from|@import\s+["'])/i.test(allCode);
    const hasTablesOrTypes = /<table\b/i.test(raw) || /\b(?:str|int|float|bool|ConfigDict|Response|Promise<|interface\s+\w+)\b/.test(allCode);
    const hasJsonLd = /type=["']application\/ld\+json["']/i.test(raw);
    const hasAgentManifest = /rel=["']agent-manifest["']|agent-manifest\.json/i.test(raw);
    const hasLlmsTxt = Boolean(llmsRes.ok && llmsRes.text.trim().length > 20 && !/<html/i.test(llmsRes.text.slice(0, 200)));
    const blocksAiBots = /User-agent:\s*(GPTBot|ClaudeBot|PerplexityBot)[\s\S]{0,120}Disallow:\s*\/\s*$/im.test(robotsRes.text || "");

    const domain = new URL(finalUrl).hostname.replace(/^www\./, "");
    const projectName = title.split(/[|\-–—:]/)[0].trim().slice(0, 36) || domain.split(".")[0];

    return res.status(200).json({
      ok: true,
      url: finalUrl,
      domain,
      projectName,
      title,
      h1,
      versionAnchor: versionMatch ? versionMatch[0] : null,
      codeBlockCount: codeBlocks.length,
      sampleCode: codeBlocks[0] || "",
      hasInstallCmd,
      hasRunnableImports,
      hasTablesOrTypes,
      hasJsonLd,
      hasLlmsTxt,
      blocksAiBots,
      hasAgentManifest,
      cleanHtml,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      reason: `Fetch failed for ${parsed.hostname}: ${err?.name === "TimeoutError" ? "timeout" : err?.message || "network error"}.`,
    });
  }
}
