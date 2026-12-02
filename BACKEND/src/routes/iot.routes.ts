import { Router } from 'express';
import { registerDevice, getDevices, updateDevice, deleteDevice } from '../controllers/iot.controller';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

router.post('/', authorize(UserRole.ADMIN, UserRole.HEALTHCARE_WORKER), registerDevice);
router.get('/', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), getDevices);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.HEALTHCARE_WORKER), updateDevice);
router.delete('/:id', authorize(UserRole.ADMIN), deleteDevice);

export default router;
