export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  /** Department first, then the category inside it */
  categories: string[];
  brand: string;
  images?: string[];
}

export interface ProductQuery {
  search?: string;
  category?: string;
  brands?: string[];
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: string;
  page?: number;
}

export interface ProductPage {
  products: Product[];
  total: number;
  pages: number;
}

export interface Counted {
  name: string;
  count: number;
}

export interface Facets {
  brands: Counted[];
  min: number;
  max: number;
}

export interface Department extends Counted {
  categories: Counted[];
}

export interface CartLine {
  id: string;
  sku: string;
  quantity: number;
}

export interface Contact {
  name: string;
  surname: string;
  email: string;
  phone: string;
}

export interface User extends Contact {
  id: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export type Status = 'pending' | 'processing' | 'completed' | 'cancelled';

export interface Address {
  street: string;
  city: string;
  postalCode: string;
  phone?: string;
  note?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  status: Status;
  /** Empty when the account was deleted */
  customer: Contact | null;
  /** A product is empty when it has left the catalog */
  items: { product: { sku: string; name: string } | null; quantity: number; price: number }[];
  address: Address;
  shipping: number;
  total: number;
}

export interface Stats {
  days: { day: string; total: number; orders: number }[];
  statuses: Partial<Record<Status, number>>;
  best: { sku: string; name: string; quantity: number; total: number }[];
}

export interface Paged<T> {
  rows: T[];
  total: number;
  pages: number;
}

/** What the store needs from its data. The Express server and the demo both provide it. */
export interface Api {
  products(query: ProductQuery): Promise<ProductPage>;
  facets(query: Pick<ProductQuery, 'search' | 'category'>): Promise<Facets>;
  departments(): Promise<Department[]>;
  product(sku: string): Promise<Product>;

  me(): Promise<User | null>;
  signIn(email: string, password: string): Promise<User>;
  signUp(details: Contact & { password: string; terms: boolean }): Promise<User>;
  signOut(): Promise<void>;
  saveProfile(details: Contact): Promise<User>;

  cart(): Promise<CartLine[]>;
  saveCart(lines: CartLine[]): Promise<void>;
  placeOrder(lines: CartLine[], address: Address): Promise<Order>;
  myOrders(user: User): Promise<Order[]>;
  withdrawOrder(id: string): Promise<void>;

  allOrders(query: { status?: Status; page: number }): Promise<Paged<Order>>;
  setStatus(id: string, status: Status): Promise<void>;
  stats(): Promise<Stats>;
  customers(query: { search?: string; page: number }): Promise<Paged<User>>;
}
