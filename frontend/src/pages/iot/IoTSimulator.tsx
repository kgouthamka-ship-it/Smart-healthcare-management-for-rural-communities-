import React, { useState, useEffect } from 'react';
import { patientsApi, vitalsApi, iotApi } from '../../services/api';
import { Patient, IoTDevice, VitalSource } from '../../types';
import {
  Radio,
  Play,
  Square,
  Zap,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Send,
  WifiOff,
  BatteryLow
} from 'lucide-react';

const IoTSimulator: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('DEV-1002');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [intervalId, setIntervalId] = useState<any>(null);
  const [transmissionLogs, setTransmissionLogs] = useState<Array<{ time: string; payload: any; status: string }>>([]);

  // Telemetry Parameters
  const [vitals, setVitals] = useState({
    systolicBP: 120,
    diastolicBP: 80,
    heartRate: 75,
    spo2: 98,
    temperature: 36.6,
    fetalHeartRate: 140,
    bloodGlucose: 95,
    hemoglobin: 12.5,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientsRes, devicesRes] = await Promise.all([
          patientsApi.getAll({ limit: 50 }),
          iotApi.getDevices(),
        ]);
        if (patientsRes.data?.data?.patients?.length > 0) {
          setPatients(patientsRes.data.data.patients);
          setSelectedPatientId(patientsRes.data.data.patients[0]._id);
        }
        if (devicesRes.data?.data?.devices?.length > 0) {
          setDevices(devicesRes.data.data.devices);
          setSelectedDeviceId(devicesRes.data.data.devices[0].deviceId);
        }
      } catch (err) {
        console.error('Failed to load simulator dependencies:', err);
      }
    };
    fetchData();
  }, []);

  const setPreset = (type: 'NORMAL' | 'ABNORMAL' | 'CRITICAL') => {
    if (type === 'NORMAL') {
      setVitals({
        systolicBP: 118 + Math.floor(Math.random() * 6),
        diastolicBP: 78 + Math.floor(Math.random() * 4),
        heartRate: 72 + Math.floor(Math.random() * 8),
        spo2: 98,
        temperature: 36.6,
        fetalHeartRate: 138 + Math.floor(Math.random() * 8),
        bloodGlucose: 90 + Math.floor(Math.random() * 10),
        hemoglobin: 12.2,
      });
    } else if (type === 'ABNORMAL') {
      setVitals({
        systolicBP: 144 + Math.floor(Math.random() * 6),
        diastolicBP: 94 + Math.floor(Math.random() * 4),
        heartRate: 104 + Math.floor(Math.random() * 6),
        spo2: 93,
        temperature: 37.9,
        fetalHeartRate: 168 + Math.floor(Math.random() * 4),
        bloodGlucose: 155,
        hemoglobin: 9.8,
      });
    } else {
      setVitals({
        systolicBP: 168 + Math.floor(Math.random() * 8),
        diastolicBP: 112 + Math.floor(Math.random() * 6),
        heartRate: 124 + Math.floor(Math.random() * 10),
        spo2: 88,
        temperature: 38.8,
        fetalHeartRate: 186 + Math.floor(Math.random() * 6),
        bloodGlucose: 240,
        hemoglobin: 6.8,
      });
    }
  };

  const transmitTelemetry = async (overrideVitals?: typeof vitals) => {
    if (!selectedPatientId) return;

    const payload = {
      patientId: selectedPatientId,
      deviceId: selectedDeviceId,
      source: VitalSource.IOT,
      ...(overrideVitals || vitals),
      timestamp: new Date().toISOString(),
    };

    try {
      await vitalsApi.create(payload);
      setTransmissionLogs((prev) => [
        {
          time: new Date().toLocaleTimeString(),
          payload,
          status: 'SUCCESS (MQTT/REST)',
        },
        ...prev.slice(0, 19),
      ]);
    } catch (err: any) {
      setTransmissionLogs((prev) => [
        {
          time: new Date().toLocaleTimeString(),
          payload,
          status: `FAILED: ${err.message}`,
        },
        ...prev.slice(0, 19),
      ]);
    }
  };

  const startSimulation = () => {
    if (isSimulating) return;
    setIsSimulating(true);
    const id = setInterval(() => {
      // Small jitter around current vitals
      transmitTelemetry();
    }, 4000);
    setIntervalId(id);
  };

  const stopSimulation = () => {
    if (intervalId) clearInterval(intervalId);
    setIsSimulating(false);
  };

  const selectedPatient = patients.find((p) => p._id === selectedPatientId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-outfit text-slate-900 flex items-center gap-2.5">
            <Radio className="w-6 h-6 text-indigo-600 animate-pulse" />
            IoT Telemetry Simulation Studio
          </h2>
          <p className="text-sm text-slate-500">
            Transmit simulated MQTT vitals to test Risk Engine scoring, alerts, and live dashboard graphs
          </p>
        </div>

        {/* Live Simulator Status */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              isSimulating
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 animate-pulse'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isSimulating ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
            {isSimulating ? 'Continuous Telemetry Emitting (4s)' : 'Simulator Idle'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Device & Patient Config */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-4">
            <h4 className="text-sm font-bold font-outfit text-slate-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-600" /> Transmitter Configuration
            </h4>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Patient Mother</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-medium"
              >
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.patientId}) - {p.village}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned IoT Device Node</label>
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-medium"
              >
                {devices.map((d) => (
                  <option key={d._id} value={d.deviceId}>
                    {d.deviceName} ({d.deviceId})
                  </option>
                ))}
              </select>
            </div>

            {selectedPatient && (
              <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-xs space-y-1">
                <div className="font-semibold text-slate-800">Current Patient State:</div>
                <div className="text-slate-600">
                  Risk Level: <strong className="text-blue-700">{selectedPatient.riskLevel}</strong> ({selectedPatient.riskScore}%)
                </div>
                <div className="text-slate-500">
                  MQTT Topic: <code className="bg-white px-1.5 py-0.5 rounded text-[10px] text-blue-600">maternal/{selectedPatient.patientId}/vitals</code>
                </div>
              </div>
            )}
          </div>

          {/* Quick Scenario Injectors */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-3">
            <h4 className="text-sm font-bold font-outfit text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" /> One-Click Scenario Presets
            </h4>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setPreset('NORMAL')}
                className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition-colors flex items-center justify-between text-xs font-bold text-emerald-800 cursor-pointer"
              >
                <span>Generate Normal Reading</span>
                <span className="text-[10px] font-normal text-emerald-600">120/80 BP, 98% SpO2</span>
              </button>

              <button
                type="button"
                onClick={() => setPreset('ABNORMAL')}
                className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-left transition-colors flex items-center justify-between text-xs font-bold text-amber-800 cursor-pointer"
              >
                <span>Generate Abnormal Reading</span>
                <span className="text-[10px] font-normal text-amber-600">145/95 BP, 93% SpO2</span>
              </button>

              <button
                type="button"
                onClick={() => setPreset('CRITICAL')}
                className="p-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-left transition-colors flex items-center justify-between text-xs font-bold text-rose-800 cursor-pointer"
              >
                <span>Generate Critical Alarm</span>
                <span className="text-[10px] font-normal text-rose-600">170/115 BP, 88% SpO2</span>
              </button>
            </div>
          </div>
        </div>

        {/* Center/Right: Parameter Adjuster & Transmitter Controls */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-sm space-y-5">
            <h4 className="text-sm font-bold font-outfit text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" /> Sensor Payload Calibrator
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Systolic BP (mmHg)</label>
                <input
                  type="number"
                  value={vitals.systolicBP}
                  onChange={(e) => setVitals({ ...vitals, systolicBP: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Diastolic BP (mmHg)</label>
                <input
                  type="number"
                  value={vitals.diastolicBP}
                  onChange={(e) => setVitals({ ...vitals, diastolicBP: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Heart Rate (bpm)</label>
                <input
                  type="number"
                  value={vitals.heartRate}
                  onChange={(e) => setVitals({ ...vitals, heartRate: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">SpO2 Oxygen (%)</label>
                <input
                  type="number"
                  value={vitals.spo2}
                  onChange={(e) => setVitals({ ...vitals, spo2: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fetal HR (bpm)</label>
                <input
                  type="number"
                  value={vitals.fetalHeartRate}
                  onChange={(e) => setVitals({ ...vitals, fetalHeartRate: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Temperature (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vitals.temperature}
                  onChange={(e) => setVitals({ ...vitals, temperature: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Glucose (mg/dL)</label>
                <input
                  type="number"
                  value={vitals.bloodGlucose}
                  onChange={(e) => setVitals({ ...vitals, bloodGlucose: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Hemoglobin (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vitals.hemoglobin}
                  onChange={(e) => setVitals({ ...vitals, hemoglobin: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Action Buttons Toolbar */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => transmitTelemetry()}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Send className="w-4 h-4" /> Transmit Single Reading
              </button>

              {!isSimulating ? (
                <button
                  type="button"
                  onClick={startSimulation}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Play className="w-4 h-4 text-emerald-400" /> Start Continuous Stream (4s)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopSimulation}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Square className="w-4 h-4" /> Stop Continuous Stream
                </button>
              )}
            </div>
          </div>

          {/* Live Transmission Log Stream */}
          <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 shadow-xl space-y-3 font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                Live Telemetry Transmission Console
              </span>
              <span className="text-[10px] text-slate-500">Auto-logging real-time payload bursts</span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-2 text-xs">
              {transmissionLogs.length === 0 ? (
                <div className="text-slate-600 text-center py-6 text-[11px]">
                  No payloads dispatched yet. Click 'Transmit Single Reading' or 'Start Continuous Stream' above.
                </div>
              ) : (
                transmissionLogs.map((log, index) => (
                  <div key={index} className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                    <div className="flex items-center justify-between text-slate-400 mb-1">
                      <span>[{log.time}]</span>
                      <span className="text-emerald-400 font-bold">{log.status}</span>
                    </div>
                    <div className="text-slate-300">
                      BP: <span className="text-blue-400">{log.payload.systolicBP}/{log.payload.diastolicBP}</span> · HR: <span className="text-emerald-400">{log.payload.heartRate}</span> · SpO2: <span className="text-cyan-400">{log.payload.spo2}%</span> · Fetal HR: <span className="text-purple-400">{log.payload.fetalHeartRate}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IoTSimulator;
