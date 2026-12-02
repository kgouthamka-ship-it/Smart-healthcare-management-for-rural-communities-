import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IVillage extends Document<mongoose.Types.ObjectId> {
  villageName: string;
  taluk: string;
  district: string;
  state: string;
  population: number;
  healthCenter?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const villageSchema = new Schema<IVillage>(
  {
    villageName: { type: String, required: true, trim: true },
    taluk: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    population: { type: Number, default: 0 },
    healthCenter: { type: Schema.Types.ObjectId, ref: 'HealthCenter' },
  },
  { timestamps: true }
);

villageSchema.index({ villageName: 1 });
villageSchema.index({ district: 1 });

export const Village = mongoose.model<IVillage>('Village', villageSchema);
