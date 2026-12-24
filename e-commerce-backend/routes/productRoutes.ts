import express from 'express';
import { getDepartments, getFacets, getProductBySku, getProducts } from '../controllers/productController';

const router = express.Router();

// ?search=&category=&brand=HP,Asus&minPrice=&maxPrice=&inStock=true&sort=price|-price&page=
router.get('/', getProducts);
// Brands and price range for the same ?search= and ?category=
router.get('/facets', getFacets);
router.get('/departments', getDepartments);
router.get('/sku/:sku', getProductBySku);

export default router;
