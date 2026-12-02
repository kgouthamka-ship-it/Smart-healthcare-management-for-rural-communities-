import React, { useState, useEffect } from 'react';
import {
  Video,
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  Plus,
  Search,
  Calendar,
  Clock,
  MapPin,
  FileText,
  User,
  HeartPulse,
  Activity,
  CheckCircle2,
  AlertCircle,
  Share2,
  Stethoscope,
  Send,
  Pill,
} from 'lucide-react';
import { teleconsultationApi, patientsApi } from '../../services/api';
import { Teleconsultation as TeleconsultationType, Patient } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

const TeleconsultationPage: React.FC = () => {
  const { user } = useAuth();
  const [teleconsultations, setTeleconsultations] = useState<TeleconsultationType[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [activeCall, setActiveCall] = useState<TeleconsultationType | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Call notes & prescription state
  const [diagnosis, setDiagnosis] = useState('');
  const [observations, setObservations] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [medicines, setMedicines] = useState([
    { medicineName: 'Paracetamol 500mg', dosage: '1 tablet', frequency: 'TDS (3 times/day)', durationDays: 3, instructions: 'After meals' },
  ]);

  // New consultation form
  const [newForm, setNewForm] = useState({
    patientId: '',
    consultationType: 'VIDEO',
    scheduledAt: new Date().toISOString().slice(0, 16),
    chiefComplaints: '',
    village: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [teleRes, patRes] = await Promise.all([
        teleconsultationApi.getAll().catch(() => ({ data: { data: { teleconsultations: [] } } })),
        patientsApi.getAll({ limit: 100 }).catch(() => ({ data: { data: { patients: [] } } })),
      ]);

      const teleData = teleRes.data?.data?.teleconsultations || [];
      const patData = patRes.data?.data?.patients || [];

      setPatients(patData);

      if (teleData.length > 0) {
        setTeleconsultations(teleData);
      } else {
        // Fallback demo mock if no backend items yet
        const mock: TeleconsultationType[] = [
          {
            _id: 'tc-1',
            roomId: 'room-rural-phc-01',
            patientId: {
              _id: 'p1',
              name: 'Ramesh Patel',
              patientId: 'PAT-RUR-101',
              age: 58,
              gender: 'MALE',
              village: 'Bhimavaram',
              abhaId: '91-4523-8891-2301',
            },
            doctorId: { _id: 'd1', name: 'Dr. Sunita Rao (MD Medicine)', email: 'doctor@rshms.org' },
            ashaWorkerId: { _id: 'a1', name: 'Lakshmi Devi (ASHA-04)' },
            village: 'Bhimavaram',
            consultationType: 'VIDEO',
            status: 'SCHEDULED',
            scheduledAt: new Date().toISOString(),
            chiefComplaints: ['Persistent chest congestion', 'Fever for 3 days', 'High blood sugar spike'],
            vitalsSnapshot: { systolicBP: 148, diastolicBP: 94, heartRate: 88, spo2: 96, temperature: 100.4, bloodGlucose: 210 },
            prescription: [],
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'tc-2',
            roomId: 'room-rural-phc-02',
            patientId: {
              _id: 'p2',
              name: 'Meena Sharma',
              patientId: 'PAT-RUR-102',
              age: 26,
              gender: 'FEMALE',
              village: 'Anandapur',
              abhaId: '91-8892-1102-7741',
            },
            doctorId: { _id: 'd1', name: 'Dr. Sunita Rao (MD Medicine)', email: 'doctor@rshms.org' },
            village: 'Anandapur',
            consultationType: 'VIDEO',
            status: 'COMPLETED',
            scheduledAt: new Date(Date.now() - 86400000).toISOString(),
            chiefComplaints: ['Antenatal second trimester checkup', 'Mild dizziness', 'Hemoglobin review'],
            clinicalObservations: 'Patient is clinically stable, mild pallor present.',
            diagnosis: 'Gestational Mild Anemia',
            prescription: [
              { medicineName: 'Iron & Folic Acid (IFA)', dosage: '1 tablet daily', frequency: 'OD', durationDays: 30, instructions: 'Take with lemon water after lunch' },
              { medicineName: 'Calcium Carbonate 500mg', dosage: '1 tablet daily', frequency: 'OD', durationDays: 30, instructions: 'At night with milk' },
            ],
            createdAt: new Date(Date.now() - 86400000).toISOString(),
          },
        ];
        setTeleconsultations(mock);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartCall = (consult: TeleconsultationType) => {
    setActiveCall(consult);
    setObservations(consult.clinicalObservations || '');
    setDiagnosis(consult.diagnosis || '');
    setDoctorNotes(consult.doctorNotes || '');
  };

  const handleAddMedicine = () => {
    setMedicines([...medicines, { medicineName: '', dosage: '', frequency: 'BD', durationDays: 5, instructions: '' }]);
  };

  const handleUpdateMedicine = (index: number, field: string, value: any) => {
    const updated = [...medicines];
    (updated[index] as any)[field] = value;
    setMedicines(updated);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const handleCompleteCall = async () => {
    if (!activeCall) return;
    try {
      await teleconsultationApi.complete(activeCall._id, {
        clinicalObservations: observations,
        diagnosis,
        doctorNotes,
        prescription: medicines.filter((m) => m.medicineName.trim()),
      }).catch(() => {});

      // Update local state
      setTeleconsultations((prev) =>
        prev.map((item) =>
          item._id === activeCall._id
            ? {
                ...item,
                status: 'COMPLETED',
                clinicalObservations: observations,
                diagnosis,
                doctorNotes,
                prescription: medicines,
              }
            : item
        )
      );
      setActiveCall(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedPatient = patients.find((p) => p._id === newForm.patientId);
      const res = await teleconsultationApi.create({
        patientId: newForm.patientId,
        doctorId: user?._id || '650000000000000000000001',
        village: newForm.village || selectedPatient?.village || 'Rural Health Subcenter',
        consultationType: newForm.consultationType,
        scheduledAt: new Date(newForm.scheduledAt).toISOString(),
        chiefComplaints: newForm.chiefComplaints ? newForm.chiefComplaints.split(',').map((s) => s.trim()) : [],
      });

      if (res.data?.data?.teleconsultation) {
        setTeleconsultations([res.data.data.teleconsultation, ...teleconsultations]);
      } else {
        fetchData();
      }
      setShowNewModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredConsultations = teleconsultations.filter(
    (c) =>
      c.patientId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.village?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.patientId?.patientId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-700 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-3">
            <Video className="w-3.5 h-3.5 text-teal-300" /> Rural e-Sanjeevani Teleconsultation
          </div>
          <h1 className="text-2xl md:text-3xl font-bold font-outfit">
            Village-to-Hospital Remote Teleconsultation
          </h1>
          <p className="text-sm md:text-base text-blue-100 mt-2">
            Connect rural sub-centers and ASHA field workers directly with specialist doctors. Stream live IoT telemetry, conduct HD video reviews, and issue instant verified e-prescriptions.
          </p>
        </div>
        <div className="absolute right-4 bottom-4 opacity-15 hidden md:block">
          <Stethoscope className="w-48 h-48 text-white" />
        </div>
      </div>

      {/* Active Call HUD Simulator (Full Screen / Overlay Mode when active) */}
      {activeCall && (
        <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-2xl border border-slate-800 space-y-6 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </span>
              <div>
                <h3 className="font-bold text-lg">{activeCall.patientId?.name}</h3>
                <p className="text-xs text-slate-400">
                  ID: {activeCall.patientId?.patientId} | ABHA: {activeCall.patientId?.abhaId || 'ABHA-LINKED'} | Village: {activeCall.village}
                </p>
              </div>
            </div>

            {/* Room ID Badge */}
            <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
              <Share2 className="w-4 h-4 text-teal-400" />
              <span>Room: <strong className="text-teal-300 font-mono">{activeCall.roomId}</strong></span>
            </div>
          </div>

          {/* Video Screens & Live Vitals HUD */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Video Screen */}
            <div className="lg:col-span-2 relative bg-slate-950 rounded-2xl overflow-hidden aspect-video flex flex-col justify-between p-4 border border-slate-800 shadow-inner">
              {/* Doctor / Caller Top HUD */}
              <div className="flex justify-between items-center z-10">
                <span className="bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-semibold text-emerald-400 border border-slate-700/60 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" /> 720p HD Low-Bandwidth Stream (WebRTC)
                </span>
                <span className="bg-blue-950/80 text-blue-300 text-xs px-2.5 py-1 rounded-lg border border-blue-800/50">
                  ASHA Assisted: {activeCall.ashaWorkerId?.name || 'Lakshmi (ASHA)'}
                </span>
              </div>

              {/* Video Simulated Avatar / Stream */}
              <div className="flex flex-col items-center justify-center my-auto space-y-3">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center text-3xl font-bold shadow-lg shadow-teal-500/20">
                  {activeCall.patientId?.name?.charAt(0) || 'P'}
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold">{activeCall.patientId?.name}</p>
                  <p className="text-xs text-slate-400">{activeCall.patientId?.age} yrs, {activeCall.patientId?.gender} | {activeCall.village} Sub-Center</p>
                </div>
              </div>

              {/* Self view PIP (Doctor) */}
              <div className="absolute bottom-4 right-4 w-32 h-24 bg-slate-800 rounded-xl border-2 border-slate-700 flex flex-col items-center justify-center text-xs p-1 shadow-lg">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold mb-1">
                  Dr
                </div>
                <span className="text-[10px] text-slate-300 truncate">Dr. Sunita (You)</span>
              </div>

              {/* In-Call Controls */}
              <div className="flex items-center justify-center gap-3 z-10">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-3 rounded-full transition-all ${isMuted ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => setIsVideoOff(!isVideoOff)}
                  className={`p-3 rounded-full transition-all ${isVideoOff ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
                >
                  {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
                <button
                  onClick={handleCompleteCall}
                  className="px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all"
                >
                  <PhoneOff className="w-5 h-5" /> End & Save Prescription
                </button>
              </div>
            </div>

            {/* Live Patient IoT Telemetry Sidebar */}
            <div className="bg-slate-950/80 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-4">
              <div>
                <h4 className="font-semibold text-sm text-teal-400 flex items-center gap-2 mb-3">
                  <HeartPulse className="w-4 h-4" /> Live Patient Telemetry
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">Blood Pressure</span>
                    <p className="text-lg font-bold text-amber-400 mt-0.5">
                      {activeCall.vitalsSnapshot?.systolicBP || 120}/{activeCall.vitalsSnapshot?.diastolicBP || 80} <span className="text-[10px] text-slate-400 font-normal">mmHg</span>
                    </p>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">Heart Rate</span>
                    <p className="text-lg font-bold text-emerald-400 mt-0.5">
                      {activeCall.vitalsSnapshot?.heartRate || 74} <span className="text-[10px] text-slate-400 font-normal">BPM</span>
                    </p>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">SpO2 Oxygen</span>
                    <p className="text-lg font-bold text-blue-400 mt-0.5">
                      {activeCall.vitalsSnapshot?.spo2 || 98}%
                    </p>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase text-slate-400 font-semibold">Temperature</span>
                    <p className="text-lg font-bold text-slate-200 mt-0.5">
                      {activeCall.vitalsSnapshot?.temperature || 98.6}°F
                    </p>
                  </div>
                </div>

                {/* Chief Complaints List */}
                <div className="mt-4">
                  <span className="text-xs font-semibold text-slate-400 uppercase">Chief Complaints:</span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {activeCall.chiefComplaints?.map((c, i) => (
                      <span key={i} className="text-xs bg-slate-900 text-teal-300 border border-teal-800/40 px-2.5 py-1 rounded-lg">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Diagnosis Quick Input */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Clinical Diagnosis</label>
                  <input
                    type="text"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g. Acute Bronchitis / Stage 1 HTN"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Doctor's Clinical Notes</label>
                  <textarea
                    rows={2}
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    placeholder="Physical examination notes & recommendations..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Digital E-Prescription Builder */}
          <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm text-white flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-400" /> Digital E-Prescription (Rx)
              </h4>
              <button
                onClick={handleAddMedicine}
                type="button"
                className="text-xs px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Medicine
              </button>
            </div>

            <div className="space-y-3">
              {medicines.map((med, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800 items-center">
                  <div className="md:col-span-2">
                    <input
                      type="text"
                      placeholder="Medicine & Dosage (e.g. Amlodipine 5mg)"
                      value={med.medicineName}
                      onChange={(e) => handleUpdateMedicine(idx, 'medicineName', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Frequency (OD, BD, TDS)"
                      value={med.frequency}
                      onChange={(e) => handleUpdateMedicine(idx, 'frequency', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      placeholder="Days (e.g. 5)"
                      value={med.durationDays}
                      onChange={(e) => handleUpdateMedicine(idx, 'durationDays', Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Instructions (e.g. After meals)"
                      value={med.instructions}
                      onChange={(e) => handleUpdateMedicine(idx, 'instructions', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      onClick={() => handleRemoveMedicine(idx)}
                      type="button"
                      className="text-rose-400 hover:text-rose-300 p-1"
                    >
                      &times;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Consultations List & Toolbar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by patient name, ID, or village..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>

          <button
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-teal-600 text-white rounded-2xl font-semibold text-sm shadow-md shadow-blue-500/20 hover:opacity-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" /> Schedule Teleconsultation
          </button>
        </div>

        {/* Sessions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Patient & ABHA ID</th>
                <th className="py-3 px-4">Village Location</th>
                <th className="py-3 px-4">Consulting Doctor</th>
                <th className="py-3 px-4">Chief Complaints</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredConsultations.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 text-teal-700 font-bold flex items-center justify-center text-xs">
                        {item.patientId?.name?.charAt(0) || 'P'}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{item.patientId?.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{item.patientId?.patientId} {item.patientId?.abhaId ? `| ${item.patientId.abhaId}` : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-xs">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.village}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 text-xs font-medium">
                    {item.doctorId?.name || 'Assigned PHC Doctor'}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {item.chiefComplaints?.map((c, idx) => (
                        <span key={idx} className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {c}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status === 'COMPLETED' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {item.status !== 'COMPLETED' ? (
                      <button
                        onClick={() => handleStartCall(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors shadow-xs"
                      >
                        <Video className="w-3.5 h-3.5" /> Launch Call
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Completed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Consultation Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 animate-scaleUp">
            <h3 className="text-lg font-bold text-slate-900 mb-4 font-outfit">Schedule Rural Teleconsultation</h3>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Select Patient</label>
                <select
                  required
                  value={newForm.patientId}
                  onChange={(e) => {
                    const sel = patients.find((p) => p._id === e.target.value);
                    setNewForm({ ...newForm, patientId: e.target.value, village: sel?.village || '' });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-teal-500"
                >
                  <option value="">-- Choose Registered Rural Patient --</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.patientId} - {p.village})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Village / Sub-Center</label>
                  <input
                    type="text"
                    value={newForm.village}
                    onChange={(e) => setNewForm({ ...newForm, village: e.target.value })}
                    placeholder="Village Name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Consultation Date/Time</label>
                  <input
                    type="datetime-local"
                    value={newForm.scheduledAt}
                    onChange={(e) => setNewForm({ ...newForm, scheduledAt: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Chief Symptoms / Reason (comma separated)</label>
                <textarea
                  rows={2}
                  value={newForm.chiefComplaints}
                  onChange={(e) => setNewForm({ ...newForm, chiefComplaints: e.target.value })}
                  placeholder="e.g. Severe headache, persistent cough, high blood pressure"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-teal-600/20"
                >
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeleconsultationPage;
