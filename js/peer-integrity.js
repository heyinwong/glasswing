// Cryptographic Peer Integrity Pinning (inspired by Open Agentic Web peer-pinning patterns).
// Fetches TideMark's published tidemark.network.json via CORS and verifies its SHA-256 hash in the browser
// so visitors immediately know whether the peer agent's instructions match the pinned fingerprint.

export const TIDEMARK_NETWORK_URL = "https://tidemark-sky.vercel.app/tidemark.network.json";
export const PINNED_TIDEMARK_SHA256 =
  "5ade5a8d2ff4941fc89c3006756d606d641e36e5c1e5208b3845dfdff7c92069";

export async function sha256BytesHex(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyTideMarkFingerprint(
  url = TIDEMARK_NETWORK_URL,
  expectedHash = PINNED_TIDEMARK_SHA256
) {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = await res.arrayBuffer();
    const sha256 = await sha256BytesHex(bytes);
    const matched = sha256 === expectedHash;
    return {
      status: matched ? "pinned" : "drifted",
      matched,
      sha256,
      shortHash: sha256.slice(0, 8),
      expectedShort: expectedHash.slice(0, 8),
      url,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      status: "offline",
      matched: false,
      sha256: null,
      shortHash: null,
      expectedShort: expectedHash.slice(0, 8),
      url,
      error: String(err?.message || err),
      checkedAt: new Date().toISOString(),
    };
  }
}
