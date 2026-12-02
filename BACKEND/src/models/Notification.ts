import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotification extends Document<mongoose.Types.ObjectId> {
  userId: Types.ObjectId;
  patientId?: Types.ObjectId;
  alertId?: string;
  title: string;
  message: string;
  notificationType: string;
  read: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient' },
    alertId: { type: String },
    title: { type: String, required: true },
    message: { type: String, required: true },
    notificationType: { type: String, enum: ['ALERT', 'APPOINTMENT', 'VISIT', 'SYSTEM', 'IOT', 'RISK_UPDATE'], default: 'SYSTEM' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1 });
notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
