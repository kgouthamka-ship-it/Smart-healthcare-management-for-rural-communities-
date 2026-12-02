import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config';
import {
  User,
  UserRole,
  Patient,
  RiskLevel,
  VitalReading,
  VitalSource,
  Alert,
  AlertSeverity,
  AlertStatus,
  IoTDevice,
  ConnectionStatus,
  Teleconsultation,
  ConsultationStatus,
  ConsultationType,
  Inventory,
  MedicineCategory,
} from './models';
import { RiskEngine } from './services/risk-engine.service';

const connectDB = async () => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('MongoDB connected for seeding');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

const clearDB = async () => {
  console.log('Clearing existing data...');
  const collections = Object.keys(mongoose.connection.collections);
  for (const collectionName of collections) {
    await mongoose.connection.collections[collectionName].deleteMany({});
  }
  console.log('Database cleared.');
};

const seedUsers = async () => {
  console.log('Seeding users...');
  const salt = await bcrypt.genSalt(10);
  const password = await bcrypt.hash('password123', salt);

  const users = [
    { name: 'System Admin', email: 'admin@rmhms.com', phone: '9999999990', password, role: UserRole.ADMIN },
    { name: 'Dr. Sunita Rao (MD)', email: 'doctor1@rmhms.com', phone: '9999999991', password, role: UserRole.DOCTOR },
    { name: 'Dr. Rahul Sharma (NCD Specialist)', email: 'doctor2@rmhms.com', phone: '9999999992', password, role: UserRole.DOCTOR },
    { name: 'ASHA Worker Lakshmi', email: 'asha1@rmhms.com', phone: '9999999993', password, role: UserRole.HEALTHCARE_WORKER },
    { name: 'ANM Rekha Devi', email: 'anm1@rmhms.com', phone: '9999999994', password, role: UserRole.HEALTHCARE_WORKER },
  ];

  const createdUsers = await User.insertMany(users);
  console.log(`Created ${createdUsers.length} users.`);
  return createdUsers;
};

const seedPatientsAndVitals = async (users: any[]) => {
  console.log('Seeding rural patients, vitals, inventory & teleconsultations...');
  const doctors = users.filter((u) => u.role === UserRole.DOCTOR);
  const workers = users.filter((u) => u.role === UserRole.HEALTHCARE_WORKER);

  const villages = ['Bhimavaram', 'Kalyanpur', 'Anandapur', 'Shanti Nagar', 'Ganga Gram'];

  const patientProfiles = [
    { name: 'Ramesh Patel', gender: 'MALE', age: 58, category: 'CHRONIC', conditions: ['Hypertension', 'Type-2 Diabetes'] },
    { name: 'Meena Sharma', gender: 'FEMALE', age: 26, category: 'MATERNAL', conditions: ['Gestational Mild Anemia'], pregnant: true },
    { name: 'Gopal Krishna', gender: 'MALE', age: 68, category: 'GERIATRIC', conditions: ['COPD', 'Arthritis'] },
    { name: 'Pooja Devi', gender: 'FEMALE', age: 34, category: 'GENERAL', conditions: ['Acute Bronchitis'] },
    { name: 'Aarav Kumar', gender: 'MALE', age: 8, category: 'PEDIATRIC', conditions: ['Recurrent Viral Fever'] },
    { name: 'Sunita Yadav', gender: 'FEMALE', age: 46, category: 'CHRONIC', conditions: ['Stage 2 Hypertension'] },
    { name: 'Kavitha Reddy', gender: 'FEMALE', age: 24, category: 'MATERNAL', conditions: [], pregnant: true },
    { name: 'Suresh Verma', gender: 'MALE', age: 52, category: 'CHRONIC', conditions: ['Type-2 Diabetes'] },
    { name: 'Lakshmi Nair', gender: 'FEMALE', age: 62, category: 'GERIATRIC', conditions: ['Hypertension', 'Joint Pain'] },
    { name: 'Deepak Singh', gender: 'MALE', age: 29, category: 'GENERAL', conditions: ['Gastroenteritis'] },
    { name: 'Savitri Mishra', gender: 'FEMALE', age: 55, category: 'CHRONIC', conditions: ['Hypothyroidism', 'Hypertension'] },
    { name: 'Rekha Gupta', gender: 'FEMALE', age: 28, category: 'MATERNAL', conditions: ['High Blood Pressure History'], pregnant: true },
  ];

  const salt = await bcrypt.genSalt(10);
  const password = await bcrypt.hash('password123', salt);

  const createdPatients: any[] = [];

  for (let i = 0; i < patientProfiles.length; i++) {
    const prof = patientProfiles[i];
    const doctor = doctors[i % doctors.length];
    const worker = workers[i % workers.length];
    const village = villages[i % villages.length];
    const patientId = `PAT-RUR-${1000 + i + 1}`;
    const abhaId = `91-${1000 + i * 37}-${2000 + i * 49}-${3000 + i * 19}`;

    const patientUser = await User.create({
      name: prof.name,
      email: `patient${i + 1}@rmhms.com`,
      phone: `98765${String(10000 + i * 131).slice(0, 5)}`,
      password,
      role: UserRole.PATIENT,
    });

    const birthYear = 2026 - prof.age;
    const initialRisk = i === 0 || i === 5 ? RiskLevel.HIGH : i === 11 ? RiskLevel.CRITICAL : RiskLevel.LOW;

    const patient = await Patient.create({
      patientId,
      userId: patientUser._id,
      name: prof.name,
      gender: prof.gender as any,
      category: prof.category as any,
      abhaId,
      familyHeadName: prof.gender === 'MALE' ? prof.name : `${prof.name.split(' ')[0]} Family Head`,
      rationCardNo: `RC-RUR-${70000 + i * 142}`,
      dateOfBirth: new Date(birthYear, 4, 12),
      age: prof.age,
      phone: patientUser.phone,
      address: `House #${i * 4 + 12}, Gram Panchayat Road, ${village}`,
      village,
      taluk: 'Rural North Taluk',
      district: 'Central Rural District',
      state: 'State Rural Health Division',
      bloodGroup: i % 2 === 0 ? 'B+' : 'O+',
      assignedDoctor: doctor._id,
      assignedHealthcareWorker: worker._id,
      riskLevel: initialRisk,
      riskScore: initialRisk === RiskLevel.CRITICAL ? 85 : initialRisk === RiskLevel.HIGH ? 65 : 15,
      pregnancyNumber: prof.pregnant ? 1 : 0,
      gestationalAge: prof.pregnant ? 24 : undefined,
      chronicConditions: prof.conditions,
      allergies: [],
    });

    createdPatients.push(patient);

    // Create IoT Device for subset
    if (i % 2 === 0) {
      const deviceId = `IOT-DEV-${100 + i}`;
      await IoTDevice.create({
        deviceId,
        deviceName: `Village Smart Health MultiKit #${i + 1}`,
        deviceType: 'MultiVitalHub',
        patientId: patient._id,
        sensorType: 'BP + Glucose + SpO2 + Pulse',
        batteryLevel: 85 + (i % 15),
        connectionStatus: ConnectionStatus.ONLINE,
        mqttTopic: `rshms/telemetry/${patientId}`,
        location: village,
      });
    }

    // Historical vitals
    for (let d = 5; d >= 0; d--) {
      const timestamp = new Date();
      timestamp.setDate(timestamp.getDate() - d);

      let sbp = 120 + (Math.random() * 10 - 5);
      let dbp = 80 + (Math.random() * 8 - 4);
      let hr = 74 + (Math.random() * 10 - 5);
      let spo2 = 98 - Math.random() * 2;
      let sugar = 100 + Math.random() * 20;

      if (initialRisk === RiskLevel.HIGH) {
        sbp = 145 + Math.random() * 15;
        dbp = 92 + Math.random() * 8;
        sugar = 180 + Math.random() * 40;
      } else if (initialRisk === RiskLevel.CRITICAL) {
        sbp = 168 + Math.random() * 12;
        hr = 110 + Math.random() * 10;
        spo2 = 91 - Math.random() * 2;
      }

      const reading = await VitalReading.create({
        patientId: patient._id,
        source: VitalSource.IOT,
        systolicBP: sbp,
        diastolicBP: dbp,
        heartRate: hr,
        spo2: spo2,
        temperature: 98.4 + Math.random() * 0.8,
        bloodGlucose: sugar,
        hemoglobin: 12.5,
        timestamp,
      });

      if (d === 0) {
        await RiskEngine.updatePatientRisk(patient._id.toString(), reading);
      }
    }
  }

  // Seed Essential PHC Inventory Drugs
  console.log('Seeding PHC essential drugs...');
  const inventoryItems = [
    { name: 'Paracetamol 500mg', genericName: 'Acetaminophen', category: MedicineCategory.ESSENTIAL, batchNumber: 'PCM-2026-09A', quantityInStock: 850, unit: 'Tablets', reorderLevel: 200, expiryDate: new Date('2027-12-31') },
    { name: 'Amlodipine 5mg', genericName: 'Amlodipine Besylate', category: MedicineCategory.CHRONIC_CARE, batchNumber: 'AML-2025-11B', quantityInStock: 42, unit: 'Tablets', reorderLevel: 100, expiryDate: new Date('2026-11-30') },
    { name: 'Metformin 500mg', genericName: 'Metformin Hydrochloride', category: MedicineCategory.CHRONIC_CARE, batchNumber: 'MET-2026-03C', quantityInStock: 320, unit: 'Tablets', reorderLevel: 150, expiryDate: new Date('2027-05-15') },
    { name: 'Iron & Folic Acid (IFA)', genericName: 'Ferrous Sulfate + Folic Acid', category: MedicineCategory.MATERNAL_CHILD, batchNumber: 'IFA-2026-01K', quantityInStock: 1200, unit: 'Tablets', reorderLevel: 300, expiryDate: new Date('2027-09-30') },
    { name: 'Oral Rehydration Salts (ORS)', genericName: 'WHO Standard ORS', category: MedicineCategory.ESSENTIAL, batchNumber: 'ORS-2025-88X', quantityInStock: 25, unit: 'Packets', reorderLevel: 80, expiryDate: new Date('2026-08-20') },
    { name: 'Amoxicillin 250mg DT', genericName: 'Amoxicillin Trihydrate', category: MedicineCategory.ANTIBIOTIC, batchNumber: 'AMX-2026-44T', quantityInStock: 180, unit: 'Tablets', reorderLevel: 100, expiryDate: new Date('2027-02-28') },
    { name: 'Rapid Malaria Antigen RDT', genericName: 'Pf / Pv Rapid Diagnostic Kit', category: MedicineCategory.DIAGNOSTIC_KIT, batchNumber: 'MAL-2026-05D', quantityInStock: 18, unit: 'Kits', reorderLevel: 50, expiryDate: new Date('2026-10-15') },
  ];

  await Inventory.insertMany(
    inventoryItems.map((item) => ({
      ...item,
      isLowStock: item.quantityInStock <= item.reorderLevel,
      manufacturer: 'Govt Medical Supplies Depot',
      village: 'Central Rural PHC',
    }))
  );

  // Seed Teleconsultation sessions
  console.log('Seeding teleconsultation sessions...');
  if (createdPatients.length >= 2) {
    await Teleconsultation.create([
      {
        patientId: createdPatients[0]._id,
        doctorId: doctors[0]._id,
        ashaWorkerId: workers[0]._id,
        village: createdPatients[0].village,
        consultationType: ConsultationType.VIDEO,
        status: ConsultationStatus.SCHEDULED,
        scheduledAt: new Date(),
        roomId: 'room-rural-phc-01',
        chiefComplaints: ['Persistent chest congestion', 'Fever for 3 days', 'High blood sugar spike'],
        vitalsSnapshot: { systolicBP: 148, diastolicBP: 94, heartRate: 88, spo2: 96, temperature: 100.4, bloodGlucose: 210 },
      },
      {
        patientId: createdPatients[1]._id,
        doctorId: doctors[0]._id,
        ashaWorkerId: workers[0]._id,
        village: createdPatients[1].village,
        consultationType: ConsultationType.VIDEO,
        status: ConsultationStatus.COMPLETED,
        scheduledAt: new Date(Date.now() - 86400000),
        startedAt: new Date(Date.now() - 86400000),
        endedAt: new Date(Date.now() - 86400000 + 15 * 60 * 1000),
        roomId: 'room-rural-phc-02',
        chiefComplaints: ['Antenatal second trimester checkup', 'Mild dizziness', 'Hemoglobin review'],
        clinicalObservations: 'Patient is clinically stable, mild pallor present.',
        diagnosis: 'Gestational Mild Anemia',
        prescription: [
          { medicineName: 'Iron & Folic Acid (IFA)', dosage: '1 tablet daily', frequency: 'OD', durationDays: 30, instructions: 'Take with lemon water after lunch' },
          { medicineName: 'Calcium Carbonate 500mg', dosage: '1 tablet daily', frequency: 'OD', durationDays: 30, instructions: 'At night with milk' },
        ],
      },
    ]);
  }

  console.log('Finished seeding database.');
};

const runSeed = async () => {
  await connectDB();
  await clearDB();
  const users = await seedUsers();
  await seedPatientsAndVitals(users);

  console.log('✅ Rural Smart Healthcare Management System seeding completed successfully');
  process.exit(0);
};

runSeed();
