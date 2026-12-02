import { Router } from 'express';
import {
  createTeleconsultation,
  getTeleconsultations,
  getTeleconsultationById,
  updateTeleconsultation,
  completeTeleconsultation,
} from '../controllers/teleconsultation.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getTeleconsultations);
router.post('/', createTeleconsultation);
router.get('/:id', getTeleconsultationById);
router.put('/:id', updateTeleconsultation);
router.put('/:id/complete', completeTeleconsultation);

export default router;
