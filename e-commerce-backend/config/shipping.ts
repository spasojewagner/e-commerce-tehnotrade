/** Delivery is paid up to this order value. The store shows the same rule before the order is placed. */
const FREE_FROM = 50_000;
const FEE = 500;

export const shippingFor = (subtotal: number) => (subtotal >= FREE_FROM ? 0 : FEE);
