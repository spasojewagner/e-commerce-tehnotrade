import { writeFileSync } from 'fs';
import path from 'path';
import { readCatalog } from './catalog';

const FILE = path.resolve(__dirname, '../../e-commerce-frontend/public/catalog.json');

/** The catalog for the demo, which runs without this server. The shop's old picture links are dead, so they stay out. */
readCatalog().then(({ products }) => {
  const demo = products.map(({ sku, name, description, price, stock, categories, brand }) => ({
    sku,
    name,
    ...(description && { description }),
    price,
    stock,
    categories,
    brand,
  }));
  writeFileSync(FILE, JSON.stringify(demo));
  console.log(`${demo.length} proizvoda u ${FILE}`);
});
