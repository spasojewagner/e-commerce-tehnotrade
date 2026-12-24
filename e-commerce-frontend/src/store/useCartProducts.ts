import { useQueries } from '@tanstack/react-query';
import { productQuery } from '../api/queries';
import { shippingFor } from '../lib/shipping';
import { useCart } from './cart';

/** The cart with current prices and stock. */
export function useCartProducts() {
  const lines = useCart((cart) => cart.lines);
  const results = useQueries({ queries: lines.map((line) => productQuery(line.sku)) });
  const items = lines.map((line, i) => ({ ...line, product: results[i].data, gone: results[i].isError }));
  const subtotal = items.reduce((sum, { product, quantity }) => sum + (product?.price ?? 0) * quantity, 0);
  const shipping = shippingFor(subtotal);
  return {
    items,
    subtotal,
    shipping,
    total: subtotal + shipping,
    isPending: results.some((result) => result.isPending),
    /** Something has sold out, or has less left than the cart asks for */
    blocked: items.some(({ product, quantity, gone }) => gone || (product && product.stock < quantity)),
  };
}
