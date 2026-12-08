import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import UserSidebar from '../../components/layout/UserSidebar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const STAGES = [
  {
    id: 'wishlist',
    title: 'Available Jobs & Wishlist',
    icon: 'fa-briefcase',
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
    color: '#3b82f6'
  },
  {
    id: 'applied',
    title: 'Applied',
    icon: 'fa-paper-plane',
    badge: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    iconBg: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 ring-cyan-500/20',
    color: '#06b6d4'
  },
  {
    id: 'assessment',
    title: 'Assessment (OA)',
    icon: 'fa-laptop-code',
    badge: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    iconBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 ring-purple-500/20',
    color: '#8b5cf6'
  },
  {
    id: 'interview',
    title: 'Interview Rounds',
    icon: 'fa-comments',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
    color: '#f59e0b'
  }
];

const getCompanyInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const EMPTY_FORM = {
  company: '',
  role: '',
  package: '',
  deadline: '',
  interviewDate: '',
  location: '',
  eligibility: '',
  status: 'wishlist',
  link: '',
  notes: ''
};

export default function PlacementsPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  const [weeklyTarget, setWeeklyTarget] = useState(10);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(10);

  const [selectedJob, setSelectedJob] = useState(null);

  const chartRef = useRef(null);
  const chartInstRef = useRef(null);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!user?.email) return;
    let cancelled = false;
    setLoading(true);
    TechPrepAPI.getPlacements(user.email)
      .then((res) => {
        if (!cancelled && res?.success && Array.isArray(res.placements)) {
          setPlacements(res.placements.map((p) => ({ ...p, id: p._id || p.customId || p.id })));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return placements.filter((p) => {
      if (Boolean(p.isArchived) !== showArchived) return false;
      if (stageFilter !== 'all' && p.status !== stageFilter) return false;
      if (!q) return true;
      return (
        p.company?.toLowerCase().includes(q) ||
        p.role?.toLowerCase().includes(q) ||
        p.location?.toLowerCase().includes(q)
      );
    });
  }, [placements, searchQuery, stageFilter, showArchived]);

  const activeList = useMemo(() => placements.filter((p) => !p.isArchived), [placements]);

  const weeklyAppliedCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    return activeList.filter((p) => p.status !== 'wishlist' && new Date(p.statusUpdatedAt || p.createdAt || 0).getTime() >= weekAgo).length;
  }, [activeList]);

  const upcoming = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return activeList
      .filter((p) => (p.interviewDate && p.interviewDate >= today) || (p.deadline && p.deadline >= today))
      .sort((a, b) => (a.interviewDate || a.deadline).localeCompare(b.interviewDate || b.deadline))
      .slice(0, 6);
  }, [activeList]);

  useEffect(() => {
    if (!chartRef.current) return;
    if (chartInstRef.current) chartInstRef.current.destroy();
    const counts = STAGES.map((s) => activeList.filter((p) => p.status === s.id).length);
    chartInstRef.current = new Chart(chartRef.current, {
      type: 'doughnut',
      data: {
        labels: STAGES.map((s) => s.title),
        datasets: [{ data: counts, backgroundColor: STAGES.map((s) => s.color), borderWidth: 0 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: isDark ? '#9ca3af' : '#4b5563', boxWidth: 10, font: { size: 10 } }
          }
        }
      }
    });
    return () => {
      if (chartInstRef.current) {
        chartInstRef.current.destroy();
        chartInstRef.current = null;
      }
    };
  }, [activeList, isDark]);

  if (!user) return null;

  const handleStageChange = async (job, nextStatus) => {
    const prevStatus = job.status;
    setPlacements((prev) =>
      prev.map((p) => (p.id === job.id ? { ...p, status: nextStatus, statusUpdatedAt: new Date().toISOString() } : p))
    );
    const res = await TechPrepAPI.updatePlacementStatus(job._id || job.id, nextStatus, user.email);
    if (res?.success) {
      showToast(`Moved ${job.company} to ${nextStatus}`, 'success');
    } else {
      setPlacements((prev) => prev.map((p) => (p.id === job.id ? { ...p, status: prevStatus } : p)));
      showToast(res?.message || 'Failed to update status', 'error');
    }
  };

  const handleToggleArchive = async (job) => {
    const nextArchived = !job.isArchived;
    const res = await TechPrepAPI.updatePlacement(job._id || job.id, { isArchived: nextArchived });
    if (res?.success) {
      setPlacements((prev) => prev.map((p) => (p.id === job.id ? { ...p, isArchived: nextArchived } : p)));
      showToast(nextArchived ? 'Archived application' : 'Restored application', 'info');
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ placements, weeklyTarget }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TechPrepAI_Placements_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const weeklyPct = Math.min(100, Math.round((weeklyAppliedCount / Math.max(1, weeklyTarget)) * 100));

  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex antialiased bg-grid-pattern">
      <UserSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-h-screen max-w-full overflow-x-hidden">
        <header className="sticky top-0 z-20 bg-surface-primary/85 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800/80 w-full">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
                <i className="fas fa-bars" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20 flex items-center justify-center shrink-0">
                  <i className="fas fa-briefcase text-xs" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 leading-none">Student Portal</div>
                  <h1 className="text-sm font-bold text-neutral-900 dark:text-white truncate mt-0.5">Placement Tracker</h1>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setShowArchived((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  showArchived
                    ? 'border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10'
                    : 'border-neutral-200/80 dark:border-neutral-700/80 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {showArchived ? 'Active Board' : 'Archived'}
              </button>
              <button
                onClick={handleExport}
                className="p-2 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs transition-colors"
                title="Export JSON"
              >
                <i className="fas fa-download text-blue-500" />
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700/80 text-xs hover:bg-neutral-200/70 dark:hover:bg-neutral-700/70 transition-colors"
              >
                <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
              </button>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1 w-full text-left max-w-7xl mx-auto space-y-6">
          {/* Stats & Weekly Goal */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {STAGES.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl bg-surface-elevated border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm flex flex-col justify-between gap-3 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-9 h-9 rounded-xl ring-1 flex items-center justify-center shrink-0 ${s.iconBg}`}>
                      <i className={`fas ${s.icon} text-xs`} />
                    </div>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold font-mono tracking-tight">
                      {activeList.filter((p) => p.status === s.id).length}
                    </div>
                    <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 truncate mt-0.5">{s.title}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 p-5 rounded-2xl bg-gradient-to-br from-blue-500/5 via-surface-elevated to-cyan-500/5 border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm flex flex-col justify-between gap-3">
              <div className="flex justify-between items-center gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20 flex items-center justify-center shrink-0">
                    <i className="fas fa-bullseye text-xs" />
                  </div>
                  <span className="text-xs font-bold text-neutral-600 dark:text-neutral-300 uppercase tracking-wide">Weekly Goal</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20">
                    {weeklyAppliedCount} / {weeklyTarget}
                  </span>
                  <button
                    onClick={() => setEditingTarget((v) => !v)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-blue-500 hover:bg-blue-500/10 text-xs transition-colors"
                    title="Edit weekly target"
                  >
                    <i className="fas fa-pen-to-square" />
                  </button>
                </div>
              </div>
              {editingTarget && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={targetInput}
                    onChange={(e) => setTargetInput(Number(e.target.value) || 1)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-primary font-mono"
                  />
                  <button
                    onClick={() => {
                      setWeeklyTarget(Math.max(1, targetInput));
                      setEditingTarget(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors"
                  >
                    Save
                  </button>
                </div>
              )}
              <div className="space-y-1.5">
                <div className="w-full bg-neutral-200/80 dark:bg-neutral-800 rounded-full h-2.5 overflow-hidden">
                  <div className="h-2.5 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all duration-300" style={{ width: `${weeklyPct}%` }} />
                </div>
                <div className="flex justify-between items-center text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span>{weeklyPct}% Completed this week</span>
                  <span className="font-mono font-semibold text-neutral-600 dark:text-neutral-300">{weeklyTarget} target</span>
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between p-3 rounded-2xl bg-surface-elevated/70 border border-neutral-200/80 dark:border-neutral-800/80">
            <div className="relative w-full sm:w-80">
              <i className="fas fa-magnifying-glass text-neutral-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, role, or location..."
                className="pl-8 pr-3 py-2 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-primary text-xs w-full focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
            <div className="flex items-center gap-2">
              {showArchived && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20">
                  Viewing Archived
                </span>
              )}
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-primary text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="all">All Stages</option>
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Kanban Board */}
          {loading ? (
            <div className="py-14 text-center rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-surface-elevated/50">
              <i className="fas fa-spinner fa-spin text-blue-500 text-base mb-2" />
              <p className="text-xs text-neutral-500">Loading placement pipeline...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {STAGES.filter((s) => stageFilter === 'all' || stageFilter === s.id).map((col) => {
                const cards = filtered.filter((p) => p.status === col.id);
                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const jobId = e.dataTransfer.getData('text/plain');
                      const job = placements.find((p) => p.id === jobId);
                      if (job && job.status !== col.id) handleStageChange(job, col.id);
                    }}
                    className="flex flex-col gap-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-100/60 dark:bg-neutral-900/40 p-3.5 shadow-sm"
                  >
                    <div className={`flex justify-between items-center px-3 py-2.5 rounded-xl border ${col.badge} font-bold text-xs shadow-xs`}>
                      <span className="flex items-center gap-2 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: col.color }} />
                        <i className={`fas ${col.icon} text-[11px] opacity-80`} />
                        <span className="truncate">{col.title}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-surface-primary/90 text-neutral-700 dark:text-neutral-200 ring-1 ring-neutral-200/80 dark:ring-neutral-700/80 shrink-0">
                        {cards.length}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 max-h-[520px] overflow-y-auto pr-0.5">
                      {cards.length === 0 ? (
                        <div className="flex flex-col items-center justify-center text-center text-neutral-400 dark:text-neutral-500 text-xs py-10 px-4 border border-dashed border-neutral-300/80 dark:border-neutral-700/70 rounded-xl bg-surface-primary/40 gap-2">
                          <div className={`w-9 h-9 rounded-xl ring-1 flex items-center justify-center opacity-70 ${col.iconBg}`}>
                            <i className={`fas ${col.icon} text-xs`} />
                          </div>
                          <div className="font-medium text-neutral-500 dark:text-neutral-400">No drives here</div>
                          <div className="text-[11px] text-neutral-400">Drag a card or add a new drive</div>
                        </div>
                      ) : (
                        cards.map((job) => (
                          <div
                            key={job.id}
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', job.id)}
                            className="group p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-surface-elevated hover:border-blue-500/40 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 space-y-3 cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-start gap-2.5">
                              <div className={`w-9 h-9 rounded-xl ring-1 flex items-center justify-center font-bold text-xs shrink-0 ${col.iconBg}`}>
                                {getCompanyInitials(job.company)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-bold text-xs text-neutral-900 dark:text-neutral-100 truncate">{job.company}</h4>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">{job.role}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {job.package && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
                                  <i className="fas fa-indian-rupee-sign text-[9px]" />
                                  {job.package} LPA
                                </span>
                              )}
                              {job.deadline && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20">
                                  <i className="fas fa-clock text-[9px]" />
                                  {job.deadline}
                                </span>
                              )}
                              {job.location && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 ring-1 ring-neutral-200/80 dark:ring-neutral-700/80 max-w-full truncate">
                                  <i className="fas fa-location-dot text-[9px] text-neutral-400" />
                                  <span className="truncate">{job.location}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200/80 dark:border-neutral-800/80">
                              <select
                                value={job.status}
                                onChange={(e) => handleStageChange(job, e.target.value)}
                                className="text-[10px] px-2 py-1 rounded-lg border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-secondary font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500/40 max-w-[125px] truncate"
                              >
                                {STAGES.map((s) => (
                                  <option key={s.id} value={s.id}>{s.title}</option>
                                ))}
                              </select>
                              <div className="flex items-center gap-1 text-xs">
                                <button
                                  onClick={() => setSelectedJob(job)}
                                  className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition-colors"
                                  title="Details"
                                >
                                  <i className="fas fa-eye text-[11px]" />
                                </button>
                                <button
                                  onClick={() => handleToggleArchive(job)}
                                  className="p-1.5 rounded-lg text-neutral-400 hover:text-purple-500 hover:bg-purple-500/10 transition-colors"
                                  title="Archive"
                                >
                                  <i className="fas fa-box-archive text-[11px]" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Upcoming & Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 p-5 rounded-2xl bg-surface-elevated border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20 flex items-center justify-center shrink-0">
                    <i className="fas fa-calendar-day text-xs" />
                  </div>
                  <h3 className="text-xs font-bold text-neutral-600 dark:text-neutral-300 uppercase tracking-wider">Upcoming Deadlines & Interviews</h3>
                </div>
                <span className="text-[11px] font-mono text-neutral-400">{upcoming.length} scheduled</span>
              </div>
              {upcoming.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-8 px-4 rounded-xl border border-dashed border-neutral-200/80 dark:border-neutral-800/80 bg-surface-secondary/40 gap-2">
                  <i className="fas fa-calendar-xmark text-neutral-400 text-base" />
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">No upcoming deadlines or interview rounds.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {upcoming.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => setSelectedJob(u)}
                      className="p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-surface-secondary/70 hover:bg-surface-secondary hover:border-blue-500/30 hover:-translate-y-0.5 hover:shadow-sm transition-all cursor-pointer text-xs space-y-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20 flex items-center justify-center font-bold text-[10px] shrink-0">
                          {getCompanyInitials(u.company)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold truncate text-neutral-900 dark:text-neutral-100">{u.company}</div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">{u.role}</div>
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20">
                        <i className="fas fa-clock text-[9px]" />
                        {u.interviewDate ? `Interview: ${u.interviewDate}` : `Deadline: ${u.deadline}`}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="lg:col-span-4 p-5 rounded-2xl bg-surface-elevated border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm h-56">
              <canvas ref={chartRef} />
            </div>
          </div>
        </main>
      </div>

      {/* View Job Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 text-left space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold">{selectedJob.role}</h3>
                <p className="text-xs text-neutral-500">{selectedJob.company} • {selectedJob.location || 'Remote'}</p>
              </div>
              <button onClick={() => setSelectedJob(null)} className="text-neutral-400 hover:text-neutral-200">
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="text-xs space-y-2">
              {selectedJob.package && <div><strong>Package:</strong> {selectedJob.package} LPA</div>}
              {selectedJob.eligibility && <div><strong>Eligibility:</strong> {selectedJob.eligibility}</div>}
              {selectedJob.deadline && <div><strong>Deadline:</strong> {selectedJob.deadline}</div>}
              {selectedJob.interviewDate && <div><strong>Interview Date:</strong> {selectedJob.interviewDate}</div>}
              {selectedJob.notes && <div className="p-3 rounded-lg bg-surface-secondary text-neutral-400">{selectedJob.notes}</div>}
            </div>
            <div className="flex justify-end items-center pt-3 border-t border-neutral-200 dark:border-neutral-800 gap-2">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="px-3.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
              >
                Close
              </button>
              {selectedJob.link && (
                <a href={selectedJob.link} target="_blank" rel="noreferrer" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">
                  Open Career Portal
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
