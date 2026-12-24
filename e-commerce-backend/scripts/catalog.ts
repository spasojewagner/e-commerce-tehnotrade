import path from 'path';
import csv from 'csvtojson';

export interface CatalogProduct {
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  /** Department first, then the category inside it */
  categories: string[];
  brand: string;
  images: string[];
}

const CSV_FILE = path.resolve(__dirname, '../wc-product-export-26-5-2025-1748296362133.csv');
const LEFTOVER = 'Ostalo';

// The export turned č, ć and đ into plain letters. These are the words that appear in product names.
const LETTERS: [RegExp, string][] = (
  [
    ['è', 'č'], ['æ', 'ć'], ['be[zž]icn', 'bežičn'], ['ploc([ae])\\b', 'ploč$1'], ['racunar', 'računar'], ['usisivac', 'usisivač'], ['maticn', 'matičn'],
    ['grafi+ck', 'grafičk'], ['naocar', 'naočar'], ['zvucn', 'zvučn'], ['[šs]tampac', 'štampač'], ['punjac', 'punjač'],
    ['ljubicast', 'ljubičast'], ['kuci[šs]t', 'kućišt'], ['samostojec', 'samostojeć'], ['mehanick', 'mehaničk'],
    ['preci[šs]civac', 'prečišćivač'], ['žicn', 'žičn'], ['\\bnosac', 'nosač'], ['grejac', 'grejač'], ['keramick', 'keramičk'],
    ['ele[kc]*tr?icn', 'električn'], ['zamrzivac', 'zamrzivač'], ['\\brucn', 'ručn'], ['\\bsociv', 'sočiv'], ['plasticn', 'plastičn'],
    ['optick', 'optičk'], ['ružicast', 'ružičast'], ['uticn', 'utičn'], ['\\bdecij', 'dečij'], ['\\bkuca\\b', 'kuća'],
    ['otapajuc', 'otapajuć'], ['parocistac', 'paročistač'], ['\\bpic([ae])\\b', 'pić$1'], ['suncan', 'sunčan'], ['\\bcitac', 'čitač'],
    ['slusalic', 'slušalic'], ['\\bdr[zž]ac', 'držač'], ['upravljac', 'upravljač'], ['prikljucn', 'priključn'], ['velicin', 'veličin'],
    ['numerick', 'numeričk'], ['zastit', 'zaštit'],
    ['cedjenj', 'ceđenj'], ['cišcenj', 'čišćenj'], ['dugmici', 'dugmići'], ['hladenj', 'hlađenj'], ['uredaj', 'uređaj'], ['uvlacenj', 'uvlačenj'],
    ['vruc\\b', 'vruć'], ['visebojn', 'višebojn'], ['unutrasnj', 'unutrašnj'], ['svaciji', 'svačiji'], ['jastucic', 'jastučić'], ['osveživac', 'osveživač'],
    ['plutajuc', 'plutajuć'], ['pirinac', 'pirinač'], ['\\bcaš', 'čaš'],
  ] as const
).map(([from, to]) => [new RegExp(from, 'gi'), to]);

export const restoreLetters = (text: string) =>
  LETTERS.reduce(
    (result, [from, to]) =>
      result.replace(from, (match, ...groups) => {
        const word = to.replace('$1', typeof groups[0] === 'string' ? groups[0] : '');
        return match[0] === match[0].toUpperCase() && /[a-zšž]/i.test(match[0]) ? word[0].toUpperCase() + word.slice(1) : word;
      }),
    text,
  );

// The supplier's internal divisions mean nothing to a shopper.
const cleanBrand = (brand: string, name: string) => {
  const clean = brand.replace(/ (PSG|ESG|IPG|WG|CBS|Supplies|Security|Enterprise|ProCurve Networking)$/, '');
  if (clean && clean !== 'Ostalo') return clean;
  return /\bLG\b/.test(name) ? 'LG' : '';
};

const CATEGORY_NAMES: Record<string, string> = {
  'Graficke karte': 'Grafičke karte',
  'Mreža switch': 'Svičevi',
  'Mreža ruteri': 'Ruteri',
  'Mreža extenderi': 'WiFi ekstenderi',
  'Mreža wireless adapteri': 'WiFi adapteri',
  'Mreža smart home': 'Pametna kuća',
  'Mreža home WiFi': 'Mesh WiFi',
  'Mreža powerline': 'Powerline',
  'Mreža access point': 'Access point uređaji',
  'Mreža kartice': 'Mrežne kartice',
  'Mreža oprema': 'Ostala mrežna oprema',
  'RAM Memorije': 'RAM memorije',
  'Memorije USB': 'USB memorije',
  'Memorije kartice': 'Memorijske kartice',
  'RD za štampače': 'Delovi za štampače',
  'Air Fryers': 'Air fryer',
  'Laserski MF štampači': 'Laserski multifunkcijski',
  'Laserski štampač': 'Laserski štampači',
  'Slušalice za mobilne telefone': 'Slušalice za telefon',
  'Mobilni telefoni oprema': 'Oprema za telefone',
  'Tableti oprema': 'Oprema za tablete',
  'Televizori oprema': 'Oprema za televizore',
  'Akcione kamere oprema': 'Oprema za akcione kamere',
  'Dronovi oprema': 'Oprema za dronove',
  'Usisivači oprema': 'Oprema za usisivače',
  'Klime sistemi': 'Klima sistemi',
  'Klime oprema': 'Oprema za klime',
  'Prečišćivači vazduha oprema': 'Oprema za prečišćivače',
  'UPS oprema': 'Oprema za UPS',
  'Serveri oprema': 'Serverska oprema',
  'Električni trotinet': 'Električni trotineti',
  'Električni trotinet oprema': 'Oprema za trotinete',
  'Fitness narukvica': 'Fitnes narukvice',
  'MS OEM': 'Microsoft licence',
  'MS Retail App': 'Microsoft licence',
  'MS Retail OS': 'Microsoft licence',
  'MS Legalization': 'Microsoft licence',
  'OEM Enterpriise license': 'Microsoft licence',
};

/** "A\, B > C, A\, B" lists every level. The deepest path says where the product belongs. */
export function parseCategories(value: string): string[] {
  const paths = value
    .split(/(?<!\\),/)
    .map((p) => p.replace(/\\,/g, ',').split('>').map((s) => s.trim()))
    .sort((a, b) => b.length - a.length);
  const [department, ...rest] = paths[0] ?? [];
  if (!department || department === 'Некатегоризовано') return [];
  const category = rest[rest.length - 1];
  return category ? [department, CATEGORY_NAMES[category] ?? category] : [department];
}

const firstWord = (name: string) => name.split(/[\s/]/)[0].toLowerCase();

/** Products the shop never sorted go where most products starting with the same word already are. */
function sortLeftovers(products: CatalogProduct[]) {
  const seen = new Map<string, Map<string, number>>();
  for (const { name, categories } of products) {
    if (!categories.length) continue;
    const places = seen.get(firstWord(name)) ?? new Map<string, number>();
    const key = categories.join('>');
    seen.set(firstWord(name), places.set(key, (places.get(key) ?? 0) + 1));
  }
  for (const product of products) {
    if (product.categories.length) continue;
    // "SE" is a solarna elektrana
    if (/\bza SE\b|^PV\b/.test(product.name)) {
      product.categories = ['Solarni paneli i oprema', 'Oprema za solarne panele'];
      continue;
    }
    const places = [...(seen.get(firstWord(product.name)) ?? [])].sort((a, b) => b[1] - a[1]);
    const total = places.reduce((sum, [, n]) => sum + n, 0);
    const [best] = places;
    product.categories = best && total >= 3 && best[1] / total > 0.5 ? best[0].split('>') : [LEFTOVER];
  }
}

export function parseRow(row: Record<string, string>): CatalogProduct {
  const name = restoreLetters(row['Ime'].replace(/&amp;/g, '&').replace(/\s*\/\s*/g, '/').replace(/\/+/g, '/').replace(/\/$/, '').trim());
  return {
    sku: row['Šifra proizvoda'].trim(),
    name,
    description: row['Opis'].replace(/(\\n)+/g, '\n').replace(/<[^>]+>/g, '').trim(),
    // "3359,94549555": the shop's prices were converted, so they are rounded to whole dinars.
    price: Math.round(Number(row['Redovna cena'].replace(',', '.'))) || 0,
    stock: row['Na zalihama?'] === '1' ? Number(row['Zalihe']) || 0 : 0,
    categories: parseCategories(row['Kategorije']),
    brand: cleanBrand(row['Brands'], name),
    images: row['Slike'].split(',').map((url) => url.trim()).filter(Boolean),
  };
}

/** A 26-dinar OLED television is a typing mistake, and someone would order it. */
function withPlausiblePrices(products: CatalogProduct[], skipped: string[]) {
  const prices = new Map<string, number[]>();
  for (const { categories, price } of products) prices.set(categories.join('>'), [...(prices.get(categories.join('>')) ?? []), price]);
  const median = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1];
  const lowest = new Map([...prices].map(([key, list]) => [key, median(list) / 100]));
  return products.filter((p) => {
    const ok = p.price > lowest.get(p.categories.join('>'))!;
    if (!ok) skipped.push(`${p.sku}: cena ${p.price} din, ${p.name}`);
    return ok;
  });
}

/** The shop's WooCommerce export, cleaned up. `skipped` lists what was left out and why, so it can be corrected in the shop. */
export async function readCatalog(): Promise<{ products: CatalogProduct[]; skipped: string[] }> {
  const rows: Record<string, string>[] = await csv({ flatKeys: true }).fromFile(CSV_FILE);
  const skipped: string[] = [];
  const priced = rows.map(parseRow).filter((p, i) => {
    const reason = rows[i]['Objavljeno'] !== '1' ? 'nije objavljen' : p.price > 0 ? '' : 'nema cenu';
    if (reason) skipped.push(`${p.sku}: ${reason}, ${p.name}`);
    return !reason;
  });
  sortLeftovers(priced);
  return { products: withPlausiblePrices(priced, skipped), skipped };
}
