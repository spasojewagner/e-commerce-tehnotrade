import 'dotenv/config';
import mongoose from 'mongoose';
import { Product } from '../models/products';
import { readCatalog } from './catalog';

async function run() {
  const { products, skipped } = await readCatalog();
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/e-commerce');
  // Matched by SKU, so ids in existing carts and orders keep working.
  await Product.bulkWrite(products.map((p) => ({ updateOne: { filter: { sku: p.sku }, update: { $set: p }, upsert: true } })));
  const { deletedCount } = await Product.deleteMany({ sku: { $nin: products.map((p) => p.sku) } });
  console.log(`Uvezeno proizvoda: ${products.length}, uklonjeno starih: ${deletedCount}`);
  if (skipped.length) console.log(`Preskočeno:\n  ${skipped.join('\n  ')}`);
  await mongoose.disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
