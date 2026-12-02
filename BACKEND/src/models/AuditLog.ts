import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAuditLog extends Document<mongoose.Types.ObjectId> {
  userId: Types.ObjectId;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  ipAddress: string;
  timestamp: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: '' },
    description: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

auditLogSchema.index({ userId: 1 });
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ entityType: 1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
