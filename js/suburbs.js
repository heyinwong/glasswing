// Local-only Sydney & NSW suburb coordinates for Zero-PII distance ranking.
// Suburb names stay strictly inside Origin A (Glasswing) and are NEVER sent across origins to TideMark.

export const NSW_SUBURBS = [
  { id: "wolli-creek", name: "Wolli Creek", lat: -33.9288, lon: 151.1544 },
  { id: "sydney-cbd", name: "Sydney CBD", lat: -33.8688, lon: 151.2093 },
  { id: "mascot", name: "Mascot", lat: -33.9267, lon: 151.1931 },
  { id: "newtown", name: "Newtown", lat: -33.8978, lon: 151.1786 },
  { id: "randwick", name: "Randwick", lat: -33.9145, lon: 151.2417 },
  { id: "bondi", name: "Bondi", lat: -33.8915, lon: 151.2767 },
  { id: "hurstville", name: "Hurstville", lat: -33.9675, lon: 151.1028 },
  { id: "cronulla", name: "Cronulla", lat: -34.0574, lon: 151.1522 },
  { id: "sutherland", name: "Sutherland", lat: -34.0315, lon: 151.0575 },
  { id: "burwood", name: "Burwood", lat: -33.8772, lon: 151.1042 },
  { id: "strathfield", name: "Strathfield", lat: -33.8797, lon: 151.0819 },
  { id: "rhodes", name: "Rhodes", lat: -33.8305, lon: 151.0868 },
  { id: "homebush", name: "Homebush", lat: -33.8659, lon: 151.0842 },
  { id: "parramatta", name: "Parramatta", lat: -33.8150, lon: 151.0011 },
  { id: "ryde", name: "Ryde", lat: -33.8153, lon: 151.1011 },
  { id: "north-sydney", name: "North Sydney", lat: -33.8390, lon: 151.2072 },
  { id: "chatswood", name: "Chatswood", lat: -33.7969, lon: 151.1831 },
  { id: "manly", name: "Manly", lat: -33.7971, lon: 151.2887 },
  { id: "dee-why", name: "Dee Why", lat: -33.7536, lon: 151.2880 },
  { id: "mona-vale", name: "Mona Vale", lat: -33.6775, lon: 151.3042 },
  { id: "hornsby", name: "Hornsby", lat: -33.7025, lon: 151.0994 },
  { id: "liverpool", name: "Liverpool", lat: -33.9200, lon: 150.9231 },
  { id: "penrith", name: "Penrith", lat: -33.7511, lon: 150.6942 },
  { id: "campbelltown", name: "Campbelltown", lat: -34.0650, lon: 150.8142 },
  { id: "wollongong", name: "Wollongong", lat: -34.4278, lon: 150.8931 },
  { id: "kiama", name: "Kiama", lat: -34.6708, lon: 150.8542 },
  { id: "nowra", name: "Nowra", lat: -34.8808, lon: 150.6003 },
  { id: "newcastle", name: "Newcastle", lat: -32.9283, lon: 151.7817 },
];

export function findSuburb(query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return null;
  return (
    NSW_SUBURBS.find((s) => s.name.toLowerCase() === q || s.id === q) ||
    NSW_SUBURBS.find((s) => s.name.toLowerCase().includes(q) || q.includes(s.name.toLowerCase())) ||
    null
  );
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(a));
  return Math.round(km * 10) / 10;
}

export function rankSpeciesBySuburb(suburbQuery, speciesList) {
  const suburb = findSuburb(suburbQuery);
  if (!suburb) {
    return {
      suburb: null,
      ranked: speciesList.map((s) => ({
        speciesId: s.id,
        commonName: s.commonName,
        siteName: s.siteName,
        stationId: s.stationId,
        distanceKm: null,
        estDriveMin: null,
      })),
    };
  }
  const ranked = speciesList
    .map((s) => {
      const distanceKm = haversineKm(suburb.lat, suburb.lon, s.lat, s.lon);
      // Realistic Sydney coastal road factor (~1.35x straight line at ~38 km/h dawn traffic)
      const estDriveMin = Math.max(8, Math.round((distanceKm * 1.35 / 38) * 60));
      return {
        speciesId: s.id,
        commonName: s.commonName,
        siteName: s.siteName,
        stationId: s.stationId,
        distanceKm,
        estDriveMin,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return { suburb, ranked };
}
