import { Request, Response } from 'express';
import { Alert, AlertStatus } from '../models/Alert';
import { UserRole } from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { AlertService } from '../services/alert.service';
import { AuditService } from '../services/audit.service';

export const getAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, severity, patientId, limit = 50, page = 1 } = req.query;
    const query: any = {};

    // Role-based visibility
    if (req.user?.role === UserRole.DOCTOR) {
      query.assignedDoctor = req.user.id;
    } else if (req.user?.role === UserRole.HEALTHCARE_WORKER) {
      query.assignedHealthcareWorker = req.user.id;
    } else if (req.user?.role === UserRole.PATIENT) {
      query.patientId = req.user.id; // Usually patients shouldn't see raw alerts, but if needed
    }

    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (patientId) query.patientId = patientId;

    const skip = (Number(page) - 1) * Number(limit);
    const alerts = await Alert.find(query)
      .populate('patientId', 'name patientId phone village')
      .populate('acknowledgedBy', 'name role')
      .populate('resolvedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Alert.countDocuments(query);

    res.json({
      success: true,
      data: {
        alerts,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const acknowledgeAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const userId = req.user?.id || '';

    const alert = await AlertService.acknowledgeAlert(id, userId);

    if (!alert) {
      res.status(404).json({ success: false, message: 'Alert not found or already processed' });
      return;
    }

    await AuditService.log(userId, 'ACKNOWLEDGE', 'Alert', id, `Acknowledged alert ${id}`, req.ip || '');

    res.json({ success: true, message: 'Alert acknowledged', data: { alert } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resolveAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const userId = req.user?.id || '';

    const alert = await AlertService.resolveAlert(id, userId);

    if (!alert) {
      res.status(404).json({ success: false, message: 'Alert not found or already resolved' });
      return;
    }

    await AuditService.log(userId, 'RESOLVE', 'Alert', id, `Resolved alert ${id}`, req.ip || '');

    res.json({ success: true, message: 'Alert resolved', data: { alert } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const escalateAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const userId = req.user?.id || '';

    const alert = await AlertService.escalateAlert(id);

    if (!alert) {
      res.status(404).json({ success: false, message: 'Alert not found' });
      return;
    }

    await AuditService.log(userId, 'ESCALATE', 'Alert', id, `Escalated alert ${id}`, req.ip || '');

    res.json({ success: true, message: 'Alert escalated', data: { alert } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAlertStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const query: any = {};
    
    if (req.user?.role === UserRole.DOCTOR) {
      query.assignedDoctor = req.user.id;
    } else if (req.user?.role === UserRole.HEALTHCARE_WORKER) {
      query.assignedHealthcareWorker = req.user.id;
    }

    const stats = await Alert.aggregate([
      { $match: query },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const formattedStats = {
      OPEN: 0,
      ACKNOWLEDGED: 0,
      RESOLVED: 0,
      ESCALATED: 0
    };

    stats.forEach(stat => {
      formattedStats[stat._id as keyof typeof formattedStats] = stat.count;
    });

    res.json({ success: true, data: { stats: formattedStats } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
