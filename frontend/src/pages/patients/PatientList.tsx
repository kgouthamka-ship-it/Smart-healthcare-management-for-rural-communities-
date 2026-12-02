import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router';
import { patientsApi } from '../../services/api';
import { Patient, RiskLevel } from '../../types';
import {
  Search,
  Filter,
  Plus,
  ChevronRight,
  AlertTriangle,
  HeartPulse,
  MapPin,
  Calendar,
  X,
  CheckCircle2,
  AlertCircle,
  User,
  ShieldCheck,
  Video,
} from 'lucide-react';

const PatientList: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRisk, setSelectedRisk] = useState<string>('');
  const [selectedVillage, setSelectedVillage] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Registration modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    gender: 'FEMALE',
    category: 'GENERAL',
    phone: '',
    dateOfBirth: '1985-06-15',
    age: 39,
    village: 'Bhimavaram',
    address: 'House #44, Main Gram Panchayat Road',
    bloodGroup: 'B+',
    abhaId: '',
    familyHeadName: '',
    chronicConditions: '',
    pregnancyNumber: 0,
    lastMenstrualPeriod: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalMessage, setModalMessage] = useState<string | null>(null);

  const fetchPatients = async () => {
    setIsLoading(true);
    try {
      const res = await patientsApi.getAll({
        search: search || undefined,
        riskLevel: selectedRisk || undefined,
        village: selectedVillage || undefined,
        category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
      });
      if (res.data?.data?.patients) {
        setPatients(res.data.data.patients);
      }
    } catch (err) {
      console.error('Failed to fetch patients:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchPatients();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [search, selectedRisk, selectedVillage, selectedCategory]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setModalMessage(null);
    try {
      const generatedAbha =
        formData.abhaId ||
        `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;

      await patientsApi.create({
        ...formData,
        abhaId: generatedAbha,
        chronicConditions: formData.chronicConditions
          ? formData.chronicConditions.split(',').map((c) => c.trim())
          : [],
      });
      setIsModalOpen(false);
      fetchPatients();
    } catch (err: any) {
      setModalMessage(err.response?.data?.message || 'Failed to register patient');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRiskBadge = (level: RiskLevel, score: number) => {
    switch (level) {
      case RiskLevel.CRITICAL:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
            CRITICAL ({score}%)
          </span>
        );
      case RiskLevel.HIGH:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 border border-orange-200">
            HIGH ({score}%)
          </span>
        );
      case RiskLevel.MODERATE:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
            MODERATE ({score}%)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
            LOW ({score}%)
          </span>
        );
    }
  };

  const getCategoryBadge = (category?: string) => {
    switch (category) {
      case 'CHRONIC':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-700">CHRONIC NCD</span>;
      case 'MATERNAL':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-pink-100 text-pink-700">MATERNAL</span>;
      case 'GERIATRIC':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700">ELDERLY</span>;
      case 'PEDIATRIC':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-100 text-teal-700">PEDIATRIC</span>;
      default:
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">GENERAL OPD</span>;
    }
  };

  const villages = Array.from(new Set(patients.map((p) => p.village))).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-outfit text-slate-900">Rural Patient & Family Health Records</h2>
          <p className="text-sm text-slate-500">Universal digital health records (EHR & ABHA) across rural villages</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-600 hover:opacity-95 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Enroll New Rural Patient
        </button>
      </div>

      {/* Filter and Search Controls */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/70 shadow-sm flex flex-col md:flex-row items-center gap-4">
        {/* Search input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, Patient ID, ABHA Health ID, Phone, or Village..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-500"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 font-medium focus:outline-none focus:border-teal-500"
          >
            <option value="ALL">All Categories</option>
            <option value="GENERAL">General OPD</option>
            <option value="CHRONIC">Chronic Disease / NCD</option>
            <option value="MATERNAL">Maternal Care</option>
            <option value="GERIATRIC">Elderly / Geriatric</option>
            <option value="PEDIATRIC">Pediatric</option>
          </select>

          {/* Risk Filter */}
          <select
            value={selectedRisk}
            onChange={(e) => setSelectedRisk(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Risk Levels</option>
            <option value={RiskLevel.CRITICAL}>Critical Risk</option>
            <option value={RiskLevel.HIGH}>High Risk</option>
            <option value={RiskLevel.MODERATE}>Moderate Risk</option>
            <option value={RiskLevel.LOW}>Low Risk</option>
          </select>

          {/* Village Filter */}
          <select
            value={selectedVillage}
            onChange={(e) => setSelectedVillage(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Villages</option>
            {villages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Patient Table Cards */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : patients.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/70 p-8">
          <HeartPulse className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-700">No patients matching filter criteria</h4>
          <p className="text-xs text-slate-400 mt-1">Try adjusting your search terms or enrolling a new patient.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-100 tracking-wider">
                <tr>
                  <th className="px-6 py-4">Patient & ABHA ID</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Village Location</th>
                  <th className="px-6 py-4">Chronic / Medical Condition</th>
                  <th className="px-6 py-4">Assigned Caregiver</th>
                  <th className="px-6 py-4">Risk Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((patient) => (
                  <tr key={patient._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {patient.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{patient.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {patient.patientId} · {patient.age} yrs · {patient.gender || 'F'} · {patient.bloodGroup || 'O+'}
                          </div>
                          {patient.abhaId && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded font-mono mt-0.5">
                              <ShieldCheck className="w-3 h-3" /> {patient.abhaId}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      {getCategoryBadge((patient as any).category)}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {patient.village}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[140px]">{patient.phone}</div>
                    </td>

                    <td className="px-6 py-4">
                      {(patient as any).chronicConditions && (patient as any).chronicConditions.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {(patient as any).chronicConditions.map((c: string, idx: number) => (
                            <span key={idx} className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                              {c}
                            </span>
                          ))}
                        </div>
                      ) : (patient as any).gestationalAge ? (
                        <span className="text-xs text-pink-600 font-medium">Week {patient.gestationalAge} (Gravida {patient.pregnancyNumber})</span>
                      ) : (
                        <span className="text-xs text-slate-400">General Healthy</span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <div className="text-slate-800 font-medium">
                        {patient.assignedDoctor?.name || 'Dr. Sunita Rao'}
                      </div>
                      <div className="text-[11px] text-emerald-600 font-medium">
                        {patient.assignedHealthcareWorker?.name || 'ASHA Lakshmi'}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      {getRiskBadge(patient.riskLevel, patient.riskScore)}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <NavLink
                        to={`/patients/${patient._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 hover:bg-teal-100 font-semibold text-xs transition-colors"
                      >
                        Clinical EHR <ChevronRight className="w-3.5 h-3.5" />
                      </NavLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-bold font-outfit text-slate-900">Enroll Rural Patient</h3>
                <p className="text-xs text-slate-400">Creates Digital Health Record with Ayushman Bharat (ABHA) ID</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMessage && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> {modalMessage}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Patient's full name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="GENERAL">General OPD</option>
                    <option value="CHRONIC">Chronic Disease / NCD</option>
                    <option value="MATERNAL">Maternal Health (ANC/PNC)</option>
                    <option value="GERIATRIC">Elderly / Geriatric</option>
                    <option value="PEDIATRIC">Child / Pediatric</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Age in Years *</label>
                  <input
                    type="number"
                    required
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Village / Gram Panchayat *</label>
                  <input
                    type="text"
                    required
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    placeholder="Village Name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chronic Medical Conditions (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Hypertension, Type-2 Diabetes, Asthma"
                  value={formData.chronicConditions}
                  onChange={(e) => setFormData({ ...formData, chronicConditions: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                />
              </div>

              {formData.category === 'MATERNAL' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Menstrual Period (LMP)</label>
                  <input
                    type="date"
                    value={formData.lastMenstrualPeriod}
                    onChange={(e) => setFormData({ ...formData, lastMenstrualPeriod: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                  />
                </div>
              )}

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
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-teal-600 text-white shadow-md shadow-blue-600/20 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Enrolling...' : 'Enroll Patient & Issue ABHA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientList;
