import { v4 as uuidv4 } from 'uuid';
import { Alert, AlertSeverity, AlertStatus } from '../models/Alert';
import { Patient } from '../models/Patient';
import { Notification } from '../models/Notification';

interface AlertInput {
  parameter: string;
  currentValue: number;
  expectedRange: string;
  severity: string;
  title: string;
  message: string;
}

interface RiskResultInput {
  riskScore: number;
  riskLevel: string;
  alerts: AlertInput[];
}

export class AlertService {
  static async createAlertsFromRiskResult(patientId: string, riskResult: RiskResultInput): Promise<void> {
    const patient = await Patient.findById(patientId);
    if (!patient) return;

    for (const alert of riskResult.alerts) {
      const newAlert = await Alert.create({
        alertId: `ALT-${uuidv4().slice(0, 8).toUpperCase()}`,
        patientId: patient._id,
        parameter: alert.parameter,
        currentValue: alert.currentValue,
        expectedRange: alert.expectedRange,
        severity: alert.severity as AlertSeverity,
        title: alert.title,
        message: alert.message,
        riskScore: riskResult.riskScore,
        status: AlertStatus.OPEN,
        assignedDoctor: patient.assignedDoctor,
        assignedHealthcareWorker: patient.assignedHealthcareWorker,
      });

      // Create notifications for assigned doctor and healthcare worker
      const notifyUserIds = [patient.assignedDoctor, patient.assignedHealthcareWorker].filter(Boolean);
      for (const userId of notifyUserIds) {
        if (userId) {
          await Notification.create({
            userId,
            patientId: patient._id,
            alertId: newAlert.alertId,
            title: alert.title,
            message: `Patient ${patient.name}: ${alert.message}`,
            notificationType: 'ALERT',
            read: false,
          });
        }
      }
    }
  }

  static async acknowledgeAlert(alertId: string, userId: string): Promise<typeof Alert.prototype | null> {
    return Alert.findOneAndUpdate(
      { alertId, status: AlertStatus.OPEN },
      { status: AlertStatus.ACKNOWLEDGED, acknowledgedBy: userId, acknowledgedAt: new Date() },
      { new: true }
    );
  }

  static async resolveAlert(alertId: string, userId: string): Promise<typeof Alert.prototype | null> {
    return Alert.findOneAndUpdate(
      { alertId, status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] } },
      { status: AlertStatus.RESOLVED, resolvedBy: userId, resolvedAt: new Date() },
      { new: true }
    );
  }

  static async escalateAlert(alertId: string): Promise<typeof Alert.prototype | null> {
    return Alert.findOneAndUpdate(
      { alertId },
      { status: AlertStatus.ESCALATED },
      { new: true }
    );
  }
}
