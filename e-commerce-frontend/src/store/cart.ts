import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartLine, Product } from '../api/types';

interface CartState {
  lines: CartLine[];
  /** What was just added, for the message at the bottom of the page */
  added: { sku: string; name: string; at: number } | null;
  add(product: Product, quantity?: number): void;
  setQuantity(sku: string, quantity: number): void;
  remove(sku: string): void;
  replace(lines: CartLine[]): void;
  dismiss(): void;
}

/** Lives in the browser, so a cart needs no account. CartSync keeps a copy on the account once someone signs in. */
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      added: null,
      add: (product, quantity = 1) =>
        set(({ lines }) => {
          const before = lines.find((line) => line.sku === product.sku)?.quantity ?? 0;
          const line = { id: product.id, sku: product.sku, quantity: Math.min(before + quantity, product.stock) };
          return {
            lines: before ? lines.map((l) => (l.sku === product.sku ? line : l)) : [...lines, line],
            added: { sku: product.sku, name: product.name, at: Date.now() },
          };
        }),
      setQuantity: (sku, quantity) => set(({ lines }) => ({ lines: lines.map((l) => (l.sku === sku ? { ...l, quantity } : l)) })),
      remove: (sku) => set(({ lines }) => ({ lines: lines.filter((l) => l.sku !== sku) })),
      replace: (lines) => set({ lines }),
      dismiss: () => set({ added: null }),
    }),
    { name: 'tehnotrade-cart', partialize: ({ lines }) => ({ lines }) },
  ),
);

/** Both carts after signing in: every product once, with the larger quantity. */
export function mergeCarts(here: CartLine[], account: CartLine[]): CartLine[] {
  const merged = new Map(account.map((line) => [line.sku, line]));
  for (const line of here) {
    const other = merged.get(line.sku);
    merged.set(line.sku, other && other.quantity > line.quantity ? other : line);
  }
  return [...merged.values()];
}
