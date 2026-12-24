import express from 'express';
import { getCart, saveCart } from '../controllers/cartController';
import { protectRoute } from '../midleware/auth';

const router = express.Router();

router.get('/', protectRoute, getCart);
router.put('/', protectRoute, saveCart);

export default router;
