import mongoose, { Schema, Document, Types } from 'mongoose';

export enum PregnancyStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export interface IPregnancy extends Document<mongoose.Types.ObjectId> {
  patientId: Types.ObjectId;
  pregnancyNumber: number;
  lastMenstrualPeriod: Date;
  expectedDeliveryDate: Date;
  gestationalAge: number;
  trimester: number;
  pregnancyStatus: PregnancyStatus;
  previousPregnancies: number;
  previousComplications: string[];
  highRiskFactors: string[];
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const pregnancySchema = new Schema<IPregnancy>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    pregnancyNumber: { type: Number, required: true, default: 1 },
    lastMenstrualPeriod: { type: Date, required: true },
    expectedDeliveryDate: { type: Date, required: true },
    gestationalAge: { type: Number, default: 0 },
    trimester: { type: Number, default: 1, min: 1, max: 3 },
    pregnancyStatus: { type: String, enum: Object.values(PregnancyStatus), default: PregnancyStatus.ACTIVE },
    previousPregnancies: { type: Number, default: 0 },
    previousComplications: [{ type: String }],
    highRiskFactors: [{ type: String }],
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

pregnancySchema.index({ patientId: 1 });
pregnancySchema.index({ pregnancyStatus: 1 });

// Auto-calculate gestational age and trimester before save
pregnancySchema.pre('save', function (next) {
  if (this.lastMenstrualPeriod) {
    const now = new Date();
    const diffMs = now.getTime() - this.lastMenstrualPeriod.getTime();
    const diffWeeks = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
    this.gestationalAge = Math.max(0, Math.min(diffWeeks, 45));

    if (this.gestationalAge <= 12) this.trimester = 1;
    else if (this.gestationalAge <= 27) this.trimester = 2;
    else this.trimester = 3;
  }
  next();
});

export const Pregnancy = mongoose.model<IPregnancy>('Pregnancy', pregnancySchema);
