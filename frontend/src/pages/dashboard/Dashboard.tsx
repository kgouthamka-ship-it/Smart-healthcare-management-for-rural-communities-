import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { patientsApi, alertsApi, iotApi } from '../../services/api';
import { Patient, Alert, IoTDevice, RiskLevel, AlertSeverity } from '../../types';
import { Link } from 'lucide-react';
import { NavLink } from 'react-router';
import {
  Users,
  AlertTriangle,
  HeartPulse,
  Cpu,
  Activity,
  Plus,
  ArrowUpRight,
  Radio,
  Clock,
  MapPin,
  TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  AreaChart,
  Area
} from 'recharts';

const RISK_COLORS: Record<string, string> = {
  LOW: '#22c55e',
  MODERATE: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { latestVitalsUpdate, latestRiskUpdate, latestAlert } = useSocket();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientsRes, alertsRes, devicesRes] = await Promise.all([
          patientsApi.getAll({ limit: 100 }),
          alertsApi.getAll({ limit: 10 }),
          iotApi.getDevices(),
        ]);

        if (patientsRes.data?.data?.patients) {
          setPatients(patientsRes.data.data.patients);
        }
        if (alertsRes.data?.data?.alerts) {
          setAlerts(alertsRes.data.data.alerts);
        }
        if (devicesRes.data?.data?.devices) {
          setDevices(devicesRes.data.data.devices);
        }
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update on live socket events
  useEffect(() => {
    if (latestRiskUpdate) {
      setPatients((prev) =>
        prev.map((p) =>
          p._id === latestRiskUpdate.patientId
            ? { ...p, riskScore: latestRiskUpdate.data.riskScore, riskLevel: latestRiskUpdate.data.riskLevel }
            : p
        )
      );
    }
  }, [latestRiskUpdate]);

  useEffect(() => {
    if (latestAlert) {
      // Prepend to alerts list
      setAlerts((prev) => [
        {
          _id: `temp-${Date.now()}`,
          alertId: `ALT-${Date.now().toString().slice(-4)}`,
          patientId: {
            _id: latestAlert.patientId,
            name: latestAlert.patientName || 'Patient',
            patientId: 'ID',
          },
          parameter: latestAlert.alerts?.[0]?.parameter || 'Telemetry',
          currentValue: latestAlert.alerts?.[0]?.currentValue || 0,
          expectedRange: latestAlert.alerts?.[0]?.expectedRange || '',
          severity: latestAlert.alerts?.[0]?.severity || AlertSeverity.HIGH,
          title: latestAlert.alerts?.[0]?.title || 'Abnormal Telemetry',
          message: latestAlert.alerts?.[0]?.message || 'Abnormal vital sign detected',
          riskScore: latestAlert.riskScore || 50,
          status: 'OPEN' as any,
          createdAt: new Date().toISOString(),
        },
        ...prev.slice(0, 9),
      ]);
    }
  }, [latestAlert]);

  // Aggregate Metrics
  const totalPatients = patients.length;
  const criticalCases = patients.filter((p) => p.riskLevel === RiskLevel.CRITICAL).length;
  const highRiskCases = patients.filter((p) => p.riskLevel === RiskLevel.HIGH).length;
  const modRiskCases = patients.filter((p) => p.riskLevel === RiskLevel.MODERATE).length;
  const lowRiskCases = patients.filter((p) => p.riskLevel === RiskLevel.LOW).length;
  const openAlerts = alerts.filter((a) => a.status === 'OPEN').length;
  const onlineDevices = devices.filter((d) => d.connectionStatus === 'ONLINE').length;

  // Chart Data: Risk Distribution
  const riskDistributionData = [
    { name: 'Low Risk', value: lowRiskCases || 1, color: RISK_COLORS.LOW },
    { name: 'Moderate', value: modRiskCases, color: RISK_COLORS.MODERATE },
    { name: 'High Risk', value: highRiskCases, color: RISK_COLORS.HIGH },
    { name: 'Critical', value: criticalCases, color: RISK_COLORS.CRITICAL },
  ].filter((item) => item.value > 0);

  // Chart Data: Village breakdown
  const villageStats: Record<string, { total: number; highRisk: number }> = {};
  patients.forEach((p) => {
    const v = p.village || 'Other';
    if (!villageStats[v]) villageStats[v] = { total: 0, highRisk: 0 };
    villageStats[v].total += 1;
    if (p.riskLevel === RiskLevel.HIGH || p.riskLevel === RiskLevel.CRITICAL) {
      villageStats[v].highRisk += 1;
    }
  });
  const villageChartData = Object.keys(villageStats).map((v) => ({
    village: v,
    total: villageStats[v].total,
    highRisk: villageStats[v].highRisk,
  }));

  // Demo trend data for vitals
  const vitalsTrendData = [
    { time: '06:00', avgSystolic: 118, avgDiastolic: 76, avgHeartRate: 74 },
    { time: '09:00', avgSystolic: 122, avgDiastolic: 80, avgHeartRate: 78 },
    { time: '12:00', avgSystolic: 128, avgDiastolic: 82, avgHeartRate: 82 },
    { time: '15:00', avgSystolic: 124, avgDiastolic: 79, avgHeartRate: 79 },
    { time: '18:00', avgSystolic: 130, avgDiastolic: 84, avgHeartRate: 84 },
    { time: '21:00', avgSystolic: 121, avgDiastolic: 78, avgHeartRate: 75 },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 text-sm font-medium">Aggregating maternal healthcare metrics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Banner / Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-outfit text-slate-900">
            Welcome back, {user?.name}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Smart Healthcare Management System for Rural Communities (RSHMS)
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <NavLink
            to="/teleconsultations"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Radio className="w-3.5 h-3.5 text-teal-200" />
            Teleconsultation
          </NavLink>
          <NavLink
            to="/offline-sync"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            ASHA Field Sync
          </NavLink>
          <NavLink
            to="/patients"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Enroll Patient (ABHA)
          </NavLink>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Patients */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rural Patients Enrolled</span>
            <h3 className="text-2xl font-bold font-outfit text-slate-900 mt-1">{totalPatients}</h3>
            <p className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> Universal ABHA EHR Registry
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* High & Critical Risk */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">High Risk Triage Cases</span>
            <h3 className="text-2xl font-bold font-outfit text-rose-600 mt-1">
              {criticalCases + highRiskCases}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5">
              <span className="font-semibold text-rose-600">{criticalCases}</span> Critical · <span className="font-semibold text-amber-600">{highRiskCases}</span> High
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Open Telemetry Alerts */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Clinical Alerts</span>
            <h3 className="text-2xl font-bold font-outfit text-amber-600 mt-1">{openAlerts}</h3>
            <p className="text-xs text-slate-500 mt-1.5">Early warning decision signals</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <HeartPulse className="w-6 h-6" />
          </div>
        </div>

        {/* IoT Devices Status */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">IoT Telemetry Vitals</span>
            <h3 className="text-2xl font-bold font-outfit text-slate-900 mt-1">{onlineDevices} / {devices.length}</h3>
            <p className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> MQTT Transmitters Online
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Cpu className="w-6 h-6" />
          </div>
        </div>
      </div>


      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Distribution Donut Chart */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-base font-bold font-outfit text-slate-900">Maternal Risk Distribution</h4>
            <p className="text-xs text-slate-500 mt-0.5">Automated triage categorization</p>
          </div>

          <div className="h-64 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {riskDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            {riskDistributionData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-slate-600 truncate">{item.name}:</span>
                <span className="font-bold text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* High Risk by Village Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-base font-bold font-outfit text-slate-900">Village-Level Risk Breakdown</h4>
            <p className="text-xs text-slate-500 mt-0.5">Distribution of monitored mothers and high-risk flags</p>
          </div>

          <div className="h-64 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={villageChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="village" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="total" name="Total Patients" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="highRisk" name="High Risk Flags" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[11px] text-slate-400 text-right">
            Synced with rural health sub-centers
          </div>
        </div>
      </div>

      {/* Vital Sign Trend & Live Alert Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Telemetry Trend Area Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-base font-bold font-outfit text-slate-900">Cohort Vital Signs Telemetry (24h Trend)</h4>
              <p className="text-xs text-slate-500">Average Systolic/Diastolic BP and Heart Rate</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
              mmHg / bpm
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={vitalsTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSys" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorDia" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="avgSystolic" name="Systolic BP" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorSys)" />
                <Area type="monotone" dataKey="avgDiastolic" name="Diastolic BP" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorDia)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real-time Alerts Ticker */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h4 className="text-base font-bold font-outfit text-slate-900">Recent Alerts</h4>
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            </div>
            <NavLink to="/alerts" className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-72 pr-1">
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No active critical alerts detected.
              </div>
            ) : (
              alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert._id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        alert.severity === AlertSeverity.CRITICAL
                          ? 'bg-rose-100 text-rose-700'
                          : alert.severity === AlertSeverity.HIGH
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900 truncate">{alert.title}</h5>
                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                    {typeof alert.patientId === 'object' ? alert.patientId?.name : 'Patient'}: {alert.message}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Automated triage alarms</span>
            <span className="font-semibold text-blue-600">{alerts.length} Total</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
