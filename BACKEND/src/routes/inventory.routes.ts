import { Router } from 'express';
import {
  getInventory,
  createInventoryItem,
  updateStockQuantity,
  getLowStockItems,
} from '../controllers/inventory.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getInventory);
router.post('/', createInventoryItem);
router.get('/low-stock', getLowStockItems);
router.put('/:id/stock', updateStockQuantity);

export default router;
