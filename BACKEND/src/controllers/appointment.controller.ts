import { Request, Response } from 'express';
import { Appointment } from '../models/Appointment';
import { AuthRequest } from '../middleware/auth';
import { UserRole } from '../models/User';
import { AuditService } from '../services/audit.service';

export const createAppointment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, doctorId, appointmentDate, appointmentTime, appointmentType, reason, notes } = req.body;

    const appointment = await Appointment.create({
      patientId,
      doctorId,
      healthcareWorkerId: req.user?.role === UserRole.HEALTHCARE_WORKER ? req.user.id : undefined,
      appointmentDate,
      appointmentTime,
      appointmentType,
      reason,
      notes,
    });

    await AuditService.log(
      req.user?.id || '',
      'CREATE_APPOINTMENT',
      'Appointment',
      appointment._id.toString(),
      `Scheduled appointment for patient ${patientId}`,
      req.ip || ''
    );

    res.status(201).json({ success: true, message: 'Appointment scheduled successfully', data: { appointment } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAppointments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, date, patientId } = req.query;
    const query: any = {};

    if (req.user?.role === UserRole.DOCTOR) {
      query.doctorId = req.user.id;
    } else if (req.user?.role === UserRole.HEALTHCARE_WORKER) {
      query.healthcareWorkerId = req.user.id;
    } else if (req.user?.role === UserRole.PATIENT) {
      query.patientId = req.user.id; // Assuming patientId in query matches the User's patient record id
    }

    if (status) query.status = status;
    if (patientId) query.patientId = patientId;
    if (date) {
      const startDate = new Date(date as string);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date as string);
      endDate.setHours(23, 59, 59, 999);
      query.appointmentDate = { $gte: startDate, $lte: endDate };
    }

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name patientId')
      .populate('doctorId', 'name')
      .populate('healthcareWorkerId', 'name')
      .sort({ appointmentDate: 1, appointmentTime: 1 });

    res.json({ success: true, data: { appointments } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAppointmentStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const { status, notes } = req.body;

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { status, ...(notes && { notes }) },
      { new: true }
    );

    if (!appointment) {
      res.status(404).json({ success: false, message: 'Appointment not found' });
      return;
    }

    await AuditService.log(
      req.user?.id || '',
      'UPDATE_APPOINTMENT',
      'Appointment',
      id,
      `Updated appointment status to ${status}`,
      req.ip || ''
    );

    res.json({ success: true, message: 'Appointment updated successfully', data: { appointment } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
