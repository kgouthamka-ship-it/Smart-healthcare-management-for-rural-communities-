import mongoose, { Schema, Document, Types } from 'mongoose';

export enum RiskLevel {
  LOW = 'LOW',
  MODERATE = 'MODERATE',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum PatientCategory {
  GENERAL = 'GENERAL',
  CHRONIC = 'CHRONIC',
  MATERNAL = 'MATERNAL',
  PEDIATRIC = 'PEDIATRIC',
  GERIATRIC = 'GERIATRIC',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export interface IPatient extends Document<mongoose.Types.ObjectId> {
  patientId: string;
  userId: Types.ObjectId;
  name: string;
  gender: Gender;
  category: PatientCategory;
  abhaId?: string;
  familyHeadName?: string;
  rationCardNo?: string;
  dateOfBirth: Date;
  age: number;
  phone: string;
  address: string;
  village: string;
  taluk: string;
  district: string;
  state: string;
  emergencyContact: { name: string; phone: string; relationship: string };
  bloodGroup: string;
  pregnancyNumber?: number;
  expectedDeliveryDate?: Date;
  lastMenstrualPeriod?: Date;
  gestationalAge?: number;
  assignedDoctor?: Types.ObjectId;
  assignedHealthcareWorker?: Types.ObjectId;
  healthCenter?: Types.ObjectId;
  existingMedicalConditions: string[];
  chronicConditions: string[];
  previousPregnancyComplications?: string[];
  allergies: string[];
  riskLevel: RiskLevel;
  riskScore: number;
  profileImage?: string;
  offlineSyncId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const patientSchema = new Schema<IPatient>(
  {
    patientId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    gender: { type: String, enum: Object.values(Gender), default: Gender.FEMALE },
    category: { type: String, enum: Object.values(PatientCategory), default: PatientCategory.GENERAL },
    abhaId: { type: String, trim: true },
    familyHeadName: { type: String, trim: true },
    rationCardNo: { type: String, trim: true },
    dateOfBirth: { type: Date, required: true },
    age: { type: Number, required: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, trim: true },
    village: { type: String, required: true, trim: true },
    taluk: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    emergencyContact: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      relationship: { type: String, default: '' },
    },
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''], default: '' },
    pregnancyNumber: { type: Number, default: 0 },
    expectedDeliveryDate: { type: Date },
    lastMenstrualPeriod: { type: Date },
    gestationalAge: { type: Number },
    assignedDoctor: { type: Schema.Types.ObjectId, ref: 'User' },
    assignedHealthcareWorker: { type: Schema.Types.ObjectId, ref: 'User' },
    healthCenter: { type: Schema.Types.ObjectId, ref: 'HealthCenter' },
    existingMedicalConditions: [{ type: String }],
    chronicConditions: [{ type: String }],
    previousPregnancyComplications: [{ type: String }],
    allergies: [{ type: String }],
    riskLevel: { type: String, enum: Object.values(RiskLevel), default: RiskLevel.LOW },
    riskScore: { type: Number, default: 0, min: 0, max: 100 },
    profileImage: { type: String, default: '' },
    offlineSyncId: { type: String },
  },
  { timestamps: true }
);

patientSchema.index({ userId: 1 });
patientSchema.index({ village: 1 });
patientSchema.index({ category: 1 });
patientSchema.index({ abhaId: 1 });
patientSchema.index({ riskLevel: 1 });
patientSchema.index({ assignedDoctor: 1 });
patientSchema.index({ assignedHealthcareWorker: 1 });
patientSchema.index({ phone: 1 });

export const Patient = mongoose.model<IPatient>('Patient', patientSchema);

