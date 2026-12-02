import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMedication extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  medicineName: string;
  dosage: string;
  frequency: string;
  startDate: Date;
  endDate?: Date;
  instructions: string;
  prescribedBy: Types.ObjectId;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const medicationSchema = new Schema<IMedication>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    medicineName: { type: String, required: true, trim: true },
    dosage: { type: String, required: true },
    frequency: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    instructions: { type: String, default: '' },
    prescribedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

medicationSchema.index({ patientId: 1 });
medicationSchema.index({ active: 1 });

export const Medication = mongoose.model<IMedication>('Medication', medicationSchema);
