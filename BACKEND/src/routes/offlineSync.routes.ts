import { Router } from 'express';
import { syncOfflineBatch } from '../controllers/offlineSync.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/batch', syncOfflineBatch);

export default router;
