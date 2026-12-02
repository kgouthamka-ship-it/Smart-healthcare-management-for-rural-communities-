import React from 'react';
import { Outlet, Navigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { Activity, ShieldCheck, HeartPulse, Stethoscope } from 'lucide-react';

const AuthLayout: React.FC = () => {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-950 font-inter text-slate-100">
      {/* Left branding banner */}
      <div className="md:w-1/2 p-8 md:p-16 flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 border-b md:border-b-0 md:border-r border-slate-800">
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -left-20 -bottom-20 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <HeartPulse className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-outfit tracking-tight text-white">RMHMS</h1>
              <p className="text-xs text-blue-400 font-medium">Rural Maternal Health Platform</p>
            </div>
          </div>

          <div className="space-y-4 max-w-lg">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Activity className="w-3.5 h-3.5" /> IoT-Enabled Healthcare
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold font-outfit text-white leading-tight">
              Early Warning & Remote Care for Rural Mothers
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Empowering ASHA, ANM workers, and doctors with automated vital sign alerts, telemetry, and decision support across rural communities.
            </p>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-2 gap-4 mt-12 pt-8 border-t border-slate-800/80">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-slate-200">Decision Support</h4>
              <p className="text-xs text-slate-400">Rule-based scoring & non-diagnostic early alarms</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Stethoscope className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-slate-200">Live Telemetry</h4>
              <p className="text-xs text-slate-400">MQTT IoT sensor sync & instant triage</p>
            </div>
          </div>
        </div>

        <div className="mt-8 text-xs text-slate-500">
          Decision Support System. Early warning scores do not replace certified medical evaluation.
        </div>
      </div>

      {/* Right Form Area */}
      <div className="md:w-1/2 flex items-center justify-center p-6 md:p-12 bg-slate-900">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
