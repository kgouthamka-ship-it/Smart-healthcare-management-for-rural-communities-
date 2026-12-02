import { IVitalReading } from '../models/VitalReading';
import { Patient, RiskLevel } from '../models/Patient';
import { vitalThresholds, riskCategories } from '../config';
import { AlertService } from './alert.service';

interface RiskResult {
  riskScore: number;
  riskLevel: RiskLevel;
  alerts: Array<{
    parameter: string;
    currentValue: number;
    expectedRange: string;
    severity: 'INFO' | 'WARNING' | 'HIGH' | 'CRITICAL';
    title: string;
    message: string;
  }>;
}

/**
 * Risk Engine Service
 * 
 * IMPORTANT DISCLAIMER: This is a decision-support tool only.
 * Risk scores are early-warning indicators and do NOT replace
 * professional medical evaluation or diagnosis.
 * 
 * The scoring system is rule-based and uses configurable thresholds.
 */
export class RiskEngine {
  static evaluate(reading: Partial<IVitalReading>, existingRiskScore: number = 0): RiskResult {
    let score = 0;
    const alerts: RiskResult['alerts'] = [];
    const t = vitalThresholds;

    // Blood Pressure evaluation
    if (reading.systolicBP !== undefined && reading.diastolicBP !== undefined) {
      const sbp = reading.systolicBP;
      const dbp = reading.diastolicBP;
      
      if (sbp >= t.systolicBP.critical || dbp >= t.diastolicBP.critical) {
        score += 30;
        alerts.push({
          parameter: 'Blood Pressure',
          currentValue: sbp,
          expectedRange: `${t.systolicBP.normalLow}-${t.systolicBP.normalHigh}/${t.diastolicBP.normalLow}-${t.diastolicBP.normalHigh}`,
          severity: 'CRITICAL',
          title: 'Critical Blood Pressure Detected',
          message: `Blood pressure reading ${sbp}/${dbp} mmHg exceeds critical threshold. Immediate medical attention may be required.`,
        });
      } else if (sbp >= t.systolicBP.high || dbp >= t.diastolicBP.high) {
        score += 20;
        alerts.push({
          parameter: 'Blood Pressure',
          currentValue: sbp,
          expectedRange: `${t.systolicBP.normalLow}-${t.systolicBP.normalHigh}/${t.diastolicBP.normalLow}-${t.diastolicBP.normalHigh}`,
          severity: 'HIGH',
          title: 'Elevated Blood Pressure',
          message: `Blood pressure reading ${sbp}/${dbp} mmHg is above normal range.`,
        });
      } else if (sbp < t.systolicBP.low || dbp < t.diastolicBP.low) {
        score += 15;
        alerts.push({
          parameter: 'Blood Pressure',
          currentValue: sbp,
          expectedRange: `${t.systolicBP.normalLow}-${t.systolicBP.normalHigh}/${t.diastolicBP.normalLow}-${t.diastolicBP.normalHigh}`,
          severity: 'WARNING',
          title: 'Low Blood Pressure',
          message: `Blood pressure reading ${sbp}/${dbp} mmHg is below normal range.`,
        });
      }
    }

    // Heart Rate evaluation
    if (reading.heartRate !== undefined) {
      const hr = reading.heartRate;
      if (hr >= t.heartRate.critical || hr < t.heartRate.low) {
        score += 20;
        alerts.push({
          parameter: 'Heart Rate',
          currentValue: hr,
          expectedRange: `${t.heartRate.normalLow}-${t.heartRate.normalHigh}`,
          severity: 'CRITICAL',
          title: 'Critical Heart Rate',
          message: `Heart rate of ${hr} bpm is critically abnormal.`,
        });
      } else if (hr >= t.heartRate.high) {
        score += 10;
        alerts.push({
          parameter: 'Heart Rate',
          currentValue: hr,
          expectedRange: `${t.heartRate.normalLow}-${t.heartRate.normalHigh}`,
          severity: 'WARNING',
          title: 'Elevated Heart Rate',
          message: `Heart rate of ${hr} bpm is above normal range.`,
        });
      }
    }

    // SpO2 evaluation
    if (reading.spo2 !== undefined) {
      const spo2 = reading.spo2;
      if (spo2 <= t.spo2.critical) {
        score += 25;
        alerts.push({
          parameter: 'SpO2',
          currentValue: spo2,
          expectedRange: `≥${t.spo2.normal}%`,
          severity: 'CRITICAL',
          title: 'Critically Low Oxygen Saturation',
          message: `SpO2 of ${spo2}% is critically low. Immediate attention may be needed.`,
        });
      } else if (spo2 <= t.spo2.low) {
        score += 15;
        alerts.push({
          parameter: 'SpO2',
          currentValue: spo2,
          expectedRange: `≥${t.spo2.normal}%`,
          severity: 'HIGH',
          title: 'Low Oxygen Saturation',
          message: `SpO2 of ${spo2}% is below normal.`,
        });
      }
    }

    // Temperature evaluation
    if (reading.temperature !== undefined) {
      const temp = reading.temperature;
      if (temp >= t.temperature.critical || temp < t.temperature.low) {
        score += 20;
        alerts.push({
          parameter: 'Temperature',
          currentValue: temp,
          expectedRange: `${t.temperature.normalLow}-${t.temperature.normalHigh}°C`,
          severity: 'CRITICAL',
          title: temp >= t.temperature.critical ? 'High Fever Detected' : 'Hypothermia Warning',
          message: `Body temperature of ${temp}°C is critically abnormal.`,
        });
      } else if (temp >= t.temperature.high) {
        score += 10;
        alerts.push({
          parameter: 'Temperature',
          currentValue: temp,
          expectedRange: `${t.temperature.normalLow}-${t.temperature.normalHigh}°C`,
          severity: 'WARNING',
          title: 'Elevated Temperature',
          message: `Body temperature of ${temp}°C is above normal.`,
        });
      }
    }

    // Blood Glucose evaluation
    if (reading.bloodGlucose !== undefined) {
      const bg = reading.bloodGlucose;
      if (bg >= t.bloodGlucose.critical || bg < t.bloodGlucose.low) {
        score += 20;
        alerts.push({
          parameter: 'Blood Glucose',
          currentValue: bg,
          expectedRange: `${t.bloodGlucose.normalLow}-${t.bloodGlucose.normalHigh} mg/dL`,
          severity: 'CRITICAL',
          title: bg >= t.bloodGlucose.critical ? 'Severely Elevated Blood Glucose' : 'Dangerously Low Blood Glucose',
          message: `Blood glucose of ${bg} mg/dL requires medical evaluation.`,
        });
      } else if (bg >= t.bloodGlucose.high) {
        score += 10;
        alerts.push({
          parameter: 'Blood Glucose',
          currentValue: bg,
          expectedRange: `${t.bloodGlucose.normalLow}-${t.bloodGlucose.normalHigh} mg/dL`,
          severity: 'WARNING',
          title: 'Elevated Blood Glucose',
          message: `Blood glucose of ${bg} mg/dL is above normal range.`,
        });
      }
    }

    // Hemoglobin evaluation
    if (reading.hemoglobin !== undefined) {
      const hb = reading.hemoglobin;
      if (hb <= t.hemoglobin.critical) {
        score += 25;
        alerts.push({
          parameter: 'Hemoglobin',
          currentValue: hb,
          expectedRange: `${t.hemoglobin.normalLow}-${t.hemoglobin.normalHigh} g/dL`,
          severity: 'CRITICAL',
          title: 'Severe Anemia Warning',
          message: `Hemoglobin of ${hb} g/dL indicates severe anemia. Urgent medical evaluation needed.`,
        });
      } else if (hb <= t.hemoglobin.low) {
        score += 15;
        alerts.push({
          parameter: 'Hemoglobin',
          currentValue: hb,
          expectedRange: `${t.hemoglobin.normalLow}-${t.hemoglobin.normalHigh} g/dL`,
          severity: 'HIGH',
          title: 'Low Hemoglobin - Anemia Indicator',
          message: `Hemoglobin of ${hb} g/dL is below normal. Anemia screening recommended.`,
        });
      }
    }

    // Respiratory Rate evaluation
    if (reading.respiratoryRate !== undefined) {
      const rr = reading.respiratoryRate;
      if (rr >= t.respiratoryRate.critical || rr < t.respiratoryRate.low) {
        score += 20;
        alerts.push({
          parameter: 'Respiratory Rate',
          currentValue: rr,
          expectedRange: `${t.respiratoryRate.normalLow}-${t.respiratoryRate.normalHigh} breaths/min`,
          severity: 'CRITICAL',
          title: 'Critical Respiratory Rate',
          message: `Respiratory rate of ${rr} breaths/min is critically abnormal.`,
        });
      } else if (rr >= t.respiratoryRate.high) {
        score += 10;
        alerts.push({
          parameter: 'Respiratory Rate',
          currentValue: rr,
          expectedRange: `${t.respiratoryRate.normalLow}-${t.respiratoryRate.normalHigh} breaths/min`,
          severity: 'WARNING',
          title: 'Elevated Respiratory Rate',
          message: `Respiratory rate of ${rr} breaths/min is above normal.`,
        });
      }
    }

    // Fetal Heart Rate evaluation
    if (reading.fetalHeartRate !== undefined) {
      const fhr = reading.fetalHeartRate;
      if (fhr <= t.fetalHeartRate.critical_low || fhr >= t.fetalHeartRate.critical_high) {
        score += 30;
        alerts.push({
          parameter: 'Fetal Heart Rate',
          currentValue: fhr,
          expectedRange: `${t.fetalHeartRate.normalLow}-${t.fetalHeartRate.normalHigh} bpm`,
          severity: 'CRITICAL',
          title: 'Critical Fetal Heart Rate',
          message: `Fetal heart rate of ${fhr} bpm is critically abnormal. Urgent evaluation needed.`,
        });
      } else if (fhr < t.fetalHeartRate.low || fhr > t.fetalHeartRate.high) {
        score += 15;
        alerts.push({
          parameter: 'Fetal Heart Rate',
          currentValue: fhr,
          expectedRange: `${t.fetalHeartRate.normalLow}-${t.fetalHeartRate.normalHigh} bpm`,
          severity: 'HIGH',
          title: 'Abnormal Fetal Heart Rate',
          message: `Fetal heart rate of ${fhr} bpm is outside normal range.`,
        });
      }
    }

    // Cap the score at 100
    score = Math.min(score, 100);

    // Blend with existing risk score (weighted average: 70% new, 30% historical)
    const blendedScore = Math.round(score * 0.7 + existingRiskScore * 0.3);
    const finalScore = Math.min(blendedScore, 100);

    // Determine risk level
    let riskLevel: RiskLevel;
    if (finalScore >= riskCategories.CRITICAL.min) riskLevel = RiskLevel.CRITICAL;
    else if (finalScore >= riskCategories.HIGH.min) riskLevel = RiskLevel.HIGH;
    else if (finalScore >= riskCategories.MODERATE.min) riskLevel = RiskLevel.MODERATE;
    else riskLevel = RiskLevel.LOW;

    return { riskScore: finalScore, riskLevel, alerts };
  }

  static async updatePatientRisk(patientId: string, reading: Partial<IVitalReading>): Promise<RiskResult> {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    const result = this.evaluate(reading, patient.riskScore);

    patient.riskScore = result.riskScore;
    patient.riskLevel = result.riskLevel;
    await patient.save();

    // Generate alerts for each abnormal finding
    if (result.alerts.length > 0) {
      await AlertService.createAlertsFromRiskResult(patientId, result);
    }

    return result;
  }
}
