import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAntenatalVisit extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  doctorId?: Types.ObjectId;
  healthcareWorkerId?: Types.ObjectId;
  visitDate: Date;
  bloodPressure: { systolic: number; diastolic: number };
  weight?: number;
  hemoglobin?: number;
  fetalHeartRate?: number;
  symptoms: string[];
  observations: string;
  recommendations: string;
  nextVisitDate?: Date;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const antenatalVisitSchema = new Schema<IAntenatalVisit>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'User' },
    healthcareWorkerId: { type: Schema.Types.ObjectId, ref: 'User' },
    visitDate: { type: Date, required: true },
    bloodPressure: {
      systolic: { type: Number },
      diastolic: { type: Number },
    },
    weight: { type: Number },
    hemoglobin: { type: Number },
    fetalHeartRate: { type: Number },
    symptoms: [{ type: String }],
    observations: { type: String, default: '' },
    recommendations: { type: String, default: '' },
    nextVisitDate: { type: Date },
    status: { type: String, enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'MISSED'], default: 'SCHEDULED' },
  },
  { timestamps: true }
);

antenatalVisitSchema.index({ patientId: 1 });
antenatalVisitSchema.index({ visitDate: 1 });
antenatalVisitSchema.index({ status: 1 });

export const AntenatalVisit = mongoose.model<IAntenatalVisit>('AntenatalVisit', antenatalVisitSchema);
