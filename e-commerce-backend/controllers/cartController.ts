import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../midleware/auth';
import { Product } from '../models/products';
import User from '../models/User';

const MAX_LINES = 100;

// Products that left the catalog are dropped from the answer.
const lines = (cart: { product: unknown; quantity: number }[]) =>
  cart.flatMap(({ product, quantity }) => {
    const found = product as { _id: unknown; sku: string } | null;
    return found ? [{ id: String(found._id), sku: found.sku, quantity }] : [];
  });

export const getCart = async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findById(req.user!.id).populate('cart.product', 'sku');
  if (!user) {
    res.status(404).json({ message: 'Korisnik nije pronađen' });
    return;
  }
  res.json(lines(user.cart));
};

/** Saves the whole cart, so the browser and the account can't drift apart. */
export const saveCart = async (req: AuthRequest, res: Response): Promise<void> => {
  const items: unknown = req.body?.items;
  const valid =
    Array.isArray(items) &&
    items.length <= MAX_LINES &&
    items.every((i) => mongoose.isValidObjectId(i?.id) && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity < 1000);
  if (!valid) {
    res.status(400).json({ message: 'Neispravna korpa' });
    return;
  }

  const quantities = new Map((items as { id: string; quantity: number }[]).map((i) => [i.id, i.quantity]));
  const existing = await Product.find({ _id: { $in: [...quantities.keys()] } }).select('_id');
  const cart = existing.map((p) => ({ product: p._id, quantity: quantities.get(String(p._id))! }));
  await User.updateOne({ _id: req.user!.id }, { cart });
  res.status(204).end();
};
