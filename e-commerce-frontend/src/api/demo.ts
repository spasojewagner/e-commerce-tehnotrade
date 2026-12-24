import { shippingFor } from '../lib/shipping';
import { fold } from '../lib/text';
import { sampleCustomers, sampleOrders } from './samples';
import type { Address, Api, Counted, Order, Product, ProductQuery, Status, User } from './types';

/**
 * The store without a server: the real catalog from a file, everything a visitor does kept in their own browser.
 * It follows the same rules as the Express API, so the pages can't tell the difference.
 */
const PAGE = 24;
const ROWS = 20;
const DAY = 24 * 60 * 60 * 1000;

interface Saved {
  role: User['role'];
  profile: Partial<User>;
  orders: Order[];
  /** Sample orders whose status the visitor has changed */
  statuses: Record<string, Status>;
}

const EMPTY: Saved = { role: 'user', profile: {}, orders: [], statuses: {} };
let memory: Saved = EMPTY;

function read(): Saved {
  try {
    memory = { ...EMPTY, ...JSON.parse(localStorage.getItem('tehnotrade-demo') ?? '{}') };
  } catch {
    // Storage can be blocked or damaged. The demo then lasts until the page is closed.
  }
  return memory;
}

function write(change: Partial<Saved>) {
  memory = { ...read(), ...change };
  try {
    localStorage.setItem('tehnotrade-demo', JSON.stringify(memory));
  } catch {
    // see read()
  }
}

type Entry = Product & { words: string };
let loading: Promise<Entry[]> | undefined;

async function load(): Promise<Entry[]> {
  const response = await fetch('/catalog.json');
  if (!response.ok) throw new Error('Katalog se nije učitao. Osveži stranicu.');
  const list: Omit<Product, 'id'>[] = await response.json();
  return list.map((product) => ({ ...product, id: product.sku, words: fold(`${product.name} ${product.sku} ${product.brand}`) }));
}

/** The catalog with what this visitor has ordered taken off the stock. */
async function catalog(): Promise<Entry[]> {
  loading ??= load().catch((error) => {
    loading = undefined;
    throw error;
  });
  const products = await loading;
  const taken = new Map<string, number>();
  for (const order of read().orders) {
    if (order.status === 'cancelled') continue;
    for (const { product, quantity } of order.items) if (product) taken.set(product.sku, (taken.get(product.sku) ?? 0) + quantity);
  }
  return taken.size ? products.map((p) => (taken.has(p.sku) ? { ...p, stock: p.stock - taken.get(p.sku)! } : p)) : products;
}

const searchWords = (search = '') => fold(search).split(/\s+/).filter(Boolean).slice(0, 8);

function inScope({ search, category }: ProductQuery) {
  const words = searchWords(search);
  return (p: Entry) => (!category || p.categories.includes(category)) && words.every((word) => p.words.includes(word));
}

function count(names: string[]): Counted[] {
  const counts = new Map<string, number>();
  for (const name of names) if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, n]) => ({ name, count: n })).sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1));
}

const page = <T>(rows: T[], n: number, size: number) => ({
  rows: rows.slice((n - 1) * size, n * size),
  total: rows.length,
  pages: Math.ceil(rows.length / size),
});

const me = (): User => {
  const { role, profile } = read();
  return {
    id: 'demo',
    name: 'Demo',
    surname: role === 'admin' ? 'Admin' : 'Kupac',
    email: 'demo@example.com',
    phone: '060 000 0000',
    createdAt: new Date().toISOString(),
    ...profile,
    role,
  };
};

async function everyOrder(): Promise<Order[]> {
  const { orders, statuses } = read();
  const samples = sampleOrders(await catalog()).map((order) => ({ ...order, status: statuses[order.id] ?? order.status }));
  return [...orders, ...samples].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

/** Changes the visitor's own order. False when the order is one of the samples. */
function changeOwn(id: string, change: (order: Order) => Order | null) {
  const { orders } = read();
  if (!orders.some((order) => order.id === id)) return false;
  write({ orders: orders.flatMap((order) => (order.id === id ? (change(order) ?? []) : order)) });
  return true;
}

const notHere = () => Promise.reject(new Error('U demo prodavnici nema naloga i lozinki.'));

export const demo: Api & { enterAs(role: User['role']): void } = {
  async products(query) {
    const { brands = [], min = 0, max = 0, inStock, sort, page: n = 1 } = query;
    const scope = inScope(query);
    const found = (await catalog()).filter(
      (p) => scope(p) && (!brands.length || brands.includes(p.brand)) && p.price >= min && (!max || p.price <= max) && (!inStock || p.stock > 0),
    );
    const byPrice = sort === 'price' ? 1 : sort === '-price' ? -1 : 0;
    // Without a chosen order, a search for "usisivac" shows vacuum cleaners before the bags for them.
    const [first] = searchWords(query.search);
    const named = (p: Entry) => Number(!byPrice && !!first && p.words.startsWith(first));
    found.sort(
      (a, b) =>
        Number(b.stock > 0) - Number(a.stock > 0) ||
        named(b) - named(a) ||
        (byPrice ? (a.price - b.price) * byPrice : a.name < b.name ? -1 : a.name > b.name ? 1 : 0) ||
        (a.sku < b.sku ? -1 : 1),
    );
    const { rows, total, pages } = page(found, n, PAGE);
    return { products: rows, total, pages };
  },
  async facets(query) {
    const found = (await catalog()).filter(inScope(query));
    const prices = found.map((p) => p.price);
    return { brands: count(found.map((p) => p.brand)), min: found.length ? Math.min(...prices) : 0, max: found.length ? Math.max(...prices) : 0 };
  },
  async departments() {
    const products = await catalog();
    return count(products.map((p) => p.categories[0])).map((department) => ({
      ...department,
      categories: count(products.filter((p) => p.categories[0] === department.name).map((p) => p.categories[1])),
    }));
  },
  async product(sku) {
    const product = (await catalog()).find((p) => p.sku === sku);
    if (!product) throw new Error('Proizvod nije pronađen');
    return product;
  },

  me: async () => me(),
  enterAs: (role) => write({ role }),
  signIn: notHere,
  signUp: notHere,
  signOut: async () => {},
  async saveProfile(profile) {
    write({ profile });
    return me();
  },

  // The cart already lives in this browser, see store/cart.ts.
  cart: async () => [],
  saveCart: async () => {},

  async placeOrder(lines, address: Address) {
    const products = await catalog();
    const items = lines.map(({ sku, quantity }) => {
      const product = products.find((p) => p.sku === sku);
      if (!product) throw new Error('Jedan proizvod iz korpe više nije u ponudi.');
      if (product.stock < quantity) {
        throw new Error(`Nedovoljno na stanju za proizvod ${product.name}. Dostupno: ${product.stock}, traženo: ${quantity}`);
      }
      return { product: { sku, name: product.name }, quantity, price: product.price };
    });
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = shippingFor(subtotal);
    const now = new Date();
    const order: Order = {
      id: `demo-${now.getTime()}`,
      createdAt: now.toISOString(),
      status: 'pending',
      customer: me(),
      items,
      address,
      shipping,
      total: subtotal + shipping,
    };
    write({ orders: [order, ...read().orders] });
    return order;
  },
  myOrders: async () => read().orders,
  async withdrawOrder(id) {
    changeOwn(id, (order) => {
      if (order.status !== 'pending') throw new Error('Porudžbina je već u obradi i ne može se obrisati');
      return null;
    });
  },

  async allOrders({ status, page: n }) {
    return page((await everyOrder()).filter((order) => !status || order.status === status), n, ROWS);
  },
  async setStatus(id, status) {
    const allowed = (order: { status: Status }) => {
      if (order.status === 'cancelled' && status !== 'cancelled') throw new Error('Otkazana porudžbina ne može ponovo da se otvori');
    };
    const own = changeOwn(id, (order) => {
      allowed(order);
      return { ...order, status };
    });
    if (own) return;
    const sample = (await everyOrder()).find((order) => order.id === id);
    if (!sample) throw new Error('Porudžbina nije pronađena');
    allowed(sample);
    write({ statuses: { ...read().statuses, [id]: status } });
  },
  async stats() {
    const orders = await everyOrder();
    const recent = orders.filter((o) => o.status !== 'cancelled' && Date.parse(o.createdAt) > Date.now() - 30 * DAY);
    const days = new Map<string, { day: string; total: number; orders: number }>();
    const best = new Map<string, { sku: string; name: string; quantity: number; total: number }>();
    for (const order of recent) {
      const key = new Date(order.createdAt).toLocaleDateString('sv');
      const day = days.get(key) ?? { day: key, total: 0, orders: 0 };
      days.set(key, { ...day, total: day.total + order.total, orders: day.orders + 1 });
      for (const { product, quantity, price } of order.items) {
        if (!product) continue;
        const line = best.get(product.sku) ?? { ...product, quantity: 0, total: 0 };
        best.set(product.sku, { ...line, quantity: line.quantity + quantity, total: line.total + quantity * price });
      }
    }
    return {
      days: [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1)),
      statuses: Object.fromEntries(count(orders.map((o) => o.status)).map(({ name, count: n }) => [name, n])),
      best: [...best.values()].sort((a, b) => b.total - a.total).slice(0, 5),
    };
  },
  async customers({ search, page: n }) {
    const words = searchWords(search);
    const found = [me(), ...sampleCustomers()].filter((c) => words.every((word) => fold(`${c.name} ${c.surname} ${c.email}`).includes(word)));
    return page(found, n, ROWS);
  },
};
