/** Shoppers type "frizider"; the catalog says "Frižider". */
export const fold = (text: string) =>
  text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');

const numbers = new Intl.NumberFormat('sr-Latn-RS');
export const number = (value: number) => numbers.format(value);
export const din = (value: number) => `${numbers.format(value)}\u00a0din`;

const plurals = new Intl.PluralRules('sr-Latn-RS');
/** plural(3, 'komad', 'komada', 'komada') */
export const plural = (n: number, one: string, few: string, many: string) =>
  `${number(n)} ${{ one, few, other: many }[plurals.select(n) as 'one' | 'few' | 'other']}`;
export const products = (n: number) => plural(n, 'proizvod', 'proizvoda', 'proizvoda');

const days = new Intl.DateTimeFormat('sr-Latn-RS', { day: 'numeric', month: 'numeric', year: 'numeric' });
export const date = (iso: string) => days.format(new Date(iso));

// A slash also belongs to 10/100/1000Mbps, 100MB/s, 400m3/h, 12C/24T and A+/-20.
const SEPARATOR = /(?<!\b10(?=\/100\b))(?<!\b100(?=\/1000))\/(?!(?:s|h)\b|-\d|\d+T\b)/;

/** "Laptop HP 14-ep0022nm/14" FHD/16GB/crna" is a title followed by what it can do. */
export function describe(name: string) {
  const [title, ...specs] = name.split(SEPARATOR).map((part) => part.trim());
  return { title, specs: specs.filter(Boolean) };
}

const COLORS: Record<string, string> = {
  crna: '#1b1d22', bela: '#ffffff', siva: '#8b9098', srebrna: '#cfd3d9', plava: '#2f62d9', crvena: '#d22f2f', zelena: '#2f8f4e',
  žuta: '#f2c230', ljubičasta: '#7b4bc4', zlatna: '#d0a955', teget: '#1f2f5c', svetloplava: '#8fc1ea', tamnoplava: '#1c3c86',
  ružičasta: '#f0a3bd', roze: '#f0a3bd', pink: '#f0a3bd', inox: '#b5bac1', bež: '#dccbb0', 'tamno siva': '#4a4d54', antracit: '#3a3d43',
};
export const colorOf = (spec: string): string | undefined => COLORS[spec.toLowerCase()];
