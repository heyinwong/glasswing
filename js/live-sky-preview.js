// Lightweight browser helper for Glasswing plate sheets:
// Computes NOAA dawn golden hour + fetches live zero-key Open-Meteo wind/cloud for a species' NSW station.

const STATION_COORDS = {
  "fort-denison": { lat: -33.8554, lon: 151.2256 },
  "bicentennial-mangroves": { lat: -33.8428, lon: 151.0778 },
  "kurnell-headland": { lat: -34.0022, lon: 151.2248 },
  "narrabeen-lagoon": { lat: -33.7145, lon: 151.2912 },
  "manly-cove": { lat: -33.8007, lon: 151.2845 },
  "royal-national-park": { lat: -34.1375, lon: 151.1165 },
  "hunter-wetlands": { lat: -32.8732, lon: 151.7204 },
  "jervis-bay": { lat: -35.0622, lon: 150.7418 },
};

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

function fmtMin(m) {
  if (!Number.isFinite(m)) return "—";
  const w = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(w / 60)).padStart(2, "0")}:${String(w % 60).padStart(2, "0")}`;
}

function solarAlt(lat, lon, doy, min, tz = 11) {
  const g = ((2 * Math.PI) / 365) * (doy - 1 + (min / 60 - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const ha = ((min + eq + 4 * lon - 60 * tz) / 4 - 180) * DEG;
  const sinA = Math.sin(lat * DEG) * Math.sin(decl) + Math.cos(lat * DEG) * Math.cos(decl) * Math.cos(ha);
  return Math.asin(Math.max(-1, Math.min(1, sinA))) * RAD;
}

function dawnGoldenWindow(lat, lon, isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const doy = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const cross = (deg) => {
    let prev = solarAlt(lat, lon, doy, 180);
    for (let t = 182; t <= 720; t += 2) {
      const cur = solarAlt(lat, lon, doy, t);
      if (prev < deg && cur >= deg) return t - 2 + ((deg - prev) / (cur - prev || 1)) * 2;
      prev = cur;
    }
    return null;
  };
  return `${fmtMin(cross(-4))}–${fmtMin(cross(6))}`;
}

export async function fetchSpeciesDawnSnapshot(species, isoDate) {
  const coords = STATION_COORDS[species.stationId] || STATION_COORDS["fort-denison"];
  const golden = dawnGoldenWindow(coords.lat, coords.lon, isoDate);
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
      `&hourly=cloud_cover,wind_speed_10m,temperature_2m&timezone=Australia%2FSydney&start_date=${isoDate}&end_date=${isoDate}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error("weather unavailable");
    const data = await res.json();
    const h = data.hourly || {};
    const wind = h.wind_speed_10m?.[6];
    const cloud = h.cloud_cover?.[6];
    const temp = h.temperature_2m?.[6];
    const windOk = wind == null || wind <= species.maxWindKmh;
    return {
      golden,
      live: true,
      windKmh: wind != null ? Math.round(wind) : null,
      cloudPct: cloud != null ? Math.round(cloud) : null,
      tempC: temp != null ? Math.round(temp) : null,
      verdict: windOk ? "Good dawn conditions" : `Breezy (above ${species.maxWindKmh} km/h limit)`,
      ok: windOk,
    };
  } catch {
    return { golden, live: false, windKmh: null, cloudPct: null, tempC: null, verdict: "Solar window ready", ok: true };
  }
}
