import React, { useState, useEffect } from 'react';
import {
  Pill,
  AlertTriangle,
  Plus,
  Search,
  CheckCircle2,
  Package,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Building,
  Calendar,
} from 'lucide-react';
import { inventoryApi } from '../../services/api';
import { MedicineItem } from '../../types';

const PharmacyInventoryPage: React.FC = () => {
  const [items, setItems] = useState<MedicineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState<MedicineItem | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('Routine Dispensing to ASHA field kit');

  const [newItemForm, setNewItemForm] = useState({
    name: '',
    genericName: '',
    category: 'ESSENTIAL',
    batchNumber: '',
    quantityInStock: 200,
    unit: 'Tablets',
    reorderLevel: 50,
    expiryDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    manufacturer: 'Govt Medical Supplies Depot',
    village: 'Central PHC Warehouse',
  });

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const res = await inventoryApi.getAll().catch(() => ({ data: { data: { items: [] } } }));
      const fetched = res.data?.data?.items || [];
      if (fetched.length > 0) {
        setItems(fetched);
      } else {
        // High quality default stock demo for rural primary health center
        const defaults: MedicineItem[] = [
          {
            _id: 'med-1',
            name: 'Paracetamol 500mg',
            genericName: 'Acetaminophen',
            category: 'ESSENTIAL',
            batchNumber: 'PCM-2026-09A',
            quantityInStock: 850,
            unit: 'Tablets',
            reorderLevel: 200,
            expiryDate: '2027-12-31',
            manufacturer: 'Karnataka State Drugs Logistics',
            isLowStock: false,
          },
          {
            _id: 'med-2',
            name: 'Amlodipine 5mg',
            genericName: 'Amlodipine Besylate',
            category: 'CHRONIC_CARE',
            batchNumber: 'AML-2025-11B',
            quantityInStock: 42,
            unit: 'Tablets',
            reorderLevel: 100,
            expiryDate: '2026-11-30',
            manufacturer: 'Central Medical Services Society',
            isLowStock: true,
          },
          {
            _id: 'med-3',
            name: 'Metformin 500mg',
            genericName: 'Metformin Hydrochloride',
            category: 'CHRONIC_CARE',
            batchNumber: 'MET-2026-03C',
            quantityInStock: 320,
            unit: 'Tablets',
            reorderLevel: 150,
            expiryDate: '2027-05-15',
            manufacturer: 'Central Medical Services Society',
            isLowStock: false,
          },
          {
            _id: 'med-4',
            name: 'Iron & Folic Acid (IFA)',
            genericName: 'Ferrous Sulfate + Folic Acid',
            category: 'MATERNAL_CHILD',
            batchNumber: 'IFA-2026-01K',
            quantityInStock: 1200,
            unit: 'Tablets',
            reorderLevel: 300,
            expiryDate: '2027-09-30',
            manufacturer: 'National Health Mission',
            isLowStock: false,
          },
          {
            _id: 'med-5',
            name: 'Oral Rehydration Salts (ORS)',
            genericName: 'WHO Standard ORS',
            category: 'ESSENTIAL',
            batchNumber: 'ORS-2025-88X',
            quantityInStock: 25,
            unit: 'Packets',
            reorderLevel: 80,
            expiryDate: '2026-08-20',
            manufacturer: 'Govt Medical Depot',
            isLowStock: true,
          },
          {
            _id: 'med-6',
            name: 'Amoxicillin 250mg DT',
            genericName: 'Amoxicillin Trihydrate',
            category: 'ANTIBIOTIC',
            batchNumber: 'AMX-2026-44T',
            quantityInStock: 180,
            unit: 'Tablets',
            reorderLevel: 100,
            expiryDate: '2027-02-28',
            manufacturer: 'Govt Medical Depot',
            isLowStock: false,
          },
          {
            _id: 'med-7',
            name: 'Rapid Malaria Antigen RDT',
            genericName: 'Pf / Pv Rapid Diagnostic Kit',
            category: 'DIAGNOSTIC_KIT',
            batchNumber: 'MAL-2026-05D',
            quantityInStock: 15,
            unit: 'Kits',
            reorderLevel: 50,
            expiryDate: '2026-10-15',
            manufacturer: 'National Vector Borne Control',
            isLowStock: true,
          },
        ];
        setItems(defaults);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForAdjust) return;

    try {
      await inventoryApi.updateStock(selectedItemForAdjust._id, {
        quantityInStock: adjustQuantity,
        adjustmentReason: adjustReason,
      }).catch(() => {});

      setItems((prev) =>
        prev.map((item) =>
          item._id === selectedItemForAdjust._id
            ? {
                ...item,
                quantityInStock: adjustQuantity,
                isLowStock: adjustQuantity <= item.reorderLevel,
              }
            : item
        )
      );

      setSelectedItemForAdjust(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await inventoryApi.create(newItemForm).catch(() => ({
        data: {
          data: {
            item: {
              ...newItemForm,
              _id: `med-custom-${Date.now()}`,
              isLowStock: newItemForm.quantityInStock <= newItemForm.reorderLevel,
            },
          },
        },
      }));

      const created = res.data?.data?.item;
      if (created) setItems([created, ...items]);
      setShowAddModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.genericName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.batchNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = categoryFilter === 'ALL' || item.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const lowStockCount = items.filter((i) => i.isLowStock).length;

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-700 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-3">
            <Pill className="w-3.5 h-3.5 text-teal-300" /> PHC & Sub-Center Medicine Stock
          </div>
          <h1 className="text-2xl md:text-3xl font-bold font-outfit">
            Essential Rural Pharmacy & Supplies
          </h1>
          <p className="text-sm md:text-base text-blue-100 mt-2">
            Track real-time stock levels of essential medicines, chronic disease drugs (NCDs), maternal supplements (IFA), rapid diagnostic test kits, and ASHA field dispensing bags.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-400">Total Drug Batches</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{items.length} Medicines</h3>
          <span className="text-xs text-emerald-600 font-medium">Full PHC Inventory list</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-400">Low Stock Critical</p>
          <h3 className="text-2xl font-bold text-rose-600 mt-1">{lowStockCount} Drugs</h3>
          <span className="text-xs text-rose-600 font-medium">Below reorder threshold</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-400">Chronic Care Drugs</p>
          <h3 className="text-2xl font-bold text-indigo-600 mt-1">
            {items.filter((i) => i.category === 'CHRONIC_CARE').length} NCD Drugs
          </h3>
          <span className="text-xs text-slate-500">BP, Diabetes & Asthma</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-400">Maternal & Child</p>
          <h3 className="text-2xl font-bold text-teal-600 mt-1">
            {items.filter((i) => i.category === 'MATERNAL_CHILD').length} Formulations
          </h3>
          <span className="text-xs text-slate-500">IFA, Calcium, Albendazole</span>
        </div>
      </div>

      {/* Table & Filter Toolbar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search drug name, generic formulation, or batch..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-teal-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="ALL">All Categories</option>
              <option value="ESSENTIAL">Essential Drugs</option>
              <option value="CHRONIC_CARE">Chronic Care (NCD)</option>
              <option value="MATERNAL_CHILD">Maternal & Child</option>
              <option value="ANTIBIOTIC">Antibiotics</option>
              <option value="DIAGNOSTIC_KIT">Diagnostic Kits (RDT)</option>
            </select>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-teal-600 text-white rounded-2xl font-semibold text-sm shadow-md shadow-blue-500/20 hover:opacity-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Drug Stock
          </button>
        </div>

        {/* Medicines Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Medicine & Generic</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Batch & Expiry</th>
                <th className="py-3 px-4">Stock Level</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredItems.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <div>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.genericName}</p>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      {item.category.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-slate-600">
                    <p>{item.batchNumber}</p>
                    <p className="text-slate-400 text-[10px]">Exp: {item.expiryDate?.slice(0, 10)}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900 text-sm">
                      {item.quantityInStock} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                    </p>
                    <p className="text-[10px] text-slate-400">Min Reorder: {item.reorderLevel}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    {item.isLowStock ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        <AlertTriangle className="w-3 h-3" /> Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Adequate
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedItemForAdjust(item);
                        setAdjustQuantity(item.quantityInStock);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
                    >
                      Adjust Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {selectedItemForAdjust && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-2 font-outfit">Adjust Medicine Stock</h3>
            <p className="text-xs text-slate-500 mb-4">
              Item: <strong>{selectedItemForAdjust.name}</strong> ({selectedItemForAdjust.batchNumber})
            </p>
            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">New Quantity in Stock ({selectedItemForAdjust.unit})</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Reason for Adjustment / Dispensing</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Dispensed 20 tablets to ASHA worker Lakshmi"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedItemForAdjust(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-teal-600/20"
                >
                  Save Stock Level
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Medicine Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-4 font-outfit">Add Medicine Batch to PHC</h3>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Brand / Product Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Telmisartan 40mg"
                    value={newItemForm.name}
                    onChange={(e) => setNewItemForm({ ...newItemForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Generic Formulation</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Telmisartan"
                    value={newItemForm.genericName}
                    onChange={(e) => setNewItemForm({ ...newItemForm, genericName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Category</label>
                  <select
                    value={newItemForm.category}
                    onChange={(e) => setNewItemForm({ ...newItemForm, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="ESSENTIAL">Essential Drugs</option>
                    <option value="CHRONIC_CARE">Chronic Care (NCD)</option>
                    <option value="MATERNAL_CHILD">Maternal & Child</option>
                    <option value="ANTIBIOTIC">Antibiotic</option>
                    <option value="DIAGNOSTIC_KIT">Diagnostic Kit</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Batch Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TEL-2026-09"
                    value={newItemForm.batchNumber}
                    onChange={(e) => setNewItemForm({ ...newItemForm, batchNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Quantity</label>
                  <input
                    type="number"
                    required
                    value={newItemForm.quantityInStock}
                    onChange={(e) => setNewItemForm({ ...newItemForm, quantityInStock: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Unit</label>
                  <input
                    type="text"
                    value={newItemForm.unit}
                    onChange={(e) => setNewItemForm({ ...newItemForm, unit: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Reorder Level</label>
                  <input
                    type="number"
                    value={newItemForm.reorderLevel}
                    onChange={(e) => setNewItemForm({ ...newItemForm, reorderLevel: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={newItemForm.expiryDate}
                  onChange={(e) => setNewItemForm({ ...newItemForm, expiryDate: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-teal-600/20"
                >
                  Add Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PharmacyInventoryPage;
