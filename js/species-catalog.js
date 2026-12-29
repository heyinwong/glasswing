// Curated NSW Coastal & Woodland Birds Monograph (Glasswing — Origin A).
// Plates: Elizabeth Gould (1804–1841) & H. C. Richter for John Gould's "The Birds of Australia" (1840–1848), Public Domain via Wikimedia Commons.

export const SPECIES_PLATES = [
  {
    id: "plumed-egret",
    plateNo: "Plate I",
    commonName: "Plumed Egret",
    scientificName: "Ardea plumifera",
    gouldInscription: "Herodias plumiferus · Gould, 1848",
    habitat: "wetland",
    habitatLabel: "Estuarine Wetland",
    orientation: "landscape",
    featured: true,
    image: "./plates/plumed-egret.jpg",
    stationId: "bicentennial-mangroves",
    siteName: "Homebush Mangroves, Parramatta River",
    coords: "33.84° S, 151.08° E",
    preferredLight: "Dawn golden hour or soft overcast",
    preferredTide: "Low ebbing tide (exposed intertidal flats)",
    maxWindKmh: 20,
    focalGuide: "300–500mm · 1/1600s · expose −0.7 EV for white plumes",
    fieldNote:
      "Stalks motionless along shallow mangrove channels as the tide drops. Arrive 20 minutes before sunrise when the water holds glassy reflections and before commuter breezes ripple the flats.",
    ethicsNote: "Stay on the Badu boardwalk; never step into saltmarsh sedge where waders rest.",
  },
  {
    id: "azure-kingfisher",
    plateNo: "Plate II",
    commonName: "Azure Kingfisher",
    scientificName: "Ceyx azureus",
    gouldInscription: "Alcyone azurea · Gould, 1848",
    habitat: "wetland",
    habitatLabel: "Sheltered Creek & Lagoon",
    orientation: "portrait",
    image: "./plates/azure-kingfisher.jpg",
    stationId: "narrabeen-lagoon",
    siteName: "Narrabeen Lagoon, Northern Beaches",
    coords: "33.71° S, 151.29° E",
    preferredLight: "Early dawn warm side-light",
    preferredTide: "Calm slack or gently ebbing water",
    maxWindKmh: 16,
    focalGuide: "400–600mm · 1/2000s · focus on low overhanging casuarina twigs",
    fieldNote:
      "A flash of cobalt and rufous hugging shaded creek banks. Listen for a high, thin 'tsit-tsit' flight call skimming inches above still brackish water.",
    ethicsNote: "Never use call playback; wait patiently 15 m back from known fishing perches.",
  },
  {
    id: "superb-fairywren",
    plateNo: "Plate III",
    commonName: "Superb Fairywren",
    scientificName: "Malurus cyaneus",
    gouldInscription: "Malurus cyaneus · Gould, 1848",
    habitat: "woodland",
    habitatLabel: "Coastal Heath & Woodland",
    orientation: "portrait",
    image: "./plates/superb-fairywren.jpg",
    stationId: "royal-national-park",
    siteName: "Wattamolla & Bundeena, Royal National Park",
    coords: "34.14° S, 151.12° E",
    preferredLight: "Soft morning sun or light cloud",
    preferredTide: "Any tide (sheltered coastal scrub)",
    maxWindKmh: 18,
    focalGuide: "300mm · 1/2000s · shoot at eye level beside bracken edges",
    fieldNote:
      "Forages in chattering family groups along scrub margins and picnic clearings. Breeding males carry iridescent azure crowns that glow intensely in low-angle morning light.",
    ethicsNote: "Keep clear of dome-shaped grass nests tucked low in dense coastal bushes.",
  },
  {
    id: "eastern-osprey",
    plateNo: "Plate IV",
    commonName: "Eastern Osprey",
    scientificName: "Pandion cristatus",
    gouldInscription: "Pandion leucocephalus · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Headland & Estuarine Channel",
    orientation: "portrait",
    image: "./plates/eastern-osprey.jpg",
    stationId: "kurnell-headland",
    siteName: "Kurnell Headland, Botany Bay",
    coords: "34.00° S, 151.22° E",
    preferredLight: "Clear dawn or late afternoon golden hour",
    preferredTide: "Rising tide pushing mullet over reef shelves",
    maxWindKmh: 28,
    focalGuide: "400–600mm · 1/2500s · continuous tracking on soaring passes",
    fieldNote:
      "Hovers into coastal sea breezes before plunging feet-first into clear channels. Watch headland channel markers and weathered Norfolk pines at first light.",
    ethicsNote: "Maintain at least 100 m distance from active stick nests; no drones near raptors.",
  },
  {
    id: "sea-eagle",
    plateNo: "Plate V",
    commonName: "White-bellied Sea-Eagle",
    scientificName: "Icthyophaga leucogaster",
    gouldInscription: "Ichthyiaetus leucogaster · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Harbour Cliffs & Bay",
    orientation: "portrait",
    image: "./plates/sea-eagle.jpg",
    stationId: "fort-denison",
    siteName: "Sydney Harbour & Headlands",
    coords: "33.86° S, 151.23° E",
    preferredLight: "Crisp morning light on sandstone cliffs",
    preferredTide: "Early flood or slack high water",
    maxWindKmh: 30,
    focalGuide: "400mm+ · 1/2000s · watch dihedral V-wing glides along cliff thermals",
    fieldNote:
      "Rides upslope harbour breezes with unmistakable upswept wings and a short wedge-shaped white tail. Most reliable along quiet upper-harbour coves shortly after sunrise.",
    ethicsNote: "Respect seasonal sanctuary closures around Parramatta River and harbour nest trees.",
  },
  {
    id: "kookaburra",
    plateNo: "Plate VI",
    commonName: "Laughing Kookaburra",
    scientificName: "Dacelo novaeguineae",
    gouldInscription: "Dacelo gigantea · Gould, 1848",
    habitat: "woodland",
    habitatLabel: "Eucalypt Gully & Foreshore",
    orientation: "portrait",
    image: "./plates/kookaburra.jpg",
    stationId: "royal-national-park",
    siteName: "Bundeena Gum Gully, Royal National Park",
    coords: "34.14° S, 151.12° E",
    preferredLight: "Civil dawn chorus & first golden rays",
    preferredTide: "Any tide",
    maxWindKmh: 22,
    focalGuide: "200–300mm · 1/1000s · scan dead eucalyptus limbs above gullies",
    fieldNote:
      "Territorial choruses erupt right at civil twilight before sunrise and again at dusk. Perches motionless on open limbs scanning forest leaf litter below.",
    ethicsNote: "Never feed bread or processed meat — wild kookaburras rely on natural prey.",
  },
  {
    id: "pelican",
    plateNo: "Plate VII",
    commonName: "Australian Pelican",
    scientificName: "Pelecanus conspicillatus",
    gouldInscription: "Pelecanus conspicillatus · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Sandbar & Coastal Bay",
    orientation: "landscape",
    image: "./plates/pelican.jpg",
    stationId: "jervis-bay",
    siteName: "Jervis Bay Sandbars, NSW South Coast",
    coords: "35.06° S, 150.74° E",
    preferredLight: "Dusk golden hour back-lit spray",
    preferredTide: "Low to mid tide exposing bay sandspits",
    maxWindKmh: 24,
    focalGuide: "135–300mm · 1/2000s · frame low water-level landing silhouettes",
    fieldNote:
      "Glides in synchronized low squadrons over calm South Coast bays before water-skiing onto exposed sandbars. Evening light turns white wing coverts warm amber against dark bay swells.",
    ethicsNote: "Give roosting flocks wide berth along sandspits so birds conserve energy.",
  },
];

export const SPECIES_MAP = Object.fromEntries(SPECIES_PLATES.map((s) => [s.id, s]));

export function findSpecies(queryOrId) {
  const q = String(queryOrId || "").trim().toLowerCase();
  if (!q) return SPECIES_PLATES[0];
  if (SPECIES_MAP[q]) return SPECIES_MAP[q];
  return (
    SPECIES_PLATES.find(
      (s) =>
        s.id.includes(q) ||
        s.commonName.toLowerCase().includes(q) ||
        s.scientificName.toLowerCase().includes(q) ||
        s.habitat.includes(q) ||
        s.siteName.toLowerCase().includes(q)
    ) || SPECIES_PLATES[0]
  );
}

export function buildPeerSkySummary(species, isoDate) {
  const msg = `Sky, golden hour, tide & wind for ${species.stationId} (${species.coords}) on ${isoDate} for ${species.commonName}`;
  return msg.slice(0, 136);
}

export function buildOutingBrief({ species, isoDate }) {
  return {
    speciesId: species.id,
    plateNo: species.plateNo,
    commonName: species.commonName,
    scientificName: species.scientificName,
    stationId: species.stationId,
    siteName: species.siteName,
    coords: species.coords,
    isoDate,
    preferredLight: species.preferredLight,
    preferredTide: species.preferredTide,
    maxWindKmh: species.maxWindKmh,
    focalGuide: species.focalGuide,
    ethicsNote: species.ethicsNote,
    peerRequestUnder140: buildPeerSkySummary(species, isoDate),
  };
}

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function buildFieldLogEntry({ species, isoDate, observationType, note }) {
  const payload = {
    schema: "glasswing/field-log/v1",
    speciesId: species.id,
    commonName: species.commonName,
    scientificName: species.scientificName,
    siteName: species.siteName,
    stationId: species.stationId,
    date: isoDate,
    observationType,
    note: String(note || "").trim().slice(0, 160),
    sealedAt: new Date().toISOString(),
  };
  const sha256 = await sha256Hex(JSON.stringify(payload));
  return {
    logId: `GW-${sha256.slice(0, 8).toUpperCase()}`,
    ...payload,
    sha256,
  };
}
