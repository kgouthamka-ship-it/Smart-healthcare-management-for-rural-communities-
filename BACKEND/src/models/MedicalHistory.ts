import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMedicalHistory extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  condition: string;
  description: string;
  diagnosisDate?: Date;
  treatment: string;
  doctor: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const medicalHistorySchema = new Schema<IMedicalHistory>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    condition: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    diagnosisDate: { type: Date },
    treatment: { type: String, default: '' },
    doctor: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

medicalHistorySchema.index({ patientId: 1 });

export const MedicalHistory = mongoose.model<IMedicalHistory>('MedicalHistory', medicalHistorySchema);
