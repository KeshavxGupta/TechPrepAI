import React, { useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const EMPTY_PLACEMENT = {
  id: '',
  company: '',
  role: '',
  package: '',
  eligibility: '',
  location: '',
  status: 'applied',
  deadline: '',
  interviewDate: '',
  link: '',
  notes: '',
};

const STATUS_BADGE = {
  wishlist: 'bg-neutral-500/10 text-neutral-500 border-neutral-500/20',
  applied: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  assessment: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  interview: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  selected: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
};

export default function AdminPlacementsTab({ placements, setPlacements, placementStats, onSaved }) {
  const { showToast } = useToast();
  const [placementSearch, setPlacementSearch] = useState('');
  const [placementFilter, setPlacementFilter] = useState('all');
  const [placementModalOpen, setPlacementModalOpen] = useState(false);
  const [placementForm, setPlacementForm] = useState(EMPTY_PLACEMENT);

  const filteredPlacements = useMemo(() => {
    const q = placementSearch.trim().toLowerCase();
    return placements.filter((p) => {
      const matchQ = !q || [p.company, p.role, p.location, p.eligibility].some((v) => v?.toLowerCase().includes(q));
      const matchStatus = placementFilter === 'all' || p.status === placementFilter;
      return matchQ && matchStatus;
    });
  }, [placements, placementSearch, placementFilter]);

  const openPlacementModal = (p = null) => {
    setPlacementForm(p ? { ...p, id: p._id || p.customId || p.id } : { ...EMPTY_PLACEMENT });
    setPlacementModalOpen(true);
  };

  const handleSavePlacement = async (e) => {
    e.preventDefault();
    if (!placementForm.company.trim() || !placementForm.role.trim()) {
      showToast('Company and role are required', 'warning');
      return;
    }
    const res = placementForm.id
      ? await TechPrepAPI.updatePlacement(placementForm.id, placementForm)
      : await TechPrepAPI.createPlacement(placementForm);

    if (res.success) {
      showToast(placementForm.id ? 'Placement drive updated' : 'Placement drive created', 'success');
      setPlacementModalOpen(false);
      onSaved();
    } else {
      showToast(res.message || 'Failed to save placement', 'error');
    }
  };

  const handleDeletePlacement = async (id) => {
    const res = await TechPrepAPI.deletePlacement(id);
    if (res.success) {
      setPlacements((prev) => prev.filter((p) => (p._id || p.customId || p.id) !== id));
      showToast('Placement deleted', 'success');
    } else {
      showToast(res.message || 'Failed to delete placement', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Placement Drives</h1>
          <p className="text-xs text-neutral-500 mt-1">Manage company drives, CTC packages, eligibility, and deadlines.</p>
        </div>
        <button
          type="button"
          onClick={() => openPlacementModal()}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md self-start"
        >
          + Add Placement Drive
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Drives', val: placementStats.total },
          { label: 'Active / Open', val: placementStats.open },
          { label: 'Highest CTC', val: `₹${placementStats.highest} LPA` },
          { label: 'Average CTC', val: `₹${placementStats.avg} LPA` },
        ].map((s) => (
          <div key={s.label} className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated">
            <div className="text-[10px] font-bold uppercase text-neutral-500">{s.label}</div>
            <div className="text-xl font-black font-mono mt-1">{s.val}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated">
        <input
          type="text"
          value={placementSearch}
          onChange={(e) => setPlacementSearch(e.target.value)}
          placeholder="Search company, role, or location..."
          className="flex-1 p-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary"
        />
        <select
          value={placementFilter}
          onChange={(e) => setPlacementFilter(e.target.value)}
          className="p-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary"
        >
          <option value="all">All Stages</option>
          <option value="wishlist">Wishlist</option>
          <option value="applied">Applied / Open</option>
          <option value="assessment">Assessment</option>
          <option value="interview">Interview</option>
          <option value="selected">Selected</option>
          <option value="rejected">Closed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlacements.map((p) => {
          const pid = p._id || p.customId || p.id;
          return (
            <div key={pid} className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated flex flex-col justify-between space-y-3 text-xs">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold">{p.company}</h3>
                    <p className="text-neutral-500">{p.role}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border uppercase ${STATUS_BADGE[p.status] || STATUS_BADGE.applied}`}>
                    {p.status}
                  </span>
                </div>
                <div className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{p.package || 'N/A'}</div>
                <div className="text-[11px] text-neutral-500">
                  {p.location || 'Remote'} • Deadline: {p.deadline || 'TBD'}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => openPlacementModal(p)}
                  className="px-3 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePlacement(pid)}
                  className="px-3 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {placementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleSavePlacement}
            className="w-full max-w-lg bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">{placementForm.id ? 'Edit Placement Drive' : 'Add Placement Drive'}</h3>
              <button type="button" onClick={() => setPlacementModalOpen(false)} className="text-neutral-500 p-1">
                <i className="fas fa-times" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Company *</label>
                <input
                  type="text"
                  required
                  value={placementForm.company}
                  onChange={(e) => setPlacementForm({ ...placementForm, company: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Role *</label>
                <input
                  type="text"
                  required
                  value={placementForm.role}
                  onChange={(e) => setPlacementForm({ ...placementForm, role: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Package (CTC)</label>
                <input
                  type="text"
                  placeholder="e.g. 18 LPA"
                  value={placementForm.package}
                  onChange={(e) => setPlacementForm({ ...placementForm, package: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Stage</label>
                <select
                  value={placementForm.status}
                  onChange={(e) => setPlacementForm({ ...placementForm, status: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                >
                  <option value="wishlist">Wishlist</option>
                  <option value="applied">Applied / Open</option>
                  <option value="assessment">Assessment</option>
                  <option value="interview">Interview</option>
                  <option value="selected">Selected</option>
                  <option value="rejected">Closed</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Location</label>
                <input
                  type="text"
                  value={placementForm.location}
                  onChange={(e) => setPlacementForm({ ...placementForm, location: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Deadline</label>
                <input
                  type="date"
                  value={placementForm.deadline}
                  onChange={(e) => setPlacementForm({ ...placementForm, deadline: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Portal Link</label>
              <input
                type="url"
                value={placementForm.link}
                onChange={(e) => setPlacementForm({ ...placementForm, link: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Notes / Eligibility</label>
              <textarea
                rows="2"
                value={placementForm.notes}
                onChange={(e) => setPlacementForm({ ...placementForm, notes: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button type="button" onClick={() => setPlacementModalOpen(false)} className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold">
                {placementForm.id ? 'Update Drive' : 'Publish Drive'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
