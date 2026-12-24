import type { Address, Api, CartLine, Contact, Order, Product, Status, User } from './types';

const BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:4000' : '');

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new HttpError(0, 'Nema veze sa serverom. Proveri internet i pokušaj ponovo.');
  });
  const data = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) throw new HttpError(response.status, data?.message ?? data?.error ?? 'Server trenutno ne odgovara. Pokušaj ponovo.');
  return data as T;
}

const params = (values: Record<string, string | number | boolean | undefined>) =>
  new URLSearchParams(Object.entries(values).flatMap(([key, value]) => (value ? [[key, String(value)]] : []))).toString();

type WithMongoId<T> = Omit<T, 'id'> & { _id: string };

interface ServerOrder {
  _id: string;
  createdAt: string;
  status: Status;
  user: Contact | null;
  items: { product: { sku: string; name: string } | null; quantity: number; priceAtTime: number }[];
  shippingAddress: Address;
  shipping?: number;
  totalAmount: number;
}

const toProduct = ({ _id, ...product }: WithMongoId<Product>): Product => ({ id: _id, ...product });

// Sign-in answers with `id`, the other account routes with `_id`.
const toUser = (user: User & { _id?: string }): User => ({ ...user, id: user.id ?? user._id });

const toOrder = (order: ServerOrder): Order => ({
  id: order._id,
  createdAt: order.createdAt,
  status: order.status,
  customer: order.user,
  items: order.items.map(({ product, quantity, priceAtTime }) => ({ product, quantity, price: priceAtTime })),
  address: order.shippingAddress,
  shipping: order.shipping ?? 0,
  total: order.totalAmount,
});

export const http: Api = {
  async products({ search, category, brands, min, max, inStock, sort, page }) {
    const query = params({ search, category, brand: brands?.join(','), minPrice: min, maxPrice: max, inStock, sort, page });
    const data = await call<{ products: WithMongoId<Product>[]; total: number; pages: number }>('GET', `/products?${query}`);
    return { ...data, products: data.products.map(toProduct) };
  },
  facets: ({ search, category }) => call('GET', `/products/facets?${params({ search, category })}`),
  departments: () => call('GET', '/products/departments'),
  product: async (sku) => toProduct(await call('GET', `/products/sku/${encodeURIComponent(sku)}`)),

  me: async () => {
    const { user } = await call<{ user: User | null }>('GET', '/users/check-auth');
    return user && toUser(user);
  },
  signIn: async (email, password) => toUser((await call<{ user: User }>('POST', '/users/login', { email, password })).user),
  signUp: async (details) => toUser((await call<{ user: User }>('POST', '/users/register', details)).user),
  signOut: () => call('POST', '/users/logout'),
  saveProfile: async ({ name, surname, email, phone }) =>
    toUser((await call<{ user: User }>('PUT', '/users/update-profile', { name, surname, email, phone })).user),

  cart: () => call<CartLine[]>('GET', '/cart'),
  saveCart: (lines) => call('PUT', '/cart', { items: lines.map(({ id, quantity }) => ({ id, quantity })) }),
  placeOrder: async (lines, address) => {
    const items = lines.map(({ id, quantity }) => ({ product: id, quantity }));
    return toOrder((await call<{ order: ServerOrder }>('POST', '/orders', { items, shippingAddress: address })).order);
  },
  myOrders: async (user) => (await call<{ orders: ServerOrder[] }>('GET', `/orders/user/${user.id}`)).orders.map(toOrder),
  withdrawOrder: (id) => call('DELETE', `/orders/${id}`),

  async allOrders({ status, page }) {
    const data = await call<{ orders: ServerOrder[]; pagination: { totalPages: number; totalOrders: number } }>(
      'GET',
      `/orders/admin/all?${params({ status, page, limit: 20 })}`,
    );
    return { rows: data.orders.map(toOrder), total: data.pagination.totalOrders, pages: data.pagination.totalPages };
  },
  setStatus: (id, status) => call('PUT', `/orders/${id}/status`, { status }),
  stats: () => call('GET', '/orders/admin/stats'),
  async customers({ search, page }) {
    const data = await call<{ users: User[]; pagination: { totalPages: number; totalUsers: number } }>(
      'GET',
      `/users?${params({ search, page, limit: 20 })}`,
    );
    return { rows: data.users.map(toUser), total: data.pagination.totalUsers, pages: data.pagination.totalPages };
  },
};
