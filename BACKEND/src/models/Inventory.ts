import mongoose, { Schema, Document, Types } from 'mongoose';

export enum MedicineCategory {
  ESSENTIAL = 'ESSENTIAL',
  CHRONIC_CARE = 'CHRONIC_CARE',
  MATERNAL_CHILD = 'MATERNAL_CHILD',
  EMERGENCY = 'EMERGENCY',
  ANTIBIOTIC = 'ANTIBIOTIC',
  DIAGNOSTIC_KIT = 'DIAGNOSTIC_KIT',
}

export interface IInventory extends Document<mongoose.Types.ObjectId> {
  name: string;
  genericName: string;
  category: MedicineCategory;
  batchNumber: string;
  healthCenterId?: Types.ObjectId;
  village?: string;
  quantityInStock: number;
  unit: string;
  reorderLevel: number;
  expiryDate: Date;
  manufacturer: string;
  isLowStock: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const inventorySchema = new Schema<IInventory>(
  {
    name: { type: String, required: true, trim: true },
    genericName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: Object.values(MedicineCategory),
      default: MedicineCategory.ESSENTIAL,
    },
    batchNumber: { type: String, required: true },
    healthCenterId: { type: Schema.Types.ObjectId, ref: 'HealthCenter' },
    village: { type: String },
    quantityInStock: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'Tablets' },
    reorderLevel: { type: Number, default: 50 },
    expiryDate: { type: Date, required: true },
    manufacturer: { type: String, default: 'Govt Medical Supplies' },
    isLowStock: { type: Boolean, default: false },
    notes: { type: String },
  },
  { timestamps: true }
);

inventorySchema.pre('save', function (next) {
  this.isLowStock = this.quantityInStock <= this.reorderLevel;
  next();
});

inventorySchema.index({ name: 1 });
inventorySchema.index({ category: 1 });
inventorySchema.index({ healthCenterId: 1 });
inventorySchema.index({ isLowStock: 1 });

export const Inventory = mongoose.model<IInventory>('Inventory', inventorySchema);
