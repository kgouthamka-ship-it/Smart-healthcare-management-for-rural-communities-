import { Request, Response } from 'express';
import { VitalReading, VitalSource } from '../models/VitalReading';
import { Patient, RiskLevel } from '../models/Patient';
import { RiskEngine } from '../services/risk-engine.service';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/audit.service';
import { emitNewVitalReading, emitRiskUpdated } from '../services/socket.service';

export const createVitalReading = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId } = req.body;
    const patient = await Patient.findById(patientId);

    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient not found' });
      return;
    }

    const reading = await VitalReading.create({
      patientId,
      source: VitalSource.MANUAL,
      systolicBP: req.body.systolicBP,
      diastolicBP: req.body.diastolicBP,
      heartRate: req.body.heartRate,
      spo2: req.body.spo2,
      temperature: req.body.temperature,
      weight: req.body.weight,
      bloodGlucose: req.body.bloodGlucose,
      hemoglobin: req.body.hemoglobin,
      respiratoryRate: req.body.respiratoryRate,
      fetalHeartRate: req.body.fetalHeartRate,
      symptoms: req.body.symptoms || [],
      notes: req.body.notes || '',
      timestamp: req.body.timestamp || new Date(),
    });

    // Run risk engine
    const riskResult = await RiskEngine.updatePatientRisk(patientId, reading);

    await AuditService.log(
      req.user?.id || '',
      'CREATE',
      'VitalReading',
      reading._id.toString(),
      `Recorded manual vital reading for patient ${patient.name}`,
      req.ip || ''
    );

    // Emit real-time updates for manual readings as well
    emitNewVitalReading(patientId, reading);
    emitRiskUpdated(patientId, { riskScore: riskResult.riskScore, riskLevel: riskResult.riskLevel });

    res.status(201).json({
      success: true,
      message: 'Vital reading recorded successfully',
      data: { reading, riskResult },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPatientVitals = async (req: Request, res: Response): Promise<void> => {
  try {
    const { patientId } = req.params;
    const { limit = 50, page = 1, startDate, endDate } = req.query;

    const query: any = { patientId };
    if (startDate && endDate) {
      query.timestamp = { $gte: new Date(startDate as string), $lte: new Date(endDate as string) };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const readings = await VitalReading.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await VitalReading.countDocuments(query);

    res.json({
      success: true,
      data: {
        readings,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getLatestVitals = async (req: Request, res: Response): Promise<void> => {
  try {
    const { patientId } = req.params;
    const latestReading = await VitalReading.findOne({ patientId }).sort({ timestamp: -1 });

    res.json({ success: true, data: { reading: latestReading } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
