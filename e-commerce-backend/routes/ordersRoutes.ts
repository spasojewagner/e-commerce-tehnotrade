import express from 'express';
import {
  createOrder,
  deleteOrder,
  getAllOrders,
  getOrderById,
  getStats,
  getUserOrders,
  updateOrderStatus,
} from '../controllers/ordersController';
import { protectRoute } from '../midleware/auth';
import { authorizeRoles } from '../midleware/authorize';

const router = express.Router();
router.use(protectRoute);

router.get('/admin/all', authorizeRoles('admin'), getAllOrders);
router.get('/admin/stats', authorizeRoles('admin'), getStats);
router.put('/:orderId/status', authorizeRoles('admin'), updateOrderStatus);

router.post('/', createOrder);
router.get('/user/:userId', getUserOrders);
router.delete('/:orderId', deleteOrder);
router.get('/:orderId', getOrderById);

export default router;
