import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAppointment extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  doctorId?: Types.ObjectId;
  healthcareWorkerId?: Types.ObjectId;
  appointmentDate: Date;
  appointmentTime: string;
  appointmentType: string;
  reason: string;
  status: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'User' },
    healthcareWorkerId: { type: Schema.Types.ObjectId, ref: 'User' },
    appointmentDate: { type: Date, required: true },
    appointmentTime: { type: String, required: true },
    appointmentType: { type: String, enum: ['CHECKUP', 'FOLLOW_UP', 'EMERGENCY', 'CONSULTATION', 'ANTENATAL'], default: 'CHECKUP' },
    reason: { type: String, default: '' },
    status: { type: String, enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'MISSED'], default: 'SCHEDULED' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

appointmentSchema.index({ patientId: 1 });
appointmentSchema.index({ doctorId: 1 });
appointmentSchema.index({ appointmentDate: 1 });
appointmentSchema.index({ status: 1 });

export const Appointment = mongoose.model<IAppointment>('Appointment', appointmentSchema);
