import mongoose, { Schema, Document, Types } from 'mongoose';

export enum ConsultationStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  MISSED = 'MISSED',
}

export enum ConsultationType {
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  ASHA_ASSISTED = 'ASHA_ASSISTED',
}

export interface ITeleconsultation extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  ashaWorkerId?: Types.ObjectId;
  village: string;
  consultationType: ConsultationType;
  status: ConsultationStatus;
  scheduledAt: Date;
  startedAt?: Date;
  endedAt?: Date;
  roomId: string;
  chiefComplaints: string[];
  clinicalObservations?: string;
  diagnosis?: string;
  prescription: Array<{
    medicineName: string;
    dosage: string;
    frequency: string;
    durationDays: number;
    instructions: string;
  }>;
  vitalsSnapshot?: {
    systolicBP?: number;
    diastolicBP?: number;
    heartRate?: number;
    spo2?: number;
    temperature?: number;
    bloodGlucose?: number;
  };
  followUpDate?: Date;
  referralRequired?: boolean;
  referralFacility?: string;
  doctorNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const teleconsultationSchema = new Schema<ITeleconsultation>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    ashaWorkerId: { type: Schema.Types.ObjectId, ref: 'User' },
    village: { type: String, required: true },
    consultationType: {
      type: String,
      enum: Object.values(ConsultationType),
      default: ConsultationType.ASHA_ASSISTED,
    },
    status: {
      type: String,
      enum: Object.values(ConsultationStatus),
      default: ConsultationStatus.SCHEDULED,
    },
    scheduledAt: { type: Date, required: true },
    startedAt: { type: Date },
    endedAt: { type: Date },
    roomId: { type: String, required: true },
    chiefComplaints: [{ type: String }],
    clinicalObservations: { type: String },
    diagnosis: { type: String },
    prescription: [
      {
        medicineName: { type: String, required: true },
        dosage: { type: String, required: true },
        frequency: { type: String, required: true },
        durationDays: { type: Number, default: 5 },
        instructions: { type: String, default: '' },
      },
    ],
    vitalsSnapshot: {
      systolicBP: Number,
      diastolicBP: Number,
      heartRate: Number,
      spo2: Number,
      temperature: Number,
      bloodGlucose: Number,
    },
    followUpDate: { type: Date },
    referralRequired: { type: Boolean, default: false },
    referralFacility: { type: String },
    doctorNotes: { type: String },
  },
  { timestamps: true }
);

teleconsultationSchema.index({ patientId: 1 });
teleconsultationSchema.index({ doctorId: 1 });
teleconsultationSchema.index({ status: 1 });
teleconsultationSchema.index({ scheduledAt: 1 });

export const Teleconsultation = mongoose.model<ITeleconsultation>(
  'Teleconsultation',
  teleconsultationSchema
);
