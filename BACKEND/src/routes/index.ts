import { Router } from 'express';
import authRoutes from './auth.routes';
import patientRoutes from './patient.routes';
import vitalsRoutes from './vitals.routes';
import iotRoutes from './iot.routes';
import alertRoutes from './alert.routes';
import appointmentRoutes from './appointment.routes';
import teleconsultationRoutes from './teleconsultation.routes';
import inventoryRoutes from './inventory.routes';
import offlineSyncRoutes from './offlineSync.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/patients', patientRoutes);
router.use('/vitals', vitalsRoutes);
router.use('/iot-devices', iotRoutes);
router.use('/alerts', alertRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/teleconsultations', teleconsultationRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/offline-sync', offlineSyncRoutes);

export default router;

