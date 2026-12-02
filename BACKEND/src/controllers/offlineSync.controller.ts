import { Response } from 'express';
import { Patient, RiskLevel } from '../models/Patient';
import { VitalReading, VitalSource } from '../models/VitalReading';
import { RiskEngine } from '../services/risk-engine.service';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/audit.service';

export const syncOfflineBatch = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patients = [], vitals = [] } = req.body;
    const syncedPatients: any[] = [];
    const syncedVitals: any[] = [];
    const syncErrors: any[] = [];

    // Process offline registered patients
    for (const patientData of patients) {
      try {
        let existing = null;
        if (patientData.offlineSyncId) {
          existing = await Patient.findOne({ offlineSyncId: patientData.offlineSyncId });
        } else if (patientData.abhaId) {
          existing = await Patient.findOne({ abhaId: patientData.abhaId });
        }

        if (!existing) {
          const patientId = `PAT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5)}`;
          const created = await Patient.create({
            ...patientData,
            patientId,
            assignedHealthcareWorker: req.user?.id,
            riskScore: 0,
            riskLevel: RiskLevel.LOW,
          });
          syncedPatients.push({ offlineId: patientData.offlineSyncId, serverId: created._id, patientId: created.patientId });
        } else {
          syncedPatients.push({ offlineId: patientData.offlineSyncId, serverId: existing._id, patientId: existing.patientId, updated: true });
        }
      } catch (err: any) {
        syncErrors.push({ type: 'PATIENT', data: patientData, error: err.message });
      }
    }

    // Process offline recorded vitals
    for (const vitalData of vitals) {
      try {
        let targetPatientId = vitalData.patientId;
        // If it was mapped to an offline ID, find the real patient ID
        if (vitalData.offlineSyncId) {
          const patient = await Patient.findOne({ offlineSyncId: vitalData.offlineSyncId });
          if (patient) targetPatientId = patient._id;
        }

        if (targetPatientId) {
          const riskResult = RiskEngine.evaluate(vitalData);
          const reading = await VitalReading.create({
            ...vitalData,
            patientId: targetPatientId,
            source: VitalSource.MANUAL,
          });

          await Patient.findByIdAndUpdate(targetPatientId, {
            riskScore: riskResult.riskScore,
            riskLevel: riskResult.riskLevel,
          });

          syncedVitals.push(reading._id);
        }
      } catch (err: any) {
        syncErrors.push({ type: 'VITAL', data: vitalData, error: err.message });
      }
    }

    await AuditService.log(
      req.user?.id || '',
      'CREATE',
      'OfflineSync',
      req.user?.id || '',
      `ASHA offline sync processed: ${syncedPatients.length} patients, ${syncedVitals.length} vitals`,
      req.ip || ''
    );

    res.json({
      success: true,
      message: 'Offline sync batch processed successfully',
      data: {
        syncedPatientsCount: syncedPatients.length,
        syncedVitalsCount: syncedVitals.length,
        syncedPatients,
        errors: syncErrors,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
