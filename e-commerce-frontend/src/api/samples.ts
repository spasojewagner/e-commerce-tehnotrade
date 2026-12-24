import { shippingFor } from '../lib/shipping';
import type { Order, Product, Status, User } from './types';

/** Invented people and orders, so the demo's admin pages have something to show. */
const PEOPLE = [
  ['Milica', 'Jovanović', 'Novi Sad', '21000', 'Zmaj Jovina 11'],
  ['Nemanja', 'Radovanović', 'Čačak', '32000', 'Gradsko šetalište 4'],
  ['Jelena', 'Stanković', 'Niš', '18000', 'Obrenovićeva 27'],
  ['Stefan', 'Ilić', 'Beograd', '11000', 'Bulevar despota Stefana 60'],
  ['Teodora', 'Marković', 'Kragujevac', '34000', 'Kralja Petra I 19'],
  ['Vukašin', 'Đorđević', 'Subotica', '24000', 'Korzo 8'],
  ['Ana', 'Petrović', 'Užice', '31000', 'Dimitrija Tucovića 52'],
  ['Luka', 'Nikolić', 'Zrenjanin', '23000', 'Kralja Aleksandra 5'],
  ['Sara', 'Živković', 'Kraljevo', '36000', 'Omladinska 14'],
];
const DAY = 24 * 60 * 60 * 1000;

// Always the same numbers, so the samples don't change while someone is looking at them.
function random(seed: number) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

const slug = (text: string) => text.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/\p{M}/gu, '');

export const sampleCustomers = (): User[] =>
  PEOPLE.map(([name, surname], i) => ({
    id: `primer-kupac-${i + 1}`,
    name,
    surname,
    email: `${slug(name)}.${slug(surname)}@example.com`,
    phone: `060 000 000${i + 1}`,
    role: 'user',
    createdAt: new Date(Date.now() - (34 + i * 23) * DAY).toISOString(),
  }));

export function sampleOrders(catalog: Product[]): Order[] {
  const next = random(20);
  const affordable = catalog.filter((p) => p.stock > 5 && p.price > 1500 && p.price < 90_000);
  if (!affordable.length) return [];
  const customers = sampleCustomers();
  const midnight = new Date().setHours(0, 0, 0, 0);
  return Array.from({ length: 34 }, (_, i) => {
    const daysAgo = Math.floor((i * 29) / 34) + 1;
    const who = Math.floor(next() * PEOPLE.length);
    const items = Array.from({ length: next() < 0.7 ? 1 : 2 }, () => {
      const { sku, name, price } = affordable[Math.floor(next() * affordable.length)];
      return { product: { sku, name }, quantity: price < 6000 && next() < 0.4 ? 2 : 1, price };
    });
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = shippingFor(subtotal);
    const status: Status = daysAgo <= 2 ? 'pending' : daysAgo <= 5 ? 'processing' : next() < 0.1 ? 'cancelled' : 'completed';
    const [, , city, postalCode, street] = PEOPLE[who];
    return {
      id: `primer-${i + 1}`,
      createdAt: new Date(midnight - daysAgo * DAY + (8 + next() * 13) * 60 * 60 * 1000).toISOString(),
      status,
      customer: customers[who],
      items,
      address: { street, city, postalCode, phone: customers[who].phone },
      shipping,
      total: subtotal + shipping,
    };
  });
}
