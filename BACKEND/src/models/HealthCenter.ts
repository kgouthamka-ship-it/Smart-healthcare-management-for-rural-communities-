import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IHealthCenter extends Document<mongoose.Types.ObjectId> {
  name: string;
  address: string;
  village: string;
  taluk: string;
  district: string;
  state: string;
  phone: string;
  doctors: Types.ObjectId[];
  healthcareWorkers: Types.ObjectId[];
  facilities: string[];
  createdAt: Date;
  updatedAt: Date;
}

const healthCenterSchema = new Schema<IHealthCenter>(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, default: '' },
    village: { type: String, required: true, trim: true },
    taluk: { type: String, trim: true },
    district: { type: String, trim: true },
    state: { type: String, trim: true },
    phone: { type: String, default: '' },
    doctors: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    healthcareWorkers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    facilities: [{ type: String }],
  },
  { timestamps: true }
);

healthCenterSchema.index({ village: 1 });

export const HealthCenter = mongoose.model<IHealthCenter>('HealthCenter', healthCenterSchema);
