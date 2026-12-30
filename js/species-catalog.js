// Curated NSW Coastal, Wetland & Woodland Birds Field Journal (Glasswing — Origin A).
// 12 authentic public-domain plates by Elizabeth Gould (1804–1841) & H. C. Richter for John Gould's
// "The Birds of Australia" (1840–1848), via Wikimedia Commons.

export const SPECIES_PLATES = [
  {
    id: "plumed-egret",
    plateNo: "Plate I",
    commonName: "Plumed Egret",
    scientificName: "Ardea plumifera",
    gouldInscription: "Herodias plumiferus · Gould, 1848",
    habitat: "wetland",
    habitatLabel: "Wetland",
    orientation: "landscape",
    featured: true,
    image: "./plates/plumed-egret.jpg",
    stationId: "bicentennial-mangroves",
    shortPlace: "Homebush Mangroves",
    siteName: "Homebush Mangroves, Parramatta River",
    lat: -33.8428,
    lon: 151.0778,
    coords: "33.84° S, 151.08° E",
    preferredLight: "Dawn golden hour or soft cloud",
    preferredTide: "Low ebbing tide (exposed flats)",
    maxWindKmh: 20,
    focalGuide: "300–500mm · 1/1600s · −0.7 EV",
    fieldNote:
      "Stalks motionless along mangrove channels as the tide drops. Best photographed 20 minutes before sunrise while water holds clean reflections.",
    ethicsNote: "Stay on the Badu boardwalk; never step into saltmarsh sedge.",
  },
  {
    id: "azure-kingfisher",
    plateNo: "Plate II",
    commonName: "Azure Kingfisher",
    scientificName: "Ceyx azureus",
    gouldInscription: "Alcyone azurea · Gould, 1848",
    habitat: "wetland",
    habitatLabel: "Wetland",
    orientation: "portrait",
    image: "./plates/azure-kingfisher.jpg",
    stationId: "narrabeen-lagoon",
    shortPlace: "Narrabeen Lagoon",
    siteName: "Narrabeen Lagoon, Northern Beaches",
    lat: -33.7145,
    lon: 151.2912,
    coords: "33.71° S, 151.29° E",
    preferredLight: "Early warm side-light",
    preferredTide: "Calm slack or gently ebbing water",
    maxWindKmh: 16,
    focalGuide: "400–600mm · 1/2000s · low creek perches",
    fieldNote:
      "A flash of cobalt and rufous hugging shaded creek banks. Listen for a thin 'tsit-tsit' flight call skimming inches above still water.",
    ethicsNote: "No call playback; stay 15 m back from fishing perches.",
  },
  {
    id: "rainbow-lorikeet",
    plateNo: "Plate III",
    commonName: "Rainbow Lorikeet",
    scientificName: "Trichoglossus moluccanus",
    gouldInscription: "Trichoglossus swainsonii · Gould, 1848",
    habitat: "woodland",
    habitatLabel: "Woodland",
    orientation: "portrait",
    image: "./plates/rainbow-lorikeet.jpg",
    stationId: "fort-denison",
    shortPlace: "Sydney Harbour Gardens",
    siteName: "Royal Botanic Garden & Harbour Headlands",
    lat: -33.8642,
    lon: 151.2166,
    coords: "33.86° S, 151.22° E",
    preferredLight: "Crisp low morning sun in eucalypts",
    preferredTide: "Any tide (flowering harbour canopy)",
    maxWindKmh: 24,
    focalGuide: "200–400mm · 1/2000s · blossoming gums",
    fieldNote:
      "Explodes through flowering banksias and eucalyptus crowns in noisy pairs right after sunrise, feeding upside down on nectar.",
    ethicsNote: "Never feed bread, honey, or seed mixes; disrupts natural foraging.",
  },
  {
    id: "eastern-osprey",
    plateNo: "Plate IV",
    commonName: "Eastern Osprey",
    scientificName: "Pandion cristatus",
    gouldInscription: "Pandion leucocephalus · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Coast",
    orientation: "portrait",
    image: "./plates/eastern-osprey.jpg",
    stationId: "kurnell-headland",
    shortPlace: "Kurnell Headland",
    siteName: "Kurnell Headland, Botany Bay",
    lat: -34.0022,
    lon: 151.2248,
    coords: "34.00° S, 151.22° E",
    preferredLight: "Clear dawn or late golden hour",
    preferredTide: "Rising tide over reef shelves",
    maxWindKmh: 28,
    focalGuide: "400–600mm · 1/2500s · soaring passes",
    fieldNote:
      "Hovers into coastal breezes before plunging feet-first into clear channels. Watch headland channel markers and Norfolk pines at first light.",
    ethicsNote: "Keep 100 m from active stick nests; no drones near raptors.",
  },
  {
    id: "royal-spoonbill",
    plateNo: "Plate V",
    commonName: "Royal Spoonbill",
    scientificName: "Platalea regia",
    gouldInscription: "Platalea regia · Gould, 1848",
    habitat: "wetland",
    habitatLabel: "Wetland",
    orientation: "portrait",
    image: "./plates/royal-spoonbill.jpg",
    stationId: "bicentennial-mangroves",
    shortPlace: "Botany & Homebush Flats",
    siteName: "Homebush & Botany Tidal Wetlands",
    lat: -33.8428,
    lon: 151.0778,
    coords: "33.84° S, 151.08° E",
    preferredLight: "Low dawn light highlighting white plumes",
    preferredTide: "Falling mid-to-low tidal shallows",
    maxWindKmh: 20,
    focalGuide: "400–500mm · 1/1600s · sweeping bill arcs",
    fieldNote:
      "Wades through ankle-deep estuarine shallows sweeping its black spatulate bill side-to-side by touch for shrimp and small fish.",
    ethicsNote: "Stay on marked boardwalks and hides; keep dogs leashed away from flats.",
  },
  {
    id: "crimson-rosella",
    plateNo: "Plate VI",
    commonName: "Crimson Rosella",
    scientificName: "Platycercus elegans",
    gouldInscription: "Platycercus pennantii · Gould, 1848",
    habitat: "woodland",
    habitatLabel: "Woodland",
    orientation: "portrait",
    image: "./plates/crimson-rosella.jpg",
    stationId: "royal-national-park",
    shortPlace: "Wattamolla & Bundeena",
    siteName: "Wattamolla & Escarpment Eucalypt Forest",
    lat: -34.1375,
    lon: 151.1165,
    coords: "34.14° S, 151.12° E",
    preferredLight: "Filtered morning sun through canopy",
    preferredTide: "Any tide (sheltered forest trails)",
    maxWindKmh: 22,
    focalGuide: "200–400mm · 1/1250s · mid-canopy perches",
    fieldNote:
      "Deep scarlet plumage and cobalt cheeks stand out vividly against damp casuarina needles and eucalypt bark along escarpment tracks.",
    ethicsNote: "Keep food packed away at picnic spots; observe quietly from trails.",
  },
  {
    id: "sea-eagle",
    plateNo: "Plate VII",
    commonName: "White-bellied Sea-Eagle",
    scientificName: "Icthyophaga leucogaster",
    gouldInscription: "Ichthyiaetus leucogaster · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Coast",
    orientation: "portrait",
    image: "./plates/sea-eagle.jpg",
    stationId: "fort-denison",
    shortPlace: "Sydney Harbour",
    siteName: "Sydney Harbour & Headlands",
    lat: -33.8554,
    lon: 151.2256,
    coords: "33.86° S, 151.23° E",
    preferredLight: "Crisp morning sun on sandstone cliffs",
    preferredTide: "Early flood or slack high water",
    maxWindKmh: 30,
    focalGuide: "400mm+ · 1/2000s · cliff thermal glides",
    fieldNote:
      "Rides upslope harbour breezes with unmistakable V-wing glides and a wedge-shaped white tail along quiet coves after sunrise.",
    ethicsNote: "Respect seasonal sanctuary closures near harbour nest trees.",
  },
  {
    id: "little-penguin",
    plateNo: "Plate VIII",
    commonName: "Little Penguin",
    scientificName: "Eudyptula minor",
    gouldInscription: "Spheniscus minor · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Coast",
    orientation: "landscape",
    image: "./plates/little-penguin.jpg",
    stationId: "manly-cove",
    shortPlace: "Manly Cove & North Head",
    siteName: "Manly Cove Endangered Colony, Sydney Harbour",
    lat: -33.8007,
    lon: 151.2845,
    coords: "33.80° S, 151.28° E",
    preferredLight: "Civil twilight (pre-dawn departure & dusk return)",
    preferredTide: "Calm harbour swell near rocky shoreline",
    maxWindKmh: 22,
    focalGuide: "Fast prime/70–200mm f/2.8 · zero flash ever",
    fieldNote:
      "Sydney's last mainland breeding colony comes ashore at dusk and heads to sea before sunrise in tight rafts near Manly Wharf.",
    ethicsNote: "Strict zero-flash & zero-torchlight rule; stay behind volunteer penguin warden lines.",
  },
  {
    id: "black-necked-stork",
    plateNo: "Plate IX",
    commonName: "Black-necked Stork",
    scientificName: "Ephippiorhynchus asiaticus",
    gouldInscription: "Mycteria australis · Gould, 1848",
    habitat: "wetland",
    habitatLabel: "Wetland",
    orientation: "portrait",
    image: "./plates/black-necked-stork.jpg",
    stationId: "hunter-wetlands",
    shortPlace: "Hunter Estuary Wetlands",
    siteName: "Hunter Estuary & Hexham Swamp, NSW",
    lat: -32.8732,
    lon: 151.7204,
    coords: "32.87° S, 151.72° E",
    preferredLight: "First golden rays illuminating glossy green-black neck",
    preferredTide: "Low to rising estuarine marsh channels",
    maxWindKmh: 20,
    focalGuide: "400–600mm · 1/1600s · distant reed margins",
    fieldNote:
      "Endangered in NSW — Australia's sole stork towers over coastal reedbeds on bright coral-red legs, striding deliberately through open shallows.",
    ethicsNote: "Endangered NSW species: maintain ≥100 m distance; never flush foraging birds.",
  },
  {
    id: "superb-fairywren",
    plateNo: "Plate X",
    commonName: "Superb Fairywren",
    scientificName: "Malurus cyaneus",
    gouldInscription: "Malurus cyaneus · Gould, 1848",
    habitat: "woodland",
    habitatLabel: "Woodland",
    orientation: "portrait",
    image: "./plates/superb-fairywren.jpg",
    stationId: "royal-national-park",
    shortPlace: "Royal National Park",
    siteName: "Wattamolla & Bundeena, Royal National Park",
    lat: -34.1375,
    lon: 151.1165,
    coords: "34.14° S, 151.12° E",
    preferredLight: "Soft morning sun or light cloud",
    preferredTide: "Any tide (sheltered coastal scrub)",
    maxWindKmh: 18,
    focalGuide: "300mm · 1/2000s · eye level by bracken",
    fieldNote:
      "Forages in chattering family groups along scrub margins. Breeding males carry iridescent azure crowns that glow in low morning light.",
    ethicsNote: "Keep clear of low dome-shaped grass nests in coastal bushes.",
  },
  {
    id: "kookaburra",
    plateNo: "Plate XI",
    commonName: "Laughing Kookaburra",
    scientificName: "Dacelo novaeguineae",
    gouldInscription: "Dacelo gigantea · Gould, 1848",
    habitat: "woodland",
    habitatLabel: "Woodland",
    orientation: "portrait",
    image: "./plates/kookaburra.jpg",
    stationId: "royal-national-park",
    shortPlace: "Bundeena Gully",
    siteName: "Bundeena Gum Gully, Royal National Park",
    lat: -34.1375,
    lon: 151.1165,
    coords: "34.14° S, 151.12° E",
    preferredLight: "Civil dawn chorus & first sun",
    preferredTide: "Any tide",
    maxWindKmh: 22,
    focalGuide: "200–300mm · 1/1000s · dead gum limbs",
    fieldNote:
      "Territorial choruses erupt right at civil twilight before sunrise and again at dusk, perched on open eucalyptus limbs above gullies.",
    ethicsNote: "Never feed wild kookaburras; observe quietly from trails.",
  },
  {
    id: "pelican",
    plateNo: "Plate XII",
    commonName: "Australian Pelican",
    scientificName: "Pelecanus conspicillatus",
    gouldInscription: "Pelecanus conspicillatus · Gould, 1848",
    habitat: "coast",
    habitatLabel: "Coast",
    orientation: "landscape",
    image: "./plates/pelican.jpg",
    stationId: "jervis-bay",
    shortPlace: "Jervis Bay",
    siteName: "Jervis Bay Sandbars, NSW South Coast",
    lat: -35.0622,
    lon: 150.7418,
    coords: "35.06° S, 150.74° E",
    preferredLight: "Dusk golden hour back-lit spray",
    preferredTide: "Low to mid tide on bay sandspits",
    maxWindKmh: 24,
    focalGuide: "135–300mm · 1/2000s · low water silhouettes",
    fieldNote:
      "Glides in synchronized squadrons over calm South Coast bays before landing on exposed sandbars in warm amber evening light.",
    ethicsNote: "Give roosting flocks wide berth along sandspits.",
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
    lat: species.lat,
    lon: species.lon,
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

export async function buildFieldLogEntry({ species, isoDate, observationType = "field-sighting", count = 1, note = "" }) {
  const individualCount = Math.max(1, Math.min(200, Number(count) || 1));
  const payload = {
    schema: "glasswing/ebird-sighting/v1",
    speciesId: species.id,
    commonName: species.commonName,
    scientificName: species.scientificName,
    siteName: species.siteName,
    stationId: species.stationId,
    lat: species.lat,
    lon: species.lon,
    date: isoDate,
    observationType,
    count: individualCount,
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

function csvEsc(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Generates an official eBird Record Format (19-column) CSV importable at ebird.org/import.
 */
export function exportSightingsToEBirdCsv(logs) {
  const header = [
    "Common Name",
    "Genus",
    "Species",
    "Number",
    "Species Comments",
    "Location Name",
    "Latitude",
    "Longitude",
    "Date",
    "Start Time",
    "State/Province",
    "Country Code",
    "Protocol",
    "Number of Observers",
    "Duration",
    "All observations reported?",
    "Effort Distance Miles",
    "Effort Area Acres",
    "Submission Comments",
  ];
  const rows = [header.join(",")];
  for (const log of logs || []) {
    const [genus = "", sp = ""] = String(log.scientificName || "").split(" ");
    const [yyyy = "", mm = "", dd = ""] = String(log.date || "").split("-");
    const ebirdDate = mm && dd && yyyy ? `${mm}/${dd}/${yyyy}` : log.date;
    rows.push(
      [
        log.commonName,
        genus,
        sp,
        log.count || 1,
        log.note || "",
        log.siteName,
        log.lat ?? "",
        log.lon ?? "",
        ebirdDate,
        "06:00",
        "NSW",
        "AU",
        "Incidental",
        1,
        "",
        "N",
        "",
        "",
        `Logged via Glasswing (${log.logId}, SHA-256 ${String(log.sha256 || "").slice(0, 16)})`,
      ]
        .map(csvEsc)
        .join(",")
    );
  }
  return rows.join("\n") + "\n";
}
