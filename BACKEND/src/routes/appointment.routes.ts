import { Router } from 'express';
import { createAppointment, getAppointments, updateAppointmentStatus } from '../controllers/appointment.controller';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

router.post('/', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), createAppointment);
router.get('/', getAppointments);
router.put('/:id/status', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), updateAppointmentStatus);

export default router;
