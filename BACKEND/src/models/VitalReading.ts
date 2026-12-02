import mongoose, { Schema, Document, Types } from 'mongoose';

export enum VitalSource {
  MANUAL = 'MANUAL',
  IOT = 'IOT',
}

export interface IVitalReading extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  deviceId?: string;
  source: VitalSource;
  systolicBP?: number;
  diastolicBP?: number;
  heartRate?: number;
  spo2?: number;
  temperature?: number;
  weight?: number;
  bloodGlucose?: number;
  hemoglobin?: number;
  respiratoryRate?: number;
  fetalHeartRate?: number;
  symptoms: string[];
  notes: string;
  timestamp: Date;
  createdAt: Date;
}

const vitalReadingSchema = new Schema<IVitalReading>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    deviceId: { type: String },
    source: { type: String, enum: Object.values(VitalSource), required: true, default: VitalSource.MANUAL },
    systolicBP: { type: Number },
    diastolicBP: { type: Number },
    heartRate: { type: Number },
    spo2: { type: Number },
    temperature: { type: Number },
    weight: { type: Number },
    bloodGlucose: { type: Number },
    hemoglobin: { type: Number },
    respiratoryRate: { type: Number },
    fetalHeartRate: { type: Number },
    symptoms: [{ type: String }],
    notes: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

vitalReadingSchema.index({ patientId: 1, timestamp: -1 });
vitalReadingSchema.index({ deviceId: 1 });
vitalReadingSchema.index({ timestamp: -1 });

export const VitalReading = mongoose.model<IVitalReading>('VitalReading', vitalReadingSchema);
