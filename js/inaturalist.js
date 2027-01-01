// Live zero-key CORS citizen-science biodiversity feed via iNaturalist public API v1.
// Fetches recent New South Wales (place_id=6825) verified sightings for each Gould species.

const NSW_PLACE_ID = 6825;
const CACHE = new Map();

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

function cleanPlace(placeGuess) {
  if (!placeGuess) return "NSW";
  // Strip Plus Codes like "GXJC+J4, " or postcode clutter cleanly
  const cleaned = String(placeGuess)
    .replace(/^[A-Z0-9]{4}\+[A-Z0-9]{2,3},?\s*/i, "")
    .replace(/,?\s*Australia\s*$/i, "")
    .replace(/,?\s*Australien\s*$/i, "")
    .replace(/,?\s*AU\s*$/i, "")
    .trim();
  const parts = cleaned.split(",").map((s) => s.trim()).filter(Boolean);
  return parts.slice(0, 2).join(", ") || "NSW";
}

async function queryWindow(scientificName, days) {
  const d1 = isoDaysAgo(days);
  const url =
    `https://api.inaturalist.org/v1/observations` +
    `?taxon_name=${encodeURIComponent(scientificName)}` +
    `&place_id=${NSW_PLACE_ID}` +
    `&d1=${d1}` +
    `&per_page=1&order_by=observed_on`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5500) });
  if (!res.ok) throw new Error(`iNaturalist HTTP ${res.status}`);
  const data = await res.json();
  const latest = data.results?.[0] || null;
  return {
    total: Number(data.total_results || 0),
    windowDays: days,
    latestDate: latest?.observed_on || null,
    latestPlace: latest ? cleanPlace(latest.place_guess) : null,
    latestUrl:
      latest?.uri ||
      `https://www.inaturalist.org/observations?place_id=${NSW_PLACE_ID}&taxon_name=${encodeURIComponent(scientificName)}`,
    browseUrl: `https://www.inaturalist.org/observations?place_id=${NSW_PLACE_ID}&taxon_name=${encodeURIComponent(scientificName)}`,
  };
}

export async function fetchRecentNswSightings(species) {
  if (!species?.scientificName) return { ok: false, total: 0, windowDays: 30 };
  const key = species.scientificName;
  if (CACHE.has(key)) return CACHE.get(key);

  try {
    let result = await queryWindow(species.scientificName, 30);
    if (result.total === 0) {
      result = await queryWindow(species.scientificName, 90);
    }
    const payload = {
      ok: true,
      source: "iNaturalist NSW",
      speciesId: species.id,
      commonName: species.commonName,
      scientificName: species.scientificName,
      ...result,
    };
    CACHE.set(key, payload);
    return payload;
  } catch (err) {
    return {
      ok: false,
      source: "iNaturalist NSW",
      speciesId: species.id,
      commonName: species.commonName,
      scientificName: species.scientificName,
      total: null,
      windowDays: 30,
      latestDate: null,
      latestPlace: null,
      browseUrl: `https://www.inaturalist.org/observations?place_id=${NSW_PLACE_ID}&taxon_name=${encodeURIComponent(species.scientificName)}`,
      error: String(err?.message || err),
    };
  }
}
