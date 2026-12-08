/* Country detection and country-specific starter galleries.
   Resolution order: explicit profile field -> Vercel/Cloudflare IP header -> French control.
   The gallery document remains the single source of truth; starter works are metadata
   only (no external image URLs), rendered locally by the gallery viewer. */

const FR_FALLBACK = 'FR';

/* G20 members (19 countries). The EU is handled as one additional bloc. */
const G20 = {
  AR: {
    name: 'Argentina',
    gallery: 'Latin American Modernism',
    works: [
      ['Composición', 'Xul Solar'],
      ['Juanito Laguna', 'Antonio Berni'],
      ['La ciudad', 'Xul Solar']
    ]
  },
  AU: {
    name: 'Australia',
    gallery: 'Australian Art',
    works: [
      ['Dot Painting', 'Aboriginal tradition'],
      ['Bush Medicine', 'Aboriginal tradition'],
      ['The Dreaming', 'Aboriginal tradition']
    ]
  },
  BR: {
    name: 'Brazil',
    gallery: 'Brazilian Modernism',
    works: [
      ['Abaporu', 'Tarsila do Amaral'],
      ['A Lua', 'Tarsila do Amaral'],
      ['O Homem', 'Tarsila do Amaral']
    ]
  },
  CA: {
    name: 'Canada',
    gallery: 'The Group of Seven',
    works: [
      ['North Shore, Lake Superior', 'Lawren Harris'],
      ['The West Wind', 'Tom Thomson'],
      ['Northerly Island', 'Lawren Harris']
    ]
  },
  CN: {
    name: 'China',
    gallery: 'Chinese Masterpieces',
    works: [
      ['Along the River During the Qingming Festival', 'Zhang Zeduan'],
      ['A Thousand Li of Rivers and Mountains', 'Wang Ximeng'],
      ['Early Spring', 'Guo Xi']
    ]
  },
  DE: {
    name: 'Germany',
    gallery: 'German Masters',
    works: [
      ['Self-Portrait', 'Albrecht Dürer'],
      ['Wanderer above the Sea of Fog', 'Caspar David Friedrich'],
      ['The Ambassadors', 'Hans Holbein the Younger']
    ]
  },
  FR: {
    name: 'France',
    gallery: 'The French Collection',
    works: [
      ['Mona Lisa', 'Leonardo da Vinci'],
      ['Winged Victory of Samothrace', 'Unknown sculptor'],
      ['Venus de Milo', 'Alexandros of Antioch'],
      ['Liberty Leading the People', 'Eugène Delacroix']
    ]
  },
  GB: {
    name: 'United Kingdom',
    gallery: 'British Masters',
    works: [
      ['The Fighting Temeraire', 'J. M. W. Turner'],
      ['The Hay Wain', 'John Constable'],
      ['The Age of Bronze', 'Auguste Rodin']
    ]
  },
  IN: {
    name: 'India',
    gallery: 'Mughal Miniatures',
    works: [
      ['Jahangir and the Elephant', 'Mughal school'],
      ['Akbar and the Elephant', 'Mughal school'],
      ['Shah Jahan on Horseback', 'Mughal school']
    ]
  },
  ID: {
    name: 'Indonesia',
    gallery: 'Indonesian Masters',
    works: [
      ['The Lion Hunting', 'Raden Saleh'],
      ['Javanese Landscape', 'Raden Saleh'],
      ['Wayang Shadow Play', 'Indonesian tradition']
    ]
  },
  IT: {
    name: 'Italy',
    gallery: 'Italian Masters',
    works: [
      ['David', 'Michelangelo'],
      ['Lady with an Ermine', 'Leonardo da Vinci'],
      ['Madonna della Sedia', 'Raphael']
    ]
  },
  JP: {
    name: 'Japan',
    gallery: 'Japanese Masters',
    works: [
      ['The Great Wave off Kanagawa', 'Katsushika Hokusai'],
      ['Fifty-Three Stations of the Tōkaidō', 'Utagawa Hiroshige'],
      ['The Dream of the Fisherman’s Wife', 'Katsushika Hokusai']
    ]
  },
  KR: {
    name: 'South Korea',
    gallery: 'Korean Folk Art',
    works: [
      ['Tiger and Magpie', 'Minhwa tradition'],
      ['Celadon Vase', 'Goryeo dynasty'],
      ['Mountains and Streams', 'Joseon ink painting']
    ]
  },
  MX: {
    name: 'Mexico',
    gallery: 'Mexican Masters',
    works: [
      ['Self-Portrait with Thorn Necklace', 'Frida Kahlo'],
      ['The Two Fridas', 'Frida Kahlo'],
      ['Detroit Industry', 'Diego Rivera']
    ]
  },
  RU: {
    name: 'Russia',
    gallery: 'Russian Masters',
    works: [
      ['Ivan the Terrible and the Monk', 'Ilya Repin'],
      ['The Demon', 'Mikhail Vrubel'],
      ['Barge Haulers on the Volga', 'Ilya Repin']
    ]
  },
  SA: {
    name: 'Saudi Arabia',
    gallery: 'Islamic Art',
    works: [
      ['Qur’anic Calligraphy', 'Sana’i ibn Malik'],
      ['Arabesque Ornament', 'Islamic tradition'],
      ['The Mihrab', 'Islamic architecture']
    ]
  },
  TR: {
    name: 'Turkey',
    gallery: 'Ottoman & Turkish Art',
    works: [
      ['The Kiss', 'Osman Hamdi Bey'],
      ['The Weapons Merchant', 'Osman Hamdi Bey'],
      ['Ottoman Miniature', 'Ottoman tradition']
    ]
  },
  US: {
    name: 'United States',
    gallery: 'American Icons',
    works: [
      ['Nighthawks', 'Edward Hopper'],
      ['American Gothic', 'Grant Wood'],
      ['Black Iris', 'Georgia O’Keeffe'],
      ['Campbell’s Soup Cans', 'Andy Warhol']
    ]
  },
  ZA: {
    name: 'South Africa',
    gallery: 'African Modern Art',
    works: [
      ['Drawings for Projection', 'William Kentridge'],
      ['The Refusal of Time', 'William Kentridge'],
      ['Ndebele Pattern', 'Ndebele tradition']
    ]
  }
};

/* EU members that are not already G20 countries. */
const EU_ONLY = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'GR', 'HU',
  'IE', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'
]);

/* European pool used for the random EU starter. */
const EU_POOL = [
  { name: 'European Masters', works: [['The Night Watch', 'Rembrandt'], ['Girl with a Pearl Earring', 'Johannes Vermeer'], ['Madonna della Sedia', 'Raphael']] },
  { name: 'Masters of the North', works: [['The Ambassadors', 'Hans Holbein the Younger'], ['Wanderer above the Sea of Fog', 'Caspar David Friedrich'], ['Self-Portrait', 'Albrecht Dürer']] },
  { name: 'European Light', works: [['The Fighting Temeraire', 'J. M. W. Turner'], ['The Hay Wain', 'John Constable'], ['The Starry Night', 'Vincent van Gogh']] },
  { name: 'The Old Masters', works: [['The Arnolfini Portrait', 'Jan van Eyck'], ['The Dance', 'Jean-Honoré Fragonard'], ['The Swing', 'Jean-Honoré Fragonard']] }
];

const ISO2 = /^[A-Z]{2}$/;

function isG20(code) { return Object.prototype.hasOwnProperty.call(G20, code); }

/* Normalise an ISO code to a starter key. G20 keeps its own gallery;
   other EU members join the EU bloc; anything unknown uses the French control. */
function normalize(value) {
  const code = String(value || '').trim().toUpperCase();
  if (!ISO2.test(code)) return null;
  if (code === 'EU') return 'EU';
  if (isG20(code)) return code;
  if (EU_ONLY.has(code)) return 'EU';
  return FR_FALLBACK;
}

function fromRequest(req, explicit) {
  const chosen = String(explicit || '').trim().toUpperCase();
  if (chosen && ISO2.test(chosen)) {
    return { country: normalize(chosen), source: 'profile' };
  }
  const headers = (req && req.headers) || {};
  const header = headers['x-vercel-ip-country'] || headers['cf-ipcountry'] || headers['x-country-code'];
  const detected = String(header || '').trim().toUpperCase();
  if (ISO2.test(detected) && detected !== 'XX' && detected !== 'A1') {
    return { country: normalize(detected), source: 'ip' };
  }
  return { country: FR_FALLBACK, source: 'default' };
}

function starterFor(country) {
  if (country === 'EU') return JSON.parse(JSON.stringify(EU_POOL[Math.floor(Math.random() * EU_POOL.length)]));
  const entry = G20[country] || G20[FR_FALLBACK];
  return { name: entry.gallery, works: JSON.parse(JSON.stringify(entry.works)) };
}

/* Seed a newly-created free gallery with the country's starter works. */
function seedGallery(doc, country) {
  const starter = starterFor(country);
  const key = normalize(country) || FR_FALLBACK;
  doc.name = starter.name;
  doc.starter = true;
  doc.country = key;
  doc.starterSet = starter.name;
  const room = doc.floors && doc.floors[0] && doc.floors[0].rooms && doc.floors[0].rooms[0];
  if (room) {
    room.name = 'Featured Works';
    room.photos = starter.works.slice(0, 5).map(([title, artist]) => ({
      assetId: null, starter: true, country: key, title: title, artist: artist
    }));
  }
  return doc;
}

module.exports = {
  G20, EU_POOL, FR_FALLBACK, isG20, normalize, fromRequest, starterFor, seedGallery
};
