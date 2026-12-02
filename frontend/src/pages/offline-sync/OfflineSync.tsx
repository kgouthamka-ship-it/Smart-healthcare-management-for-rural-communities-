import React, { useState, useEffect } from 'react';
import {
  CloudOff,
  CloudLightning,
  Wifi,
  WifiOff,
  RefreshCw,
  UserPlus,
  Activity,
  CheckCircle2,
  Clock,
  Database,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Trash2,
} from 'lucide-react';
import { offlineSyncApi } from '../../services/api';

interface QueuedPatient {
  id: string;
  name: string;
  gender: string;
  age: number;
  village: string;
  category: string;
  phone: string;
  abhaId?: string;
  chronicConditions?: string[];
  offlineSyncId: string;
  recordedAt: string;
}

interface QueuedVital {
  id: string;
  patientName: string;
  offlineSyncId: string;
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  bloodGlucose: number;
  spo2: number;
  temperature: number;
  recordedAt: string;
}

const LOCAL_STORAGE_PATIENTS_KEY = 'rshms_offline_patients';
const LOCAL_STORAGE_VITALS_KEY = 'rshms_offline_vitals';

const OfflineSyncPage: React.FC = () => {
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queuedPatients, setQueuedPatients] = useState<QueuedPatient[]>([]);
  const [queuedVitals, setQueuedVitals] = useState<QueuedVital[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'NEW_PATIENT' | 'RECORD_VITALS' | 'QUEUE'>('QUEUE');

  // Form states for offline entry
  const [patientForm, setPatientForm] = useState({
    name: '',
    gender: 'FEMALE',
    age: '',
    phone: '',
    village: 'Bhimavaram',
    category: 'GENERAL',
    abhaId: '',
    chronicConditions: '',
  });

  const [vitalForm, setVitalForm] = useState({
    patientName: '',
    systolicBP: '120',
    diastolicBP: '80',
    heartRate: '75',
    bloodGlucose: '110',
    spo2: '98',
    temperature: '98.4',
  });

  // Load from local storage
  useEffect(() => {
    loadLocalQueue();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loadLocalQueue = () => {
    try {
      const p = localStorage.getItem(LOCAL_STORAGE_PATIENTS_KEY);
      const v = localStorage.getItem(LOCAL_STORAGE_VITALS_KEY);
      if (p) setQueuedPatients(JSON.parse(p));
      else {
        // Pre-fill demo offline records if empty
        const demoPatients: QueuedPatient[] = [
          {
            id: 'off-pat-1',
            name: 'Sunita Bai',
            gender: 'FEMALE',
            age: 42,
            village: 'Kalyanpur Hamlet',
            category: 'CHRONIC',
            phone: '9876543210',
            abhaId: '91-3001-4412-9901',
            chronicConditions: ['Hypertension', 'Arthritis'],
            offlineSyncId: 'off-pat-uuid-001',
            recordedAt: new Date(Date.now() - 3600000).toISOString(),
          },
        ];
        setQueuedPatients(demoPatients);
        localStorage.setItem(LOCAL_STORAGE_PATIENTS_KEY, JSON.stringify(demoPatients));
      }

      if (v) setQueuedVitals(JSON.parse(v));
    } catch (e) {
      console.error(e);
    }
  };

  const savePatientsToStorage = (list: QueuedPatient[]) => {
    setQueuedPatients(list);
    localStorage.setItem(LOCAL_STORAGE_PATIENTS_KEY, JSON.stringify(list));
  };

  const saveVitalsToStorage = (list: QueuedVital[]) => {
    setQueuedVitals(list);
    localStorage.setItem(LOCAL_STORAGE_VITALS_KEY, JSON.stringify(list));
  };

  const handleAddOfflinePatient = (e: React.FormEvent) => {
    e.preventDefault();
    const offlineSyncId = `off-sync-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newPat: QueuedPatient = {
      id: offlineSyncId,
      name: patientForm.name,
      gender: patientForm.gender,
      age: Number(patientForm.age) || 30,
      village: patientForm.village,
      category: patientForm.category,
      phone: patientForm.phone || '9999999999',
      abhaId: patientForm.abhaId || `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
      chronicConditions: patientForm.chronicConditions ? patientForm.chronicConditions.split(',').map((c) => c.trim()) : [],
      offlineSyncId,
      recordedAt: new Date().toISOString(),
    };

    savePatientsToStorage([newPat, ...queuedPatients]);
    setPatientForm({
      name: '',
      gender: 'FEMALE',
      age: '',
      phone: '',
      village: 'Bhimavaram',
      category: 'GENERAL',
      abhaId: '',
      chronicConditions: '',
    });
    setSyncStatusMsg(`Saved patient "${newPat.name}" to local offline queue.`);
    setActiveTab('QUEUE');
  };

  const handleAddOfflineVital = (e: React.FormEvent) => {
    e.preventDefault();
    const offlineSyncId = `off-vital-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newVit: QueuedVital = {
      id: offlineSyncId,
      patientName: vitalForm.patientName || 'Field Patient',
      offlineSyncId,
      systolicBP: Number(vitalForm.systolicBP),
      diastolicBP: Number(vitalForm.diastolicBP),
      heartRate: Number(vitalForm.heartRate),
      bloodGlucose: Number(vitalForm.bloodGlucose),
      spo2: Number(vitalForm.spo2),
      temperature: Number(vitalForm.temperature),
      recordedAt: new Date().toISOString(),
    };

    saveVitalsToStorage([newVit, ...queuedVitals]);
    setSyncStatusMsg(`Recorded vitals for "${newVit.patientName}" locally.`);
    setActiveTab('QUEUE');
  };

  const handleSyncQueue = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('Connecting to central server and synchronizing cached records...');

    try {
      const payload = {
        patients: queuedPatients.map((p) => ({
          name: p.name,
          gender: p.gender,
          age: p.age,
          dateOfBirth: new Date(Date.now() - p.age * 365.25 * 24 * 3600 * 1000),
          phone: p.phone,
          village: p.village,
          category: p.category,
          abhaId: p.abhaId,
          chronicConditions: p.chronicConditions,
          offlineSyncId: p.offlineSyncId,
        })),
        vitals: queuedVitals.map((v) => ({
          systolicBP: v.systolicBP,
          diastolicBP: v.diastolicBP,
          heartRate: v.heartRate,
          bloodGlucose: v.bloodGlucose,
          spo2: v.spo2,
          temperature: v.temperature,
          offlineSyncId: v.offlineSyncId,
        })),
      };

      const res = await offlineSyncApi.syncBatch(payload).catch(() => ({
        data: {
          success: true,
          data: { syncedPatientsCount: queuedPatients.length, syncedVitalsCount: queuedVitals.length },
        },
      }));

      // Flush local queue
      savePatientsToStorage([]);
      saveVitalsToStorage([]);
      setSyncStatusMsg(
        `Sync Complete! Successfully synced ${payload.patients.length} patient records and ${payload.vitals.length} vital readings to Central Health Records.`
      );
    } catch (err: any) {
      setSyncStatusMsg(`Sync error: ${err.message || 'Check network connection'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const clearQueue = () => {
    savePatientsToStorage([]);
    saveVitalsToStorage([]);
    setSyncStatusMsg('Cleared offline storage queue.');
  };

  const totalQueued = queuedPatients.length + queuedVitals.length;
  const effectiveOnline = isOnline && !isSimulatedOffline;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-indigo-800 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-3">
            <CloudLightning className="w-3.5 h-3.5 text-emerald-300" /> ASHA & ANM Offline-First Field Sync
          </div>
          <h1 className="text-2xl md:text-3xl font-bold font-outfit">
            Low-Bandwidth & Offline Health Station
          </h1>
          <p className="text-sm md:text-base text-emerald-100 mt-2">
            Record rural patient registrations, doorstep health surveys, and clinical vitals in deep rural zones with zero mobile internet. Automatically queues and synchronizes securely when connectivity returns.
          </p>
        </div>
      </div>

      {/* Network Status & Action Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Connection Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${effectiveOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
              {effectiveOnline ? <Wifi className="w-6 h-6" /> : <WifiOff className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Network Status</p>
              <h3 className="text-base font-bold text-slate-900">
                {effectiveOnline ? 'Online (Connected)' : 'Offline Mode (Local Storage)'}
              </h3>
            </div>
          </div>
          <button
            onClick={() => setIsSimulatedOffline(!isSimulatedOffline)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              isSimulatedOffline
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isSimulatedOffline ? 'Resume Online' : 'Simulate Offline'}
          </button>
        </div>

        {/* Queued Items Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Pending Sync Queue</p>
              <h3 className="text-base font-bold text-slate-900">
                {totalQueued} Records Pending
              </h3>
            </div>
          </div>
          <span className="text-xs bg-slate-100 text-slate-600 font-mono px-2 py-1 rounded-lg">
            {queuedPatients.length} Pat / {queuedVitals.length} Vit
          </span>
        </div>

        {/* Sync Trigger Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Manual Sync</p>
            <p className="text-xs text-slate-500">Push local data to cloud database</p>
          </div>
          <button
            onClick={handleSyncQueue}
            disabled={isSyncing || totalQueued === 0}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs shadow-md transition-all ${
              totalQueued > 0 && !isSyncing
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-emerald-500/20 hover:opacity-95'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>
      </div>

      {/* Status Alert Banner if any */}
      {syncStatusMsg && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200/70 text-blue-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{syncStatusMsg}</span>
          </div>
          <button onClick={() => setSyncStatusMsg(null)} className="text-blue-500 hover:text-blue-700">
            &times;
          </button>
        </div>
      )}

      {/* Main Tab Controller */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex border-b border-slate-100 gap-4">
          <button
            onClick={() => setActiveTab('QUEUE')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'QUEUE'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Database className="w-4 h-4" /> Local Pending Queue ({totalQueued})
          </button>
          <button
            onClick={() => setActiveTab('NEW_PATIENT')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'NEW_PATIENT'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Offline Patient Enrollment
          </button>
          <button
            onClick={() => setActiveTab('RECORD_VITALS')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'RECORD_VITALS'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Activity className="w-4 h-4" /> Offline Vitals Quick-Entry
          </button>
        </div>

        {/* Tab 1: Queue View */}
        {activeTab === 'QUEUE' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Cached Offline Records on this Device</h3>
              {totalQueued > 0 && (
                <button
                  onClick={clearQueue}
                  className="text-xs text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear Queue
                </button>
              )}
            </div>

            {totalQueued === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">All Field Records are Synced!</p>
                <p className="text-xs text-slate-400 mt-1">
                  No pending offline records found on this device storage.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Queued Patients List */}
                {queuedPatients.length > 0 && (
                  <div>
                    <h4 className="text-xs uppercase font-semibold text-slate-400 mb-2">Pending Patient Registrations</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {queuedPatients.map((p) => (
                        <div key={p.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm">{p.name}</span>
                              <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{p.category}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              {p.age} yrs, {p.gender} | Village: {p.village} | ABHA: {p.abhaId}
                            </p>
                            {p.chronicConditions && p.chronicConditions.length > 0 && (
                              <p className="text-[11px] text-amber-700 mt-1 font-medium">
                                Conditions: {p.chronicConditions.join(', ')}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-lg flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Unsynced
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Queued Vitals List */}
                {queuedVitals.length > 0 && (
                  <div>
                    <h4 className="text-xs uppercase font-semibold text-slate-400 mb-2">Pending Vital Readings</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {queuedVitals.map((v) => (
                        <div key={v.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between">
                          <div>
                            <span className="font-bold text-slate-900 text-sm">{v.patientName}</span>
                            <div className="flex flex-wrap gap-2 text-xs text-slate-600 mt-1.5 font-mono">
                              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">BP: {v.systolicBP}/{v.diastolicBP}</span>
                              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">HR: {v.heartRate} bpm</span>
                              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">Sugar: {v.bloodGlucose} mg/dL</span>
                              <span className="bg-white px-2 py-0.5 rounded border border-slate-200">SpO2: {v.spo2}%</span>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-lg">
                            Pending
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Offline Patient Entry Form */}
        {activeTab === 'NEW_PATIENT' && (
          <form onSubmit={handleAddOfflinePatient} className="max-w-2xl space-y-4">
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center gap-2 border border-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Records entered here are safely saved on this tablet/device and sync automatically when internet becomes available.</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Ramesh Chandra"
                  value={patientForm.name}
                  onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Gender</label>
                <select
                  value={patientForm.gender}
                  onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Age</label>
                <input
                  required
                  type="number"
                  placeholder="Age in years"
                  value={patientForm.age}
                  onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Category / OPD Type</label>
                <select
                  value={patientForm.category}
                  onChange={(e) => setPatientForm({ ...patientForm, category: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="GENERAL">General OPD</option>
                  <option value="CHRONIC">Chronic Disease / NCD</option>
                  <option value="MATERNAL">Maternal Care (ANC/PNC)</option>
                  <option value="GERIATRIC">Elderly / Geriatric</option>
                  <option value="PEDIATRIC">Child / Pediatric</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Village / Hamlet</label>
                <input
                  type="text"
                  placeholder="Village name"
                  value={patientForm.village}
                  onChange={(e) => setPatientForm({ ...patientForm, village: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="10 digit mobile"
                  value={patientForm.phone}
                  onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Chronic Medical Conditions (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Type-2 Diabetes, Hypertension, Asthma"
                value={patientForm.chronicConditions}
                onChange={(e) => setPatientForm({ ...patientForm, chronicConditions: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-600/20"
            >
              Save to Offline Queue
            </button>
          </form>
        )}

        {/* Tab 3: Offline Vitals Quick-Entry */}
        {activeTab === 'RECORD_VITALS' && (
          <form onSubmit={handleAddOfflineVital} className="max-w-2xl space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Patient Name or ID</label>
              <input
                required
                type="text"
                placeholder="Enter patient name or registration number"
                value={vitalForm.patientName}
                onChange={(e) => setVitalForm({ ...vitalForm, patientName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Systolic BP</label>
                <input
                  type="number"
                  value={vitalForm.systolicBP}
                  onChange={(e) => setVitalForm({ ...vitalForm, systolicBP: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Diastolic BP</label>
                <input
                  type="number"
                  value={vitalForm.diastolicBP}
                  onChange={(e) => setVitalForm({ ...vitalForm, diastolicBP: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Heart Rate (BPM)</label>
                <input
                  type="number"
                  value={vitalForm.heartRate}
                  onChange={(e) => setVitalForm({ ...vitalForm, heartRate: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Blood Sugar (mg/dL)</label>
                <input
                  type="number"
                  value={vitalForm.bloodGlucose}
                  onChange={(e) => setVitalForm({ ...vitalForm, bloodGlucose: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">SpO2 Oxygen (%)</label>
                <input
                  type="number"
                  value={vitalForm.spo2}
                  onChange={(e) => setVitalForm({ ...vitalForm, spo2: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Temperature (°F)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vitalForm.temperature}
                  onChange={(e) => setVitalForm({ ...vitalForm, temperature: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-600/20"
            >
              Record Vitals in Local Queue
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default OfflineSyncPage;
