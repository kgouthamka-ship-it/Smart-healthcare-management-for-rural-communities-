import mongoose, { Schema, Document, Types } from 'mongoose';

export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
  ESCALATED = 'ESCALATED',
}

export interface IAlert extends Document<mongoose.Types.ObjectId> {
  alertId: string;
  patientId: Types.ObjectId;
  parameter: string;
  currentValue: number;
  expectedRange: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  riskScore: number;
  status: AlertStatus;
  assignedDoctor?: Types.ObjectId;
  assignedHealthcareWorker?: Types.ObjectId;
  acknowledgedBy?: Types.ObjectId;
  resolvedBy?: Types.ObjectId;
  createdAt: Date;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
}

const alertSchema = new Schema<IAlert>(
  {
    alertId: { type: String, required: true, unique: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    parameter: { type: String, required: true },
    currentValue: { type: Number, required: true },
    expectedRange: { type: String, required: true },
    severity: { type: String, enum: Object.values(AlertSeverity), required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    riskScore: { type: Number, default: 0 },
    status: { type: String, enum: Object.values(AlertStatus), default: AlertStatus.OPEN },
    assignedDoctor: { type: Schema.Types.ObjectId, ref: 'User' },
    assignedHealthcareWorker: { type: Schema.Types.ObjectId, ref: 'User' },
    acknowledgedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    acknowledgedAt: { type: Date },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

alertSchema.index({ patientId: 1 });
alertSchema.index({ status: 1 });
alertSchema.index({ severity: 1 });
alertSchema.index({ createdAt: -1 });
alertSchema.index({ assignedDoctor: 1 });
alertSchema.index({ assignedHealthcareWorker: 1 });

export const Alert = mongoose.model<IAlert>('Alert', alertSchema);
