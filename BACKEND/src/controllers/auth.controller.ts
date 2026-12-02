import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User, UserRole } from '../models';
import { Patient } from '../models/Patient';
import { config } from '../config';
import { AuditService } from '../services/audit.service';
import { AuthRequest } from '../middleware/auth';

const generateToken = (user: any): string => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as any }
  );
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(409).json({ success: false, message: 'Email already registered' });
      return;
    }

    const user = await User.create({ name, email, phone, password, role: role || UserRole.PATIENT });
    const token = generateToken(user);

    // If patient role, create a patient record
    if (user.role === UserRole.PATIENT) {
      const patientId = `PAT-${Date.now().toString(36).toUpperCase()}`;
      await Patient.create({
        patientId,
        userId: user._id,
        name: user.name,
        dateOfBirth: req.body.dateOfBirth || new Date('1995-01-01'),
        age: req.body.age || 25,
        phone: user.phone,
        village: req.body.village || 'Unknown',
      });
    }

    await AuditService.log(user._id.toString(), 'REGISTER', 'User', user._id.toString(), `New user registered: ${email}`, req.ip || '');

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: { user, token },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ success: false, message: 'Account is deactivated' });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    const token = generateToken(user);

    await AuditService.log(user._id.toString(), 'LOGIN', 'User', user._id.toString(), `User logged in: ${email}`, req.ip || '');

    res.json({
      success: true,
      message: 'Login successful',
      data: { user, token },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }
    res.json({ success: true, data: { user } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updates = { name: req.body.name, phone: req.body.phone, profileImage: req.body.profileImage };
    const user = await User.findByIdAndUpdate(req.user?.id, updates, { new: true, runValidators: true });
    res.json({ success: true, message: 'Profile updated', data: { user } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal whether user exists
      res.json({ success: true, message: 'If an account exists with this email, a reset link will be sent.' });
      return;
    }
    // In production, send actual email with reset token
    console.log(`[MOCK] Password reset requested for: ${email}`);
    res.json({ success: true, message: 'If an account exists with this email, a reset link will be sent.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, newPassword } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password reset successful' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
