import React, { useState, useEffect } from 'react';
import { useParams, NavLink } from 'react-router';
import { patientsApi, vitalsApi, alertsApi } from '../../services/api';
import { useSocket } from '../../contexts/SocketContext';
import { Patient, VitalReading, Alert, RiskLevel, VitalSource } from '../../types';
import {
  ArrowLeft,
  HeartPulse,
  Activity,
  Calendar,
  Phone,
  MapPin,
  Clock,
  AlertTriangle,
  Plus,
  Radio,
  FileText,
  UserCheck,
  CheckCircle,
  Thermometer,
  Droplet,
  Baby
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area
} from 'recharts';

const PatientDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { latestVitalsUpdate, latestRiskUpdate } = useSocket();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [vitals, setVitals] = useState<VitalReading[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'charts' | 'record' | 'alerts'>('overview');
  const [isLoading, setIsLoading] = useState(true);

  // Manual vital record form
  const [manualForm, setManualForm] = useState({
    systolicBP: 120,
    diastolicBP: 80,
    heartRate: 75,
    spo2: 98,
    temperature: 36.6,
    fetalHeartRate: 140,
    hemoglobin: 12.0,
    bloodGlucose: 95,
    symptoms: '',
    notes: '',
  });
  const [isSubmittingVital, setIsSubmittingVital] = useState(false);
  const [vitalSubmitSuccess, setVitalSubmitSuccess] = useState(false);

  const fetchPatientData = async () => {
    if (!id) return;
    try {
      const [patientRes, vitalsRes, alertsRes] = await Promise.all([
        patientsApi.getById(id),
        vitalsApi.getByPatient(id, { limit: 50 }),
        alertsApi.getAll({ patientId: id }),
      ]);

      if (patientRes.data?.data?.patient) {
        setPatient(patientRes.data.data.patient);
      }
      if (vitalsRes.data?.data?.readings) {
        setVitals(vitalsRes.data.data.readings);
      }
      if (alertsRes.data?.data?.alerts) {
        setAlerts(alertsRes.data.data.alerts);
      }
    } catch (err) {
      console.error('Failed to load patient detail:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientData();
  }, [id]);

  // Live real-time socket updates for this patient
  useEffect(() => {
    if (latestVitalsUpdate && latestVitalsUpdate.patientId === id) {
      setVitals((prev) => [latestVitalsUpdate.data, ...prev]);
    }
  }, [latestVitalsUpdate, id]);

  useEffect(() => {
    if (latestRiskUpdate && latestRiskUpdate.patientId === id) {
      setPatient((prev) =>
        prev
          ? {
              ...prev,
              riskScore: latestRiskUpdate.data.riskScore,
              riskLevel: latestRiskUpdate.data.riskLevel,
            }
          : prev
      );
    }
  }, [latestRiskUpdate, id]);

  const handleRecordVitalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setIsSubmittingVital(true);
    try {
      const payload = {
        patientId: id,
        ...manualForm,
        symptoms: manualForm.symptoms ? manualForm.symptoms.split(',').map((s) => s.trim()) : [],
      };
      await vitalsApi.create(payload);
      setVitalSubmitSuccess(true);
      setTimeout(() => setVitalSubmitSuccess(false), 3000);
      fetchPatientData();
      setActiveTab('charts');
    } catch (err) {
      console.error('Failed to record vital:', err);
    } finally {
      setIsSubmittingVital(false);
    }
  };

  if (isLoading || !patient) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Format telemetry readings for Recharts
  const chartData = [...vitals]
    .reverse()
    .map((v) => ({
      time: new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      systolic: v.systolicBP,
      diastolic: v.diastolicBP,
      heartRate: v.heartRate,
      spo2: v.spo2,
      temperature: v.temperature,
      fetalHeartRate: v.fetalHeartRate,
    }));

  const latestReading = vitals[0];

  return (
    <div className="space-y-6">
      {/* Back button & Header Info */}
      <div>
        <NavLink
          to="/patients"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Patient List
        </NavLink>

        {/* Patient Profile Card */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-600 via-indigo-600 to-blue-600 text-white font-bold text-2xl flex items-center justify-center shadow-lg shadow-teal-500/20">
              {patient.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-2xl font-bold font-outfit text-slate-900">{patient.name}</h2>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {patient.patientId}
                </span>
                {(patient as any).category && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-100 text-teal-800">
                    {(patient as any).category}
                  </span>
                )}
                {(patient as any).abhaId && (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono">
                    ABHA: {(patient as any).abhaId}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500 mt-1.5 flex-wrap">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> {patient.village}, {patient.district || 'Rural District'}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {patient.phone}
                </span>
                <span>Age: <strong className="text-slate-700">{patient.age} yrs</strong></span>
                <span>Gender: <strong className="text-slate-700">{(patient as any).gender || 'Female'}</strong></span>
                <span>Blood: <strong className="text-slate-700">{patient.bloodGroup || 'O+'}</strong></span>
                {patient.gestationalAge && (
                  <span>Gestational: <strong className="text-pink-600">Week {patient.gestationalAge}</strong></span>
                )}
              </div>
              {(patient as any).chronicConditions && (patient as any).chronicConditions.length > 0 && (
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400">Chronic Care:</span>
                  {(patient as any).chronicConditions.map((cond: string, idx: number) => (
                    <span key={idx} className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-md font-medium">
                      {cond}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Teleconsultation & Risk Score Indicator Card */}
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            <NavLink
              to="/teleconsultations"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-md shadow-teal-600/20 transition-all"
            >
              <Activity className="w-4 h-4" /> Start Teleconsultation
            </NavLink>

            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Clinical Risk Score</div>
                <div className="text-xl font-extrabold font-outfit text-slate-900">
                  {patient.riskScore}%
                </div>
              </div>
              <div
                className={`px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider ${
                  patient.riskLevel === RiskLevel.CRITICAL
                    ? 'bg-rose-100 text-rose-700 border border-rose-200'
                    : patient.riskLevel === RiskLevel.HIGH
                    ? 'bg-orange-100 text-orange-700 border border-orange-200'
                    : patient.riskLevel === RiskLevel.MODERATE
                    ? 'bg-amber-100 text-amber-700 border border-amber-200'
                    : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                }`}
              >
                {patient.riskLevel}
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-px">
        {[
          { key: 'overview', label: 'Clinical Overview', icon: Activity },
          { key: 'charts', label: 'Telemetry Charts (Recharts)', icon: HeartPulse },
          { key: 'record', label: 'Record Vital Sign', icon: Plus },
          { key: 'alerts', label: `Alerts (${alerts.length})`, icon: AlertTriangle },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === tab.key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CLINICAL OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Latest Vitals Snapshot Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Blood Pressure</span>
              <div className="text-xl font-bold font-outfit text-slate-900 mt-1">
                {latestReading?.systolicBP ? `${latestReading.systolicBP}/${latestReading.diastolicBP}` : '120/80'}
                <span className="text-xs font-normal text-slate-400 ml-1">mmHg</span>
              </div>
              <div className="text-[10px] text-emerald-600 mt-1 font-medium">Norm: 100-130 / 65-85</div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Heart Rate</span>
              <div className="text-xl font-bold font-outfit text-slate-900 mt-1">
                {latestReading?.heartRate || '76'}
                <span className="text-xs font-normal text-slate-400 ml-1">bpm</span>
              </div>
              <div className="text-[10px] text-emerald-600 mt-1 font-medium">Norm: 60-100 bpm</div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Oxygen (SpO2)</span>
              <div className="text-xl font-bold font-outfit text-slate-900 mt-1">
                {latestReading?.spo2 || '98'}
                <span className="text-xs font-normal text-slate-400 ml-1">%</span>
              </div>
              <div className="text-[10px] text-emerald-600 mt-1 font-medium">Norm: ≥95%</div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Fetal Heart Rate</span>
              <div className="text-xl font-bold font-outfit text-slate-900 mt-1">
                {latestReading?.fetalHeartRate || '142'}
                <span className="text-xs font-normal text-slate-400 ml-1">bpm</span>
              </div>
              <div className="text-[10px] text-emerald-600 mt-1 font-medium">Norm: 120-160 bpm</div>
            </div>
          </div>

          {/* Quick Summary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm space-y-4">
              <h4 className="text-sm font-bold font-outfit text-slate-900 flex items-center gap-2">
                <Baby className="w-4 h-4 text-pink-500" /> Pregnancy & Antenatal Details
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Pregnancy Gravida:</span>
                  <span className="font-semibold text-slate-800">#{patient.pregnancyNumber || 1}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Gestational Age:</span>
                  <span className="font-semibold text-slate-800">Week {patient.gestationalAge || 18}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Last Menstrual Period:</span>
                  <span className="font-semibold text-slate-800">
                    {patient.lastMenstrualPeriod ? new Date(patient.lastMenstrualPeriod).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Expected Delivery (EDD):</span>
                  <span className="font-semibold text-blue-600">
                    {patient.expectedDeliveryDate ? new Date(patient.expectedDeliveryDate).toLocaleDateString() : 'Dec 2026'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm space-y-4">
              <h4 className="text-sm font-bold font-outfit text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" /> Assigned Healthcare Team
              </h4>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Obstetrician / Doctor</span>
                    <span className="font-bold text-slate-900">{patient.assignedDoctor?.name || 'Dr. Sarah Smith'}</span>
                  </div>
                  <span className="text-[10px] px-2 py-1 bg-blue-100 text-blue-700 rounded-lg font-semibold">Primary Physician</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">ASHA / ANM Worker</span>
                    <span className="font-bold text-slate-900">{patient.assignedHealthcareWorker?.name || 'ASHA Priya'}</span>
                  </div>
                  <span className="text-[10px] px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg font-semibold">Field Care</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TELEMETRY CHARTS (RECHARTS) */}
      {activeTab === 'charts' && (
        <div className="space-y-6">
          {/* Blood Pressure Chart */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-bold font-outfit text-slate-900">Blood Pressure Telemetry History</h4>
                <p className="text-xs text-slate-500">Systolic and Diastolic trends (mmHg)</p>
              </div>
              <span className="text-xs font-semibold text-blue-600 px-3 py-1 bg-blue-50 rounded-full">
                Real-Time Telemetry
              </span>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[50, 180]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="systolic" name="Systolic BP" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="diastolic" name="Diastolic BP" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Heart Rate & SpO2 Chart */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
              <h4 className="text-sm font-bold font-outfit text-slate-900 mb-1">Maternal & Fetal Heart Rate</h4>
              <p className="text-xs text-slate-500 mb-4">Recorded in beats per minute (bpm)</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[50, 180]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="heartRate" name="Maternal HR" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="fetalHeartRate" name="Fetal HR" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
              <h4 className="text-sm font-bold font-outfit text-slate-900 mb-1">Oxygen Saturation (SpO2)</h4>
              <p className="text-xs text-slate-500 mb-4">Target threshold: ≥95%</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSpO2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[80, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                    <Area type="monotone" dataKey="spo2" name="SpO2 (%)" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorSpO2)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RECORD MANUAL VITAL SIGN */}
      {activeTab === 'record' && (
        <div className="max-w-2xl bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm">
          <div className="mb-6">
            <h4 className="text-base font-bold font-outfit text-slate-900">Record Field Vital Signs</h4>
            <p className="text-xs text-slate-500">
              Submit manual clinical readings. The Risk Engine will automatically calculate updated decision support metrics.
            </p>
          </div>

          {vitalSubmitSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> Vitals recorded and Risk Score updated successfully!
            </div>
          )}

          <form onSubmit={handleRecordVitalSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Systolic BP (mmHg) *</label>
                <input
                  type="number"
                  required
                  value={manualForm.systolicBP}
                  onChange={(e) => setManualForm({ ...manualForm, systolicBP: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Diastolic BP (mmHg) *</label>
                <input
                  type="number"
                  required
                  value={manualForm.diastolicBP}
                  onChange={(e) => setManualForm({ ...manualForm, diastolicBP: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Heart Rate (bpm)</label>
                <input
                  type="number"
                  value={manualForm.heartRate}
                  onChange={(e) => setManualForm({ ...manualForm, heartRate: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SpO2 (%)</label>
                <input
                  type="number"
                  value={manualForm.spo2}
                  onChange={(e) => setManualForm({ ...manualForm, spo2: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fetal HR (bpm)</label>
                <input
                  type="number"
                  value={manualForm.fetalHeartRate}
                  onChange={(e) => setManualForm({ ...manualForm, fetalHeartRate: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Temp (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={manualForm.temperature}
                  onChange={(e) => setManualForm({ ...manualForm, temperature: parseFloat(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hemoglobin (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  value={manualForm.hemoglobin}
                  onChange={(e) => setManualForm({ ...manualForm, hemoglobin: parseFloat(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Glucose</label>
                <input
                  type="number"
                  value={manualForm.bloodGlucose}
                  onChange={(e) => setManualForm({ ...manualForm, bloodGlucose: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reported Symptoms (Comma-separated)</label>
              <input
                type="text"
                placeholder="e.g. Headache, Swollen feet, Dizziness"
                value={manualForm.symptoms}
                onChange={(e) => setManualForm({ ...manualForm, symptoms: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingVital}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-blue-600/20 cursor-pointer disabled:opacity-50 transition-all"
            >
              {isSubmittingVital ? 'Evaluating Risk & Saving...' : 'Submit Vital Readings'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: PATIENT ALERTS */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {alerts.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/70">
              <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <h5 className="font-bold text-slate-700 text-sm">No Active Alerts</h5>
              <p className="text-xs text-slate-400 mt-0.5">All monitored vital signs are currently within threshold.</p>
            </div>
          ) : (
            alerts.map((a) => (
              <div
                key={a._id}
                className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0 mt-0.5">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="font-bold text-slate-900 text-sm">{a.title}</h5>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 uppercase">
                        {a.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{a.message}</p>
                    <div className="text-[10px] text-slate-400 mt-2 flex items-center gap-3">
                      <span>Parameter: <strong>{a.parameter}</strong> ({a.currentValue})</span>
                      <span>Target: {a.expectedRange}</span>
                      <span>{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default PatientDetail;
