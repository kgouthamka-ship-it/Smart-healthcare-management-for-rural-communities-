import { Request, Response } from 'express';
import { IoTDevice, ConnectionStatus } from '../models/IoTDevice';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/audit.service';

export const registerDevice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { deviceId, deviceName, deviceType, sensorType, patientId, location } = req.body;

    const existingDevice = await IoTDevice.findOne({ deviceId });
    if (existingDevice) {
      res.status(409).json({ success: false, message: 'Device ID already registered' });
      return;
    }

    const device = await IoTDevice.create({
      deviceId,
      deviceName,
      deviceType,
      sensorType,
      patientId,
      location,
      mqttTopic: `maternal/${patientId || 'unassigned'}/vitals`,
      connectionStatus: ConnectionStatus.OFFLINE,
    });

    await AuditService.log(
      req.user?.id || '',
      'REGISTER_DEVICE',
      'IoTDevice',
      device._id.toString(),
      `Registered new IoT device: ${deviceId}`,
      req.ip || ''
    );

    res.status(201).json({ success: true, message: 'Device registered successfully', data: { device } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDevices = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, patientId } = req.query;
    const query: any = {};

    if (status) query.connectionStatus = status;
    if (patientId) query.patientId = patientId;

    const devices = await IoTDevice.find(query)
      .populate('patientId', 'name patientId riskLevel')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { devices } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDevice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const { patientId } = req.body;
    
    const updateData = { ...req.body };
    // Auto-update mqttTopic if patient changes
    if (patientId) {
      updateData.mqttTopic = `maternal/${patientId}/vitals`;
    }

    const device = await IoTDevice.findByIdAndUpdate(id, updateData, { new: true })
      .populate('patientId', 'name patientId');

    if (!device) {
      res.status(404).json({ success: false, message: 'Device not found' });
      return;
    }

    await AuditService.log(
      req.user?.id || '',
      'UPDATE_DEVICE',
      'IoTDevice',
      device._id.toString(),
      `Updated IoT device: ${device.deviceId}`,
      req.ip || ''
    );

    res.json({ success: true, message: 'Device updated', data: { device } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteDevice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const device = await IoTDevice.findByIdAndDelete(id);

    if (!device) {
      res.status(404).json({ success: false, message: 'Device not found' });
      return;
    }

    await AuditService.log(
      req.user?.id || '',
      'DELETE_DEVICE',
      'IoTDevice',
      id,
      `Deleted IoT device: ${device.deviceId}`,
      req.ip || ''
    );

    res.json({ success: true, message: 'Device deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
