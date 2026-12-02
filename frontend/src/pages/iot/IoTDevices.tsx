import React, { useState, useEffect } from 'react';
import { iotApi } from '../../services/api';
import { IoTDevice, ConnectionStatus } from '../../types';
import {
  Cpu,
  Plus,
  Battery,
  BatteryCharging,
  Wifi,
  WifiOff,
  Radio,
  MapPin,
  Clock,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const IoTDevices: React.FC = () => {
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    deviceId: `DEV-${Math.floor(1000 + Math.random() * 9000)}`,
    deviceName: 'Field VitalMonitor Unit',
    deviceType: 'VitalMonitor Multiparameter',
    sensorType: 'BP + SpO2 + FHR',
    location: 'Rampur Sub-Center',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDevices = async () => {
    setIsLoading(true);
    try {
      const res = await iotApi.getDevices();
      if (res.data?.data?.devices) {
        setDevices(res.data.data.devices);
      }
    } catch (err) {
      console.error('Failed to load IoT devices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await iotApi.registerDevice(formData);
      setIsModalOpen(false);
      fetchDevices();
    } catch (err) {
      console.error('Failed to register device:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-outfit text-slate-900">IoT Telemetry Node Fleet</h2>
          <p className="text-sm text-slate-500">
            Manage field-deployed vital sign telemetry kits and MQTT sensor gateways
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Provision New IoT Device
        </button>
      </div>

      {/* Device Cards Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : devices.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/70">
          <Cpu className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <h4 className="font-bold text-slate-700 text-base">No IoT Devices Provisioned</h4>
          <p className="text-xs text-slate-400 mt-1">Click the button above to register your first telemetry node.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {devices.map((dev) => (
            <div
              key={dev._id}
              className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm truncate">{dev.deviceName}</h4>
                      <span className="text-[11px] text-slate-400 font-mono">{dev.deviceId}</span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 uppercase ${
                      dev.connectionStatus === ConnectionStatus.ONLINE
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        dev.connectionStatus === ConnectionStatus.ONLINE ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    ></span>
                    {dev.connectionStatus}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Sensor Array:</span>
                    <span className="font-medium text-slate-800">{dev.sensorType}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Assigned Patient:</span>
                    <span className="font-semibold text-blue-600 truncate max-w-[140px]">
                      {typeof dev.patientId === 'object' ? dev.patientId?.name : 'Field Pool Node'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Battery Level:</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1">
                      <Battery className="w-3.5 h-3.5 text-emerald-600" /> {dev.batteryLevel || 95}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Location:</span>
                    <span className="text-slate-700 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {dev.location || 'Rural Center'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate">Topic: <code className="text-[10px] text-slate-600">{dev.mqttTopic}</code></span>
                <span className="font-mono">v{dev.firmwareVersion || '1.0.0'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Provision Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold font-outfit text-slate-900">Provision Telemetry Node</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterDevice} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hardware Device ID *</label>
                <input
                  type="text"
                  required
                  value={formData.deviceId}
                  onChange={(e) => setFormData({ ...formData, deviceId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Device Name / Model *</label>
                <input
                  type="text"
                  required
                  value={formData.deviceName}
                  onChange={(e) => setFormData({ ...formData, deviceName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sensor Configuration</label>
                <input
                  type="text"
                  value={formData.sensorType}
                  onChange={(e) => setFormData({ ...formData, sensorType: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sub-Center / Village Base</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Provisioning...' : 'Save & Deploy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default IoTDevices;
