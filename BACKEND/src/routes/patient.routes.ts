import { Router } from 'express';
import {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
  getHighRiskPatients,
} from '../controllers/patient.controller';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

router.post('/', authorize(UserRole.ADMIN, UserRole.HEALTHCARE_WORKER), createPatient);
router.get('/', getPatients);
router.get('/high-risk', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), getHighRiskPatients);
router.get('/:id', getPatientById);
router.put('/:id', authorize(UserRole.ADMIN, UserRole.DOCTOR, UserRole.HEALTHCARE_WORKER), updatePatient);
router.delete('/:id', authorize(UserRole.ADMIN), deletePatient);

export default router;
