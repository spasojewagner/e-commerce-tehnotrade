/** The server charges by the same rule (e-commerce-backend/config/shipping.ts). */
export const FREE_FROM = 50_000;
export const FEE = 500;

export const shippingFor = (subtotal: number) => (subtotal >= FREE_FROM ? 0 : FEE);
