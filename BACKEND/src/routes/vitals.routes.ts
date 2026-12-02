import { Router } from 'express';
import { createVitalReading, getPatientVitals, getLatestVitals } from '../controllers/vitals.controller';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

router.post('/', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), createVitalReading);
router.get('/patient/:patientId', getPatientVitals);
router.get('/patient/:patientId/latest', getLatestVitals);

export default router;
