/** Which 3D picture stands for a category. The first category is where that object leads in the room on the home page. */
const PICTURES: Record<string, string[]> = {
  laptop: ['Laptopovi'],
  monitor: ['Monitori', 'Gaming monitori'],
  tower: ['Desktop računari', 'Konfiguracije', 'Kućišta', 'Serverska oprema'],
  gpu: ['Grafičke karte'],
  motherboard: ['Matične ploče', 'Procesori', 'Mrežne kartice'],
  ram: ['RAM memorije'],
  drive: ['SSD', 'Hard diskovi', 'USB memorije', 'Memorijske kartice', 'Optički uređaji'],
  cooler: ['Kuleri'],
  psu: ['Napajanja', 'UPS', 'Oprema za UPS', 'Prenosni baterijski generatori', 'Inverteri za solarne panele'],
  keyboard: ['Tastature', 'Miševi', 'Podloge za miševe', 'Gaming oprema', 'Konzole za igranje'],
  printer: [
    'Laserski štampači', 'Laserski multifunkcijski', 'Inkjet štampači', 'Ploteri', 'Skeneri', 'Kertridži', 'Toneri', 'Delovi za štampače', 'Oprema za štampače',
  ],
  router: [
    'Ruteri', 'Svičevi', 'Mesh WiFi', 'WiFi ekstenderi', 'WiFi adapteri', 'Powerline', 'Access point uređaji', 'Ostala mrežna oprema', 'NVR',
  ],
  bag: ['Torbe i futrole'],
  charger: ['Adapteri', 'Kablovi', 'Baterije', 'Oprema za telefone', 'Oprema za tablete'],
  licence: ['Microsoft licence'],
  tv: ['Televizori', 'Projektori', 'Oprema za televizore'],
  speaker: ['Zvučnici'],
  headphones: ['Slušalice', 'Slušalice za telefon', 'Mikrofoni'],
  camera: ['Akcione kamere', 'Oprema za akcione kamere', 'IP video kamere', 'Web kamere', 'Pametna kuća'],
  drone: ['Dronovi', 'Oprema za dronove'],
  phone: ['Mobilni telefoni'],
  tablet: ['Tableti'],
  watch: ['Smart satovi', 'Fitnes narukvice'],
  fridge: ['Frižideri', 'Zamrzivači'],
  washer: ['Veš mašine'],
  dishwasher: ['Sudomašine'],
  cooker: ['Šporeti', 'Ugradne rerne', 'Ugradne ploče', 'Ugradni setovi', 'Indukcioni rešoi'],
  hood: ['Aspiratori'],
  microwave: ['Mikrotalasne pećnice'],
  boiler: ['Bojleri'],
  kettle: ['Ketleri', 'Aparati za kafu'],
  blender: ['Blenderi', 'Mikseri', 'Sokovnici', 'Seckalice', 'Čaše za piće', 'Aparati za sladoled'],
  airfryer: ['Air fryer', 'Multikukeri'],
  toaster: ['Tosteri', 'Grilovi'],
  iron: ['Pegle'],
  vacuum: ['Usisivači', 'Paročistači', 'Oprema za usisivače'],
  hairdryer: ['Fenovi za kosu', 'Stajleri za kosu', 'Prese za kosu'],
  ac: ['Klime', 'Klima sistemi', 'Toplotne pumpe', 'Grejna tela', 'Oprema za klime'],
  purifier: ['Prečišćivači vazduha', 'Oprema za prečišćivače'],
  scooter: ['Električni trotineti', 'Oprema za trotinete'],
  chair: ['Gaming stolice'],
  solar: ['Oprema za solarne panele', 'Konektori za solarne panele'],
  glasses: ['Naočare'],
};

// Categories without a picture of their own, and whole departments.
const OTHERS: Record<string, string> = {
  'Računarska oprema i komponente': 'gpu',
  'Računari i monitori': 'laptop',
  'TV, audio, video i foto': 'tv',
  'Telefoni, tableti i smart satovi': 'phone',
  'Bela tehnika': 'washer',
  'Mali kuhinjski aparati': 'kettle',
  'Mali kućni aparati': 'vacuum',
  'Klime, grejanje i kvalitet vazduha': 'ac',
  Gaming: 'chair',
  'Proizvodi za negu i lepotu': 'hairdryer',
  'Solarni paneli i oprema': 'solar',
  Trotineti: 'scooter',
  Ostalo: 'charger',
};

const byCategory = new Map(Object.entries(PICTURES).flatMap(([picture, categories]) => categories.map((c) => [c, picture] as const)));

/** The deepest category that has a picture decides. */
export function pictureOf(categories: string[]): string {
  for (const name of [...categories].reverse()) {
    const picture = byCategory.get(name) ?? OTHERS[name];
    if (picture) return picture;
  }
  return OTHERS.Ostalo;
}

export const categoryOf = (picture: string) => PICTURES[picture][0];
export const pictureUrl = (picture: string) => `/models/${picture}.avif`;
