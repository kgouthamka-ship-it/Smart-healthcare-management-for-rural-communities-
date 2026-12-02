import mongoose, { Schema, Document, Types } from 'mongoose';

export enum ConnectionStatus {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  LOW_BATTERY = 'LOW_BATTERY',
}

export interface IIoTDevice extends Document<mongoose.Types.ObjectId> {
  deviceId: string;
  deviceName: string;
  deviceType: string;
  patientId?: Types.ObjectId;
  sensorType: string;
  batteryLevel: number;
  connectionStatus: ConnectionStatus;
  lastCommunication?: Date;
  firmwareVersion: string;
  mqttTopic: string;
  location: string;
  createdAt: Date;
  updatedAt: Date;
}

const iotDeviceSchema = new Schema<IIoTDevice>(
  {
    deviceId: { type: String, required: true, unique: true },
    deviceName: { type: String, required: true, trim: true },
    deviceType: { type: String, required: true, trim: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient' },
    sensorType: { type: String, required: true },
    batteryLevel: { type: Number, default: 100, min: 0, max: 100 },
    connectionStatus: { type: String, enum: Object.values(ConnectionStatus), default: ConnectionStatus.OFFLINE },
    lastCommunication: { type: Date },
    firmwareVersion: { type: String, default: '1.0.0' },
    mqttTopic: { type: String, required: true },
    location: { type: String, default: '' },
  },
  { timestamps: true }
);

iotDeviceSchema.index({ patientId: 1 });
iotDeviceSchema.index({ connectionStatus: 1 });

export const IoTDevice = mongoose.model<IIoTDevice>('IoTDevice', iotDeviceSchema);
