import { Request, Response } from 'express';
import { Patient, RiskLevel } from '../models/Patient';
import { User, UserRole } from '../models/User';
import { Pregnancy, PregnancyStatus } from '../models/Pregnancy';
import { AuditService } from '../services/audit.service';
import { AuthRequest } from '../middleware/auth';

export const createPatient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const patientId = `PAT-${Date.now().toString(36).toUpperCase()}`;
    
    // Create user account for the patient
    let userId = req.body.userId;
    if (!userId && req.body.email) {
      const existingUser = await User.findOne({ email: req.body.email });
      if (existingUser) {
        userId = existingUser._id;
      } else {
        const user = await User.create({
          name: req.body.name,
          email: req.body.email,
          phone: req.body.phone,
          password: req.body.password || 'default123',
          role: UserRole.PATIENT,
        });
        userId = user._id;
      }
    }

    // Calculate age from DOB
    const dob = new Date(req.body.dateOfBirth);
    const age = req.body.age || Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));

    // Calculate EDD from LMP (Naegele's rule: LMP + 280 days)
    let expectedDeliveryDate = req.body.expectedDeliveryDate;
    if (!expectedDeliveryDate && req.body.lastMenstrualPeriod) {
      const lmp = new Date(req.body.lastMenstrualPeriod);
      expectedDeliveryDate = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
    }

    // Calculate gestational age
    let gestationalAge = 0;
    if (req.body.lastMenstrualPeriod) {
      const lmp = new Date(req.body.lastMenstrualPeriod);
      gestationalAge = Math.floor((Date.now() - lmp.getTime()) / (7 * 24 * 60 * 60 * 1000));
    }

    const patient = await Patient.create({
      patientId,
      userId,
      name: req.body.name,
      gender: req.body.gender || 'FEMALE',
      category: req.body.category || 'GENERAL',
      abhaId: req.body.abhaId,
      familyHeadName: req.body.familyHeadName,
      rationCardNo: req.body.rationCardNo,
      dateOfBirth: dob,
      age,
      phone: req.body.phone,
      address: req.body.address,
      village: req.body.village,
      taluk: req.body.taluk,
      district: req.body.district,
      state: req.body.state,
      emergencyContact: req.body.emergencyContact,
      bloodGroup: req.body.bloodGroup,
      pregnancyNumber: req.body.pregnancyNumber || 0,
      expectedDeliveryDate,
      lastMenstrualPeriod: req.body.lastMenstrualPeriod,
      gestationalAge,
      assignedDoctor: req.body.assignedDoctor,
      assignedHealthcareWorker: req.body.assignedHealthcareWorker || req.user?.id,
      healthCenter: req.body.healthCenter,
      existingMedicalConditions: req.body.existingMedicalConditions || [],
      chronicConditions: req.body.chronicConditions || [],
      previousPregnancyComplications: req.body.previousPregnancyComplications || [],
      allergies: req.body.allergies || [],
      riskLevel: req.body.riskLevel || RiskLevel.LOW,
      riskScore: 0,
      offlineSyncId: req.body.offlineSyncId,
    });

    // Create pregnancy record only if maternal/LMP is provided
    if (req.body.lastMenstrualPeriod && req.body.category === 'MATERNAL') {
      await Pregnancy.create({
        patientId: patient._id,
        pregnancyNumber: patient.pregnancyNumber || 1,
        lastMenstrualPeriod: req.body.lastMenstrualPeriod,
        expectedDeliveryDate: expectedDeliveryDate,
        previousPregnancies: req.body.previousPregnancies || 0,
        previousComplications: req.body.previousPregnancyComplications || [],
        highRiskFactors: req.body.highRiskFactors || [],
      });
    }

    await AuditService.log(req.user?.id || '', 'CREATE', 'Patient', patient._id.toString(), `Patient registered: ${patient.name}`, req.ip || '');

    const populatedPatient = await Patient.findById(patient._id)
      .populate('assignedDoctor', 'name email phone')
      .populate('assignedHealthcareWorker', 'name email phone')
      .populate('healthCenter', 'name');

    res.status(201).json({ success: true, message: 'Patient registered successfully', data: { patient: populatedPatient } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPatients = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search, riskLevel, village, doctor, healthcareWorker, category, gender } = req.query;
    const query: any = {};

    // Role-based filtering
    if (req.user?.role === UserRole.DOCTOR) {
      query.assignedDoctor = req.user.id;
    } else if (req.user?.role === UserRole.HEALTHCARE_WORKER) {
      query.assignedHealthcareWorker = req.user.id;
    } else if (req.user?.role === UserRole.PATIENT) {
      query.userId = req.user.id;
    }

    // Search by name, ID, phone, village, ABHA ID
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { patientId: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { village: { $regex: search, $options: 'i' } },
        { abhaId: { $regex: search, $options: 'i' } },
      ];
    }

    // Filters
    if (riskLevel) query.riskLevel = riskLevel;
    if (category) query.category = category;
    if (gender) query.gender = gender;
    if (village) query.village = { $regex: village, $options: 'i' };
    if (doctor) query.assignedDoctor = doctor;
    if (healthcareWorker) query.assignedHealthcareWorker = healthcareWorker;


    const skip = (Number(page) - 1) * Number(limit);
    const patients = await Patient.find(query)
      .populate('assignedDoctor', 'name email phone')
      .populate('assignedHealthcareWorker', 'name email phone')
      .populate('healthCenter', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Patient.countDocuments(query);

    res.json({
      success: true,
      data: {
        patients,
        pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPatientById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const patient = await Patient.findById(req.params.id)
      .populate('assignedDoctor', 'name email phone')
      .populate('assignedHealthcareWorker', 'name email phone')
      .populate('healthCenter', 'name address phone');

    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient not found' });
      return;
    }

    res.json({ success: true, data: { patient } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePatient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('assignedDoctor', 'name email phone')
      .populate('assignedHealthcareWorker', 'name email phone');

    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient not found' });
      return;
    }

    await AuditService.log(req.user?.id || '', 'UPDATE', 'Patient', patient._id.toString(), `Patient updated: ${patient.name}`, req.ip || '');

    res.json({ success: true, message: 'Patient updated', data: { patient } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePatient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string' || !id) {
      res.status(400).json({ success: false, message: 'Invalid ID' });
      return;
    }
    const patient = await Patient.findByIdAndDelete(id);
    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient not found' });
      return;
    }
    await AuditService.log(req.user?.id || '', 'DELETE', 'Patient', id, `Patient deleted: ${patient.name}`, req.ip || '');
    res.json({ success: true, message: 'Patient deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getHighRiskPatients = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const query: any = { riskLevel: { $in: [RiskLevel.HIGH, RiskLevel.CRITICAL] } };
    if (req.user?.role === UserRole.DOCTOR) query.assignedDoctor = req.user.id;
    if (req.user?.role === UserRole.HEALTHCARE_WORKER) query.assignedHealthcareWorker = req.user.id;

    const patients = await Patient.find(query)
      .populate('assignedDoctor', 'name email phone')
      .populate('assignedHealthcareWorker', 'name email phone')
      .sort({ riskScore: -1 });

    res.json({ success: true, data: { patients } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
