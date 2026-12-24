export const productLink = (sku: string) => `/product/${encodeURIComponent(sku)}`;
export const categoryLink = (name: string) => `/products?category=${encodeURIComponent(name)}`;
export const brandLink = (name: string) => `/products?brand=${encodeURIComponent(name)}`;
export const searchLink = (text: string) => `/products?search=${encodeURIComponent(text)}`;
