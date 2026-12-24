import { Request, Response } from 'express';
import { FilterQuery } from 'mongoose';
import { IProduct, Product } from '../models/products';

const PAGE_SIZE = 24;
const SORTS: Record<string, Record<string, 1 | -1>> = {
  price: { price: 1 },
  '-price': { price: -1 },
};

// Shoppers type "frizider" and "caj"; the catalog says "Frižider" and "Čaj".
const ACCENTS: Record<string, string> = { c: '[cčć]', s: '[sš]', z: '[zž]', d: '[dđ]' };
const wordPattern = (word: string) =>
  word
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[cszd]/g, (letter) => ACCENTS[letter]);

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const searchWords = (query: Request['query']) => text(query.search).split(/\s+/).filter(Boolean).slice(0, 8);

/** The part of a search that also decides which brands and prices are offered as filters. */
function scope(query: Request['query']): FilterQuery<IProduct> {
  const words = searchWords(query);
  return {
    ...(text(query.category) && { categories: text(query.category) }),
    ...(words.length && {
      $and: words.map((word) => {
        const pattern = new RegExp(wordPattern(word), 'i');
        return { $or: [{ name: pattern }, { sku: pattern }, { brand: pattern }] };
      }),
    }),
  };
}

function filters(query: Request['query']): FilterQuery<IProduct> {
  const brands = text(query.brand).split(',').filter(Boolean);
  const [min, max] = [Number(query.minPrice), Number(query.maxPrice)];
  return {
    ...scope(query),
    ...(brands.length && { brand: { $in: brands } }),
    ...((min > 0 || max > 0) && { price: { ...(min > 0 && { $gte: min }), ...(max > 0 && { $lte: max }) } }),
    ...(query.inStock === 'true' && { stock: { $gt: 0 } }),
  };
}

const fail = (res: Response, error: unknown) => {
  console.error(error);
  res.status(500).json({ message: 'Greška na serveru' });
};

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const query = filters(req.query);
    const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
    const sort = SORTS[text(req.query.sort)];
    const [first] = searchWords(req.query);
    const [found, total] = await Promise.all([
      // What can be bought comes first, then the chosen order. Without one, a search for "usisivac" shows
      // vacuum cleaners before the bags for them. The SKU keeps pages stable between equal prices.
      Product.aggregate([
        { $match: query },
        {
          $addFields: {
            available: { $gt: ['$stock', 0] },
            named: !sort && first ? { $regexMatch: { input: '$name', regex: `^${wordPattern(first)}`, options: 'i' } } : false,
          },
        },
        { $sort: { available: -1, named: -1, ...(sort ?? { name: 1 }), sku: 1 } },
        { $skip: (page - 1) * PAGE_SIZE },
        { $limit: PAGE_SIZE },
        { $unset: ['available', 'named'] },
      ]),
      Product.countDocuments(query),
    ]);
    res.json({ products: found, total, pages: Math.ceil(total / PAGE_SIZE) });
  } catch (error) {
    fail(res, error);
  }
};

export const getFacets = async (req: Request, res: Response): Promise<void> => {
  try {
    const [facets] = await Product.aggregate([
      { $match: scope(req.query) },
      {
        $facet: {
          brands: [
            { $match: { brand: { $ne: '' } } },
            { $group: { _id: '$brand', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $project: { _id: 0, name: '$_id', count: 1 } },
          ],
          price: [{ $group: { _id: null, min: { $min: '$price' }, max: { $max: '$price' } } }],
        },
      },
    ]);
    res.json({ brands: facets.brands, min: facets.price[0]?.min ?? 0, max: facets.price[0]?.max ?? 0 });
  } catch (error) {
    fail(res, error);
  }
};

export const getDepartments = async (_req: Request, res: Response): Promise<void> => {
  try {
    const departments = await Product.aggregate([
      { $group: { _id: { $slice: ['$categories', 2] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      {
        $group: {
          _id: { $arrayElemAt: ['$_id', 0] },
          count: { $sum: '$count' },
          categories: { $push: { name: { $arrayElemAt: ['$_id', 1] }, count: '$count' } },
        },
      },
      { $sort: { count: -1 } },
      { $project: { _id: 0, name: '$_id', count: 1, categories: { $filter: { input: '$categories', cond: '$$this.name' } } } },
    ]);
    res.json(departments.filter((d) => d.name));
  } catch (error) {
    fail(res, error);
  }
};

export const getProductBySku = async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findOne({ sku: req.params.sku });
    if (!product) {
      res.status(404).json({ message: 'Proizvod nije pronađen' });
      return;
    }
    res.json(product);
  } catch (error) {
    fail(res, error);
  }
};
