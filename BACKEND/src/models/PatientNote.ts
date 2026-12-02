import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPatientNote extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  createdBy: Types.ObjectId;
  note: string;
  noteType: string;
  createdAt: Date;
  updatedAt: Date;
}

const patientNoteSchema = new Schema<IPatientNote>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, required: true },
    noteType: { type: String, enum: ['GENERAL', 'CLINICAL', 'FOLLOW_UP', 'OBSERVATION', 'RECOMMENDATION'], default: 'GENERAL' },
  },
  { timestamps: true }
);

patientNoteSchema.index({ patientId: 1 });
patientNoteSchema.index({ createdBy: 1 });

export const PatientNote = mongoose.model<IPatientNote>('PatientNote', patientNoteSchema);
