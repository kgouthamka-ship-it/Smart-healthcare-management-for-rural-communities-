export enum UserRole {
  ADMIN = 'ADMIN',
  DOCTOR = 'DOCTOR',
  HEALTHCARE_WORKER = 'HEALTHCARE_WORKER',
  PATIENT = 'PATIENT',
}

export enum RiskLevel {
  LOW = 'LOW',
  MODERATE = 'MODERATE',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum PatientCategory {
  GENERAL = 'GENERAL',
  CHRONIC = 'CHRONIC',
  MATERNAL = 'MATERNAL',
  PEDIATRIC = 'PEDIATRIC',
  GERIATRIC = 'GERIATRIC',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
  ESCALATED = 'ESCALATED',
}

export enum ConnectionStatus {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  LOW_BATTERY = 'LOW_BATTERY',
}

export enum VitalSource {
  MANUAL = 'MANUAL',
  IOT = 'IOT',
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  profileImage?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Patient {
  _id: string;
  patientId: string;
  userId?: string | User;
  name: string;
  gender?: Gender;
  category?: PatientCategory;
  abhaId?: string;
  familyHeadName?: string;
  rationCardNo?: string;
  dateOfBirth: string;
  age: number;
  phone: string;
  address?: string;
  village: string;
  taluk?: string;
  district?: string;
  state?: string;
  bloodGroup?: string;
  pregnancyNumber?: number;
  expectedDeliveryDate?: string;
  lastMenstrualPeriod?: string;
  gestationalAge?: number;
  assignedDoctor?: User;
  assignedHealthcareWorker?: User;
  healthCenter?: { _id: string; name: string };
  existingMedicalConditions?: string[];
  chronicConditions?: string[];
  previousPregnancyComplications?: string[];
  allergies?: string[];
  riskLevel: RiskLevel;
  riskScore: number;
  profileImage?: string;
  createdAt: string;
}

export interface VitalReading {
  _id: string;
  patientId: string;
  deviceId?: string;
  source: VitalSource;
  systolicBP?: number;
  diastolicBP?: number;
  heartRate?: number;
  spo2?: number;
  temperature?: number;
  weight?: number;
  bloodGlucose?: number;
  hemoglobin?: number;
  respiratoryRate?: number;
  fetalHeartRate?: number;
  symptoms?: string[];
  notes?: string;
  timestamp: string;
}

export interface Alert {
  _id: string;
  alertId: string;
  patientId: {
    _id: string;
    name: string;
    patientId: string;
    phone?: string;
    village?: string;
  } | string;
  parameter: string;
  currentValue: number;
  expectedRange: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  riskScore: number;
  status: AlertStatus;
  acknowledgedBy?: { _id: string; name: string; role: string };
  resolvedBy?: { _id: string; name: string; role: string };
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

export interface IoTDevice {
  _id: string;
  deviceId: string;
  deviceName: string;
  deviceType: string;
  patientId?: { _id: string; name: string; patientId: string; riskLevel: RiskLevel };
  sensorType: string;
  batteryLevel: number;
  connectionStatus: ConnectionStatus;
  lastCommunication?: string;
  firmwareVersion: string;
  mqttTopic: string;
  location?: string;
  createdAt: string;
}

export interface Appointment {
  _id: string;
  patientId: { _id: string; name: string; patientId: string };
  doctorId?: { _id: string; name: string };
  healthcareWorkerId?: { _id: string; name: string };
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: 'CHECKUP' | 'FOLLOW_UP' | 'EMERGENCY' | 'CONSULTATION' | 'ANTENATAL' | 'TELECONSULTATION';
  reason?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'MISSED';
  notes?: string;
  createdAt: string;
}

export interface Teleconsultation {
  _id: string;
  patientId: { _id: string; name: string; patientId: string; age?: number; gender?: string; village?: string; abhaId?: string };
  doctorId: { _id: string; name: string; email?: string };
  ashaWorkerId?: { _id: string; name: string };
  village: string;
  consultationType: 'VIDEO' | 'AUDIO' | 'ASHA_ASSISTED';
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  scheduledAt: string;
  startedAt?: string;
  endedAt?: string;
  roomId: string;
  chiefComplaints: string[];
  clinicalObservations?: string;
  diagnosis?: string;
  prescription: Array<{
    medicineName: string;
    dosage: string;
    frequency: string;
    durationDays: number;
    instructions: string;
  }>;
  vitalsSnapshot?: {
    systolicBP?: number;
    diastolicBP?: number;
    heartRate?: number;
    spo2?: number;
    temperature?: number;
    bloodGlucose?: number;
  };
  followUpDate?: string;
  referralRequired?: boolean;
  referralFacility?: string;
  doctorNotes?: string;
  createdAt: string;
}

export interface MedicineItem {
  _id: string;
  name: string;
  genericName: string;
  category: 'ESSENTIAL' | 'CHRONIC_CARE' | 'MATERNAL_CHILD' | 'EMERGENCY' | 'ANTIBIOTIC' | 'DIAGNOSTIC_KIT';
  batchNumber: string;
  village?: string;
  quantityInStock: number;
  unit: string;
  reorderLevel: number;
  expiryDate: string;
  manufacturer: string;
  isLowStock: boolean;
  notes?: string;
}

