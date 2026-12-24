import { beforeAll, describe, expect, it } from 'vitest';
import { CatalogProduct, parseCategories, readCatalog, restoreLetters } from '../scripts/catalog';

describe('the WooCommerce export', () => {
  let products: CatalogProduct[];
  let skipped: string[];
  beforeAll(async () => {
    ({ products, skipped } = await readCatalog());
  });
  const bySku = (sku: string) => products.find((p) => p.sku === sku);

  it('gives every product a price, a department and a unique SKU', () => {
    expect(products).toHaveLength(3218);
    expect(products.every((p) => p.price > 0 && Number.isInteger(p.price) && p.categories.length > 0)).toBe(true);
    expect(new Set(products.map((p) => p.sku)).size).toBe(products.length);
  });

  it('leaves out obvious price mistakes and says so', () => {
    expect(bySku('O55S949GUS')).toBeUndefined();
    expect(skipped.join('\n')).toContain('cena 26 din, Televizor TESLA O55S949GUS');
    expect(products.length + skipped.length).toBe(3225);
  });

  it('reads decimal commas, stock and separate pictures', () => {
    expect(bySku('RS0903ME')).toMatchObject({ price: 12601, brand: 'Tesla', categories: ['Bela tehnika', 'Frižideri'] });
    expect(products.flatMap((p) => p.images).every((url) => /^https?:[^,]+$/.test(url))).toBe(true);
  });

  it('files unsorted products next to similar ones', () => {
    const glasses = products.filter((p) => /^Zaštitne naočare/.test(p.name));
    expect(glasses.length).toBeGreaterThan(20);
    expect(new Set(glasses.map((p) => p.categories[0]))).toEqual(new Set(['Naočare']));
  });
});

it('keeps commas that belong to a name and takes the deepest category', () => {
  expect(parseCategories('TV\\, audio\\, video i foto, TV\\, audio\\, video i foto > Audio oprema > Slušalice')).toEqual([
    'TV, audio, video i foto',
    'Slušalice',
  ]);
  expect(parseCategories('Некатегоризовано')).toEqual([]);
});

it('puts Serbian letters back without touching model names', () => {
  expect(restoreLetters('Bežicni usisivac/kuca/žicne')).toBe('Bežični usisivač/kuća/žične');
  expect(restoreLetters('Pločice PICASSO Ruch')).toBe('Pločice PICASSO Ruch');
});
