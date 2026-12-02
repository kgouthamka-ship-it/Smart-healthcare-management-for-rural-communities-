import { Router } from 'express';
import { getAlerts, acknowledgeAlert, resolveAlert, escalateAlert, getAlertStats } from '../controllers/alert.controller';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

router.get('/', getAlerts);
router.get('/stats', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), getAlertStats);
router.put('/:id/acknowledge', authorize(UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), acknowledgeAlert);
router.put('/:id/resolve', authorize(UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), resolveAlert);
router.put('/:id/escalate', authorize(UserRole.HEALTHCARE_WORKER), escalateAlert);

export default router;
