import React, { useState, useEffect } from 'react';
import { alertsApi } from '../../services/api';
import { Alert, AlertSeverity, AlertStatus } from '../../types';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  Search,
  Filter,
  Check,
  RotateCcw
} from 'lucide-react';

const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState({ OPEN: 0, ACKNOWLEDGED: 0, RESOLVED: 0, ESCALATED: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('');

  const fetchAlertsData = async () => {
    setIsLoading(true);
    try {
      const [alertsRes, statsRes] = await Promise.all([
        alertsApi.getAll({
          status: statusFilter || undefined,
          severity: severityFilter || undefined,
        }),
        alertsApi.getStats(),
      ]);

      if (alertsRes.data?.data?.alerts) {
        setAlerts(alertsRes.data.data.alerts);
      }
      if (statsRes.data?.data?.stats) {
        setStats(statsRes.data.data.stats);
      }
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAlertsData();
  }, [statusFilter, severityFilter]);

  const handleAcknowledge = async (alertId: string) => {
    try {
      await alertsApi.acknowledge(alertId);
      fetchAlertsData();
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  const handleResolve = async (alertId: string) => {
    try {
      await alertsApi.resolve(alertId);
      fetchAlertsData();
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  const handleEscalate = async (alertId: string) => {
    try {
      await alertsApi.escalate(alertId);
      fetchAlertsData();
    } catch (err) {
      console.error('Failed to escalate alert:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div>
        <h2 className="text-2xl font-bold font-outfit text-slate-900">Clinical Alert & Triage Center</h2>
        <p className="text-sm text-slate-500">
          Automated real-time early warning indicators from field vitals and IoT telemetry
        </p>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Open Alerts</span>
          <div className="text-2xl font-bold font-outfit text-rose-600 mt-1">{stats.OPEN}</div>
          <p className="text-[11px] text-slate-400 mt-1">Requires clinical evaluation</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Acknowledged</span>
          <div className="text-2xl font-bold font-outfit text-amber-600 mt-1">{stats.ACKNOWLEDGED}</div>
          <p className="text-[11px] text-slate-400 mt-1">In review by care team</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Escalated to Specialist</span>
          <div className="text-2xl font-bold font-outfit text-purple-600 mt-1">{stats.ESCALATED}</div>
          <p className="text-[11px] text-slate-400 mt-1">Referred to Obstetrician</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Resolved</span>
          <div className="text-2xl font-bold font-outfit text-emerald-600 mt-1">{stats.RESOLVED}</div>
          <p className="text-[11px] text-slate-400 mt-1">Care delivered & closed</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-600">Filters:</span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open Only</option>
          <option value="ACKNOWLEDGED">Acknowledged</option>
          <option value="ESCALATED">Escalated</option>
          <option value="RESOLVED">Resolved</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
        >
          <option value="">All Severities</option>
          <option value={AlertSeverity.CRITICAL}>Critical Only</option>
          <option value={AlertSeverity.HIGH}>High</option>
          <option value={AlertSeverity.WARNING}>Warning</option>
          <option value={AlertSeverity.INFO}>Info</option>
        </select>
      </div>

      {/* Alerts Feed */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : alerts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/70">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
          <h4 className="font-bold text-slate-800 text-base">No Matching Alerts</h4>
          <p className="text-xs text-slate-400 mt-1">All telemetry thresholds currently stable.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert._id}
              className={`p-5 rounded-2xl bg-white border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all ${
                alert.status === 'OPEN'
                  ? 'border-rose-200 bg-rose-50/20'
                  : alert.status === 'ACKNOWLEDGED'
                  ? 'border-amber-200 bg-amber-50/10'
                  : 'border-slate-200/70'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-2xl shrink-0 mt-0.5 ${
                    alert.severity === AlertSeverity.CRITICAL
                      ? 'bg-rose-100 text-rose-600'
                      : alert.severity === AlertSeverity.HIGH
                      ? 'bg-orange-100 text-orange-600'
                      : 'bg-amber-100 text-amber-600'
                  }`}
                >
                  <AlertTriangle className="w-6 h-6" />
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-slate-900 text-sm">{alert.title}</h4>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        alert.severity === AlertSeverity.CRITICAL
                          ? 'bg-rose-100 text-rose-700'
                          : alert.severity === AlertSeverity.HIGH
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        alert.status === 'OPEN'
                          ? 'bg-rose-600 text-white'
                          : alert.status === 'ACKNOWLEDGED'
                          ? 'bg-amber-500 text-white'
                          : alert.status === 'ESCALATED'
                          ? 'bg-purple-600 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {alert.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 mt-1 font-medium">{alert.message}</p>

                  <div className="flex items-center gap-4 text-[11px] text-slate-400 mt-2 flex-wrap">
                    <span>
                      Patient: <strong className="text-slate-700">{typeof alert.patientId === 'object' ? alert.patientId.name : 'Patient'}</strong>
                    </span>
                    <span>Parameter: <strong>{alert.parameter}</strong> ({alert.currentValue})</span>
                    <span>Normal Range: {alert.expectedRange}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                {alert.status === 'OPEN' && (
                  <button
                    onClick={() => handleAcknowledge(alert.alertId)}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Acknowledge
                  </button>
                )}

                {alert.status !== 'RESOLVED' && (
                  <>
                    <button
                      onClick={() => handleEscalate(alert.alertId)}
                      className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Escalate to MD
                    </button>
                    <button
                      onClick={() => handleResolve(alert.alertId)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      Resolve Alert
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Alerts;
