import { Response } from 'express';
import { Teleconsultation, ConsultationStatus } from '../models/Teleconsultation';
import { Patient } from '../models/Patient';
import { UserRole } from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/audit.service';

export const createTeleconsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const roomId = `room-${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 5)}`;
    const teleconsultation = await Teleconsultation.create({
      ...req.body,
      roomId,
      ashaWorkerId: req.user?.role === UserRole.HEALTHCARE_WORKER ? req.user.id : req.body.ashaWorkerId,
    });

    await AuditService.log(
      req.user?.id || '',
      'CREATE',
      'Teleconsultation',
      teleconsultation._id.toString(),
      `Teleconsultation scheduled for room ${roomId}`,
      req.ip || ''
    );

    const populated = await Teleconsultation.findById(teleconsultation._id)
      .populate('patientId', 'name patientId age gender phone village abhaId riskLevel')
      .populate('doctorId', 'name email phone')
      .populate('ashaWorkerId', 'name email phone');

    res.status(201).json({ success: true, message: 'Teleconsultation created', data: { teleconsultation: populated } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTeleconsultations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, village, doctorId, patientId } = req.query;
    const query: any = {};

    if (req.user?.role === UserRole.DOCTOR) {
      query.doctorId = req.user.id;
    } else if (req.user?.role === UserRole.HEALTHCARE_WORKER) {
      query.ashaWorkerId = req.user.id;
    }

    if (status) query.status = status;
    if (village) query.village = village;
    if (doctorId) query.doctorId = doctorId;
    if (patientId) query.patientId = patientId;

    const teleconsultations = await Teleconsultation.find(query)
      .populate('patientId', 'name patientId age gender phone village abhaId riskLevel riskScore')
      .populate('doctorId', 'name email phone')
      .populate('ashaWorkerId', 'name email phone')
      .sort({ scheduledAt: -1 });

    res.json({ success: true, data: { teleconsultations } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTeleconsultationById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const teleconsultation = await Teleconsultation.findById(req.params.id)
      .populate('patientId', 'name patientId age gender phone village abhaId riskLevel riskScore bloodGroup')
      .populate('doctorId', 'name email phone')
      .populate('ashaWorkerId', 'name email phone');

    if (!teleconsultation) {
      res.status(404).json({ success: false, message: 'Teleconsultation not found' });
      return;
    }

    res.json({ success: true, data: { teleconsultation } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTeleconsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const teleconsultation = await Teleconsultation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('patientId', 'name patientId age gender phone village abhaId riskLevel')
      .populate('doctorId', 'name email phone');

    if (!teleconsultation) {
      res.status(404).json({ success: false, message: 'Teleconsultation not found' });
      return;
    }

    res.json({ success: true, message: 'Teleconsultation updated', data: { teleconsultation } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const completeTeleconsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { clinicalObservations, diagnosis, prescription, doctorNotes, referralRequired, referralFacility, followUpDate } = req.body;
    
    const teleconsultation = await Teleconsultation.findByIdAndUpdate(
      req.params.id,
      {
        status: ConsultationStatus.COMPLETED,
        endedAt: new Date(),
        clinicalObservations,
        diagnosis,
        prescription,
        doctorNotes,
        referralRequired,
        referralFacility,
        followUpDate,
      },
      { new: true }
    )
      .populate('patientId', 'name patientId age gender phone village abhaId')
      .populate('doctorId', 'name email phone');

    if (!teleconsultation) {
      res.status(404).json({ success: false, message: 'Teleconsultation not found' });
      return;
    }

    await AuditService.log(
      req.user?.id || '',
      'UPDATE',
      'Teleconsultation',
      teleconsultation._id.toString(),
      `Teleconsultation completed with prescription and diagnosis for ${teleconsultation.patientId}`,
      req.ip || ''
    );

    res.json({ success: true, message: 'Teleconsultation completed successfully', data: { teleconsultation } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
