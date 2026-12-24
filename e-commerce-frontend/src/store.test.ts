import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { demo } from './api/demo';
import type { Product } from './api/types';
import { pictureOf } from './lib/pictures';
import room from './lib/room.json';
import { describe as split, plural } from './lib/text';
import { mergeCarts } from './store/cart';

const catalog: Product[] = JSON.parse(readFileSync('public/catalog.json', 'utf8'));
const address = { street: 'Glavna 1', city: 'Čačak', postalCode: '32000' };

beforeAll(() => {
  globalThis.fetch = async () => new Response(JSON.stringify(catalog));
});

it('filters like the server: in stock first, brands joined, Serbian letters optional', async () => {
  const { products, total } = await demo.products({ search: 'frizider', brands: ['Bosch', 'Tesla'], max: 60_000, sort: 'price' });
  expect(total).toBeGreaterThan(5);
  expect(products.every((p) => ['Bosch', 'Tesla'].includes(p.brand) && p.price <= 60_000)).toBe(true);
  const available = products.filter((p) => p.stock > 0);
  expect(products.slice(0, available.length)).toEqual(available);
  expect(available.map((p) => p.price)).toEqual(available.map((p) => p.price).sort((a, b) => a - b));
  expect((await demo.products({ search: 'usisivac' })).products[0].name).toMatch(/^Usisivač/);
});

it('counts every product once in the departments', async () => {
  const departments = await demo.departments();
  expect(departments.reduce((sum, d) => sum + d.count, 0)).toBe(catalog.length);
});

it('takes ordered goods off the stock, charges delivery and gives the goods back', async () => {
  const cheap = catalog.find((p) => p.stock > 3 && p.price < 10_000)!;
  const line = { id: cheap.sku, sku: cheap.sku, quantity: 2 };
  await expect(demo.placeOrder([{ ...line, quantity: cheap.stock + 1 }], address)).rejects.toThrow('Nedovoljno na stanju');

  const order = await demo.placeOrder([line], address);
  expect(order).toMatchObject({ shipping: 500, total: cheap.price * 2 + 500, status: 'pending' });
  expect((await demo.product(cheap.sku)).stock).toBe(cheap.stock - 2);

  await demo.setStatus(order.id, 'processing');
  await expect(demo.withdrawOrder(order.id)).rejects.toThrow('već u obradi');
  await demo.setStatus(order.id, 'cancelled');
  expect((await demo.product(cheap.sku)).stock).toBe(cheap.stock);
  await expect(demo.setStatus(order.id, 'pending')).rejects.toThrow('Otkazana');
});

it('adds up the admin overview from the same orders it lists', async () => {
  const { days, statuses } = await demo.stats();
  const all = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const result = await demo.allOrders({ page });
    pages = result.pages;
    all.push(...result.rows);
  }
  expect(Object.values(statuses).reduce((a, b) => a + b, 0)).toBe(all.length);
  const sold = all.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);
  expect(days.reduce((sum, d) => sum + d.total, 0)).toBe(sold);
});

it('splits a name into a title and specs without breaking speeds and ratings', () => {
  expect(split('Laptop HP 14-ep0022nm DOS/14"FHD AG IPS/i7-1355U/16GB/crna')).toEqual({
    title: 'Laptop HP 14-ep0022nm DOS',
    specs: ['14"FHD AG IPS', 'i7-1355U', '16GB', 'crna'],
  });
  expect(split('Switch TP-LINK/10/100/1000Mbps/LAN').specs).toEqual(['10/100/1000Mbps', 'LAN']);
  expect(split('Klima TESLA/A++/A+/-15/bela').specs).toEqual(['A++', 'A+/-15', 'bela']);
  expect(split('Aspirator TESLA/400m3/h/inox').specs).toEqual(['400m3/h', 'inox']);
  expect(split('Procesor AMD/12C/24T/170W').specs).toEqual(['12C/24T', '170W']);
  expect(split('Veš mašina TESLA/6kg/1000 obrtaja').specs).toEqual(['6kg', '1000 obrtaja']);
});

it('has a picture for every category', () => {
  const pictures = new Set([...catalog.map((p) => pictureOf(p.categories)), ...room.map((o) => o.picture)]);
  for (const picture of pictures) expect(existsSync(`public/models/${picture}.avif`), picture).toBe(true);
});

it('joins two carts and speaks Serbian plurals', () => {
  const line = (sku: string, quantity: number) => ({ id: sku, sku, quantity });
  expect(mergeCarts([line('a', 1), line('b', 2)], [line('a', 3)])).toEqual([line('a', 3), line('b', 2)]);
  expect([1, 3, 5, 21].map((n) => plural(n, 'komad', 'komada', 'komada!'))).toEqual(['1 komad', '3 komada', '5 komada!', '21 komad']);
});
