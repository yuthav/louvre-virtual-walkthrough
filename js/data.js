/* ============================================================
   LE LOUVRE — Museum content
   ============================================================ */

const LOUVRE_ZONES = [
  {
    id: 'denon', num: '01', name: 'Grande Galerie', subtitle: 'Denon Wing',
    accent: '#d4af6a',
    teleport: { x: 0, z: 22, yaw: 0 },
    intro: 'The spine of the palace, lined with Italian and French masterpieces.'
  },
  {
    id: 'italian', num: '02', name: 'Italian Paintings', subtitle: 'Salle des États',
    accent: '#c9a45c',
    teleport: { x: -10.5, z: -14, yaw: Math.PI / 2 },
    intro: 'Renaissance portraits, sacred scenes and the quiet genius of Leonardo.'
  },
  {
    id: 'sculpture', num: '03', name: 'Sculpture Court', subtitle: 'Antiquities',
    accent: '#b9b2a2',
    teleport: { x: 10.5, z: -5, yaw: -Math.PI / 2 },
    intro: 'Greek and Roman marble, lit as if by the Mediterranean sun.'
  },
  {
    id: 'french', num: '04', name: 'French Paintings', subtitle: 'Mollien Wing',
    accent: '#c07a6e',
    teleport: { x: -10.5, z: 15, yaw: Math.PI / 2 },
    intro: 'Revolution, empire and the birth of modern painting.'
  },
  {
    id: 'egypt', num: '05', name: 'Egyptian Antiquities', subtitle: 'Sully Wing',
    accent: '#b79a5c',
    teleport: { x: 10.5, z: 18, yaw: -Math.PI / 2 },
    intro: 'Four thousand years of life, belief and afterlife along the Nile.'
  }
];

const LOUVRE_ARTWORKS = [
  /* ---------------- Grande Galerie ---------------- */
  {
    id: 'mona-lisa', zone: 'denon', type: 'painting', scene: 'portrait',
    title: 'Mona Lisa', artist: 'Leonardo da Vinci', year: 'c. 1503–1519',
    medium: 'Oil on poplar panel', palette: ['#3a2b1c', '#8a6b40', '#c7a878', '#1d1712'],
    desc: 'A Florentine merchant’s wife, poised between a smile and a secret. Leonardo’s revolutionary sfumato dissolves the edges of her face into warm shadow, so her expression changes as you move past her.',
    fact: 'The painting is barely 77 × 53 cm, yet it draws more than six million visitors a year. It was stolen in 1911 by an Italian handyman who believed it belonged to Italy.'
  },
  {
    id: 'wedding-cana', zone: 'denon', type: 'painting', scene: 'banquet',
    title: 'The Wedding Feast at Cana', artist: 'Paolo Veronese', year: '1563',
    medium: 'Oil on canvas', palette: ['#6d5230', '#c9a25c', '#7d2f3a', '#26323a'],
    desc: 'A vast Venetian banquet staged as a biblical miracle. More than a hundred figures — nobles, servants, musicians and dogs — fill an architectural fantasia that is twice as wide as it is tall.',
    fact: 'It is the largest painting in the Louvre: over 9 metres wide. Veronese was questioned by the Inquisition because he painted “German soldiers” among the sacred guests.'
  },
  {
    id: 'raft-medusa', zone: 'denon', type: 'painting', scene: 'drama',
    title: 'The Raft of the Medusa', artist: 'Théodore Géricault', year: '1818–1819',
    medium: 'Oil on canvas', palette: ['#24303c', '#6d6a52', '#b39a6b', '#121820'],
    desc: 'Fifteen survivors of a French naval disaster strain toward a distant sail. Géricault built the composition from real reports and even visited the morgue to give the bodies a terrifying truth.',
    fact: 'The shipwreck was caused by the incompetence of an aristocratic captain — a political scandal that made the painting an act of protest as much as art.'
  },

  /* ---------------- Italian Paintings ---------------- */
  {
    id: 'bella-simonetta', zone: 'italian', type: 'painting', scene: 'portrait',
    title: 'Portrait of a Young Woman', artist: 'Sandro Botticelli', year: 'c. 1480',
    medium: 'Tempera on panel', palette: ['#5b4126', '#c9a06b', '#8a3b3c', '#1c1714'],
    desc: 'The ideal of Florentine beauty: a pale profile, a cascade of finely painted hair and a gaze turned just beyond the viewer. Botticelli treats the face almost like a delicate line drawing brought to life.',
    fact: 'In the 15th century, a high forehead and plucked eyebrows were signs of nobility — and artists often painted sitters with these features whether they had them or not.'
  },
  {
    id: 'virgin-rocks', zone: 'italian', type: 'painting', scene: 'religious',
    title: 'The Virgin of the Rocks', artist: 'Leonardo da Vinci', year: '1483–1486',
    medium: 'Oil on poplar panel', palette: ['#1f2c2b', '#5f6f5c', '#b9a076', '#0f1716'],
    desc: 'In a cool, mysterious grotto, the Virgin, the Christ child, John the Baptist and an angel form a pyramid of gesture and light. Leonardo replaces gold leaf with atmosphere itself.',
    fact: 'This is the earlier of two versions; the second hangs in the National Gallery in London. The dispute over which came first lasted centuries.'
  },
  {
    id: 'death-virgin', zone: 'italian', type: 'painting', scene: 'religious',
    title: 'The Death of the Virgin', artist: 'Caravaggio', year: '1605–1606',
    medium: 'Oil on canvas', palette: ['#4a171b', '#a05a44', '#c9a06a', '#150d0e'],
    desc: 'Caravaggio shattered convention by showing the Virgin as an ordinary woman — swollen, pale and grieving, her feet bare. A single hard light cuts through a crowd of mourners.',
    fact: 'The Carmelite monks who commissioned it rejected the painting as too realistic and “unworthy”. It was bought instead by the Duke of Mantua.'
  },

  /* ---------------- Sculpture Court ---------------- */
  {
    id: 'venus-de-milo', zone: 'sculpture', type: 'sculpture', scene: 'venus',
    title: 'Venus de Milo', artist: 'Unknown Greek sculptor', year: 'c. 130–100 BC',
    medium: 'Parian marble', palette: ['#d8cbb4', '#b9a88c', '#8e7f68'],
    desc: 'A goddess caught in a contrapposto so subtle that her body seems to breathe. The drapery slips from one hip while the torso twists gently toward an unseen viewer.',
    fact: 'Her missing arms have inspired over a hundred reconstructions — she has held an apple, a mirror, a spear and even a vase.'
  },
  {
    id: 'winged-victory', zone: 'sculpture', type: 'sculpture', scene: 'victory',
    title: 'Winged Victory of Samothrace', artist: 'Unknown Greek sculptor', year: 'c. 190 BC',
    medium: 'Marble', palette: ['#d6c9b2', '#b0a189', '#8c806b'],
    desc: 'The Nike of Samothrace stands on the prow of a warship, her wings driving her forward into a gale of wind. Even without her head and hands, the figure radiates motion.',
    fact: 'She has stood at the top of the Daru staircase since 1884, positioned so visitors feel the wind of her descent as they climb.'
  },
  {
    id: 'bust-roman', zone: 'sculpture', type: 'sculpture', scene: 'bust',
    title: 'Bust of a Roman Emperor', artist: 'Roman workshop', year: 'c. 150 AD',
    medium: 'Marble', palette: ['#d9cbb5', '#b5a68e', '#8b7d68'],
    desc: 'Roman portraits balanced Greek idealism with unflinching observation. Every curl and fold of the toga was cut to catch the light and proclaim authority.',
    fact: 'Emperors circulated hundreds of copies of their portraits across the empire — the ancient world’s most powerful form of mass media.'
  },

  /* ---------------- French Paintings ---------------- */
  {
    id: 'liberty', zone: 'french', type: 'painting', scene: 'drama',
    title: 'Liberty Leading the People', artist: 'Eugène Delacroix', year: '1830',
    medium: 'Oil on canvas', palette: ['#5d4326', '#b98b46', '#7d2b30', '#28313a'],
    desc: 'A bare-breasted allegory of Liberty steps over the bodies of the fallen, holding the tricolor aloft. Workers, students and a child march behind her through gunpowder smoke.',
    fact: 'Delacroix painted it only months after the July Revolution. He described it as “a poem in paint” — and it became the defining image of 1830.'
  },
  {
    id: 'consecration', zone: 'french', type: 'painting', scene: 'ceremony',
    title: 'The Consecration of Napoleon', artist: 'Jacques-Louis David', year: '1805–1807',
    medium: 'Oil on canvas', palette: ['#5c4427', '#c4a25e', '#7b2638', '#26303b'],
    desc: 'In a theatrical sweep of silk and candlelight, Napoleon crowns himself Emperor before a packed Notre-Dame. David turns a political ceremony into pure spectacle.',
    fact: 'The canvas is nearly 10 metres wide. Pope Pius VII actually attended the ceremony but was painted merely holding the crown — Napoleon took it for himself.'
  },
  {
    id: 'odalisque', zone: 'french', type: 'painting', scene: 'portrait',
    title: 'Grande Odalisque', artist: 'Jean-Auguste-Dominique Ingres', year: '1814',
    medium: 'Oil on canvas', palette: ['#2b3336', '#c8ad7d', '#7e3638', '#171d20'],
    desc: 'A cool, languid figure reclines among silk and incense. Ingres elongates the spine and smooths the skin into a surface as polished as porcelain.',
    fact: 'When it was first shown, critics called the anatomy “incorrect” — the figure’s extra vertebrae were deliberate, a deliberate distortion made beautiful.'
  },

  /* ---------------- Egyptian Antiquities ---------------- */
  {
    id: 'seated-scribe', zone: 'egypt', type: 'sculpture', scene: 'scribe',
    title: 'The Seated Scribe', artist: 'Unknown Egyptian sculptor', year: 'c. 2620–2500 BC',
    medium: 'Painted limestone', palette: ['#cbb48a', '#9b825f', '#3a3229', '#b5a07a'],
    desc: 'Alert and almost startlingly alive, the scribe sits cross-legged with a papyrus roll on his lap. His eyes — inlaid with quartz and calcium carbonate — seem to follow you around the room.',
    fact: 'He was likely a high-ranking official, not a humble copyist. The statue was found at Saqqara in 1860 and is one of the oldest known depictions of an individual in Egyptian art.'
  },
  {
    id: 'bastet', zone: 'egypt', type: 'sculpture', scene: 'bastet',
    title: 'Statue of Bastet', artist: 'Unknown Egyptian sculptor', year: 'c. 900–600 BC',
    medium: 'Bronze with gilding', palette: ['#7d6a45', '#a89159', '#4c402c', '#c9ad6a'],
    desc: 'The cat goddess sits upright, ears pricked and eyes inlaid, wearing a collar and an amulet. Cats were sacred to Bastet, guardian of home, fertility and the moon.',
    fact: 'Thousands of cat mummies were buried at Bubastis in her honour. Her festival was one of the most joyful and rowdy events in the Egyptian calendar.'
  },
  {
    id: 'canopic-jars', zone: 'egypt', type: 'sculpture', scene: 'jars',
    title: 'Canopic Jars of the Four Sons of Horus', artist: 'Unknown Egyptian artisan', year: 'c. 700–600 BC',
    medium: 'Limestone and paint', palette: ['#cdbb95', '#9d875f', '#3d4a44', '#b59d72'],
    desc: 'Four guardian vessels, each topped with a human, baboon, jackal and falcon head. They protected the organs of the deceased on the journey into the afterlife.',
    fact: 'Each jar held one organ — liver, lungs, stomach and intestines. The heart was left in the body, because the Egyptians believed it was the seat of the soul.'
  }
];

/* ---------------- Studio plans and editor data ---------------- */
const LOUVRE_PLANS = {
  free: { id: 'free', price: 0, rooms: 1, floors: 1, photos: 5, storageBytes: 209715200, uploadsPerHour: 30 },
  creator: { id: 'creator', price: 10, rooms: 4, floors: 1, photos: 100, storageBytes: 2147483648, uploadsPerHour: 30 },
  studio: { id: 'studio', price: 25, rooms: 8, floors: 2, photos: 300, storageBytes: 10737418240, uploadsPerHour: 30 }
};

const LOUVRE_CONSENT_VERSIONS = {
  terms: '2026-12-02', privacy: '2026-12-02', processing: '2026-12-02',
  marketing: '2026-12-02', sharing: '2026-12-02'
};

const LOUVRE_PALETTES = [
  { id: 'Linen', name: 'Linen', color: '#e6ddc8' },
  { id: 'Ochre', name: 'Ochre', color: '#c3963f' },
  { id: 'Slate', name: 'Slate', color: '#5b6577' },
  { id: 'Burgundy', name: 'Burgundy', color: '#6b2233' },
  { id: 'Sage', name: 'Sage', color: '#7d8f78' }
];

const LOUVRE_DECOR_PRESETS = ['None', 'Cornice', 'Picture rail', 'Gold trim', 'Sconces'];

const LOUVRE_SLOT_COORDS = [
  { x: -1.9, y: 2.5 }, { x: -0.95, y: 2.5 }, { x: 0, y: 2.5 },
  { x: 0.95, y: 2.5 }, { x: 1.9, y: 2.5 }
];

if (typeof window !== 'undefined') {
  window.LOUVRE_ZONES = LOUVRE_ZONES;
  window.LOUVRE_ARTWORKS = LOUVRE_ARTWORKS;
  window.LOUVRE_PLANS = LOUVRE_PLANS;
  window.LOUVRE_CONSENT_VERSIONS = LOUVRE_CONSENT_VERSIONS;
  window.LOUVRE_PALETTES = LOUVRE_PALETTES;
  window.LOUVRE_DECOR_PRESETS = LOUVRE_DECOR_PRESETS;
  window.LOUVRE_SLOT_COORDS = LOUVRE_SLOT_COORDS;
}
