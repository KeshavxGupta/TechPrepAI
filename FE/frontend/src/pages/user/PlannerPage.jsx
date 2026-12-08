import React, { useEffect, useMemo, useState } from 'react';
import UserSidebar from '../../components/layout/UserSidebar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const NOTE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'dsa', label: 'DSA' },
  { id: 'core', label: 'Core CS' },
  { id: 'interview', label: 'Interview' },
  { id: 'system_design', label: 'System Design' },
  { id: 'webdev', label: 'Web Dev' },
  { id: 'database', label: 'Database' },
  { id: 'os', label: 'OS' },
  { id: 'aiml', label: 'AI / ML' },
  { id: 'other', label: 'Other' }
];

const NOTE_COLORS = ['#4f46e5', '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0d9488'];

const EMPTY_NOTE = { title: '', content: '', category: 'dsa', color: '#4f46e5', activeRecall: true, srInterval: 'standard' };
const EMPTY_TASK = { title: '', type: 'daily', priority: 'medium', deadline: '', resourceLink: '' };

const PRIORITY_STYLES = {
  high: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20',
  medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  low: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20'
};

export default function PlannerPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [noteFilter, setNoteFilter] = useState('all');
  const [noteSearch, setNoteSearch] = useState('');
  const [taskTab, setTaskTab] = useState('daily');

  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteForm, setNoteForm] = useState(EMPTY_NOTE);
  const [drawerNote, setDrawerNote] = useState(null);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!user?.email) return;
    let cancelled = false;
    Promise.allSettled([
      TechPrepAPI.getUserNotes(user.email),
      TechPrepAPI.getUserPlannerTasks(user.email)
    ]).then(([notesRes, tasksRes]) => {
      if (cancelled) return;
      if (notesRes.status === 'fulfilled' && notesRes.value?.success && Array.isArray(notesRes.value.notes)) {
        setNotes(notesRes.value.notes);
      }
      if (tasksRes.status === 'fulfilled' && tasksRes.value?.success && Array.isArray(tasksRes.value.tasks)) {
        setTasks(tasksRes.value.tasks);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)))
      .filter((n) => {
        if (noteFilter !== 'all' && (n.category || '').toLowerCase() !== noteFilter) return false;
        if (!q) return true;
        return n.title?.toLowerCase().includes(q) || n.content?.toLowerCase().includes(q);
      });
  }, [notes, noteFilter, noteSearch]);

  const filteredTasks = useMemo(
    () => tasks.filter((t) => (t.type || t.category || 'daily').toLowerCase() === taskTab),
    [tasks, taskTab]
  );

  const completionPct = useMemo(() => {
    if (!filteredTasks.length) return 0;
    const done = filteredTasks.filter((t) => t.completed).length;
    return Math.round((done / filteredTasks.length) * 100);
  }, [filteredTasks]);

  const heatmapCells = useMemo(() => {
    const counts = {};
    tasks.forEach((t) => {
      if (t.completed) {
        const day = new Date(t.completedAt || t.createdAt || Date.now()).toISOString().split('T')[0];
        counts[day] = (counts[day] || 0) + 1;
      }
    });
    const cells = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      cells.push({ date: d, count: counts[d] || 0 });
    }
    return cells;
  }, [tasks]);

  if (!user) return null;

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteForm.title.trim()) {
      showToast('Note title is required', 'warning');
      return;
    }
    if (editingNoteId) {
      const res = await TechPrepAPI.updateNote(editingNoteId, noteForm);
      if (res?.success && res.note) {
        setNotes((prev) => prev.map((n) => (n._id === editingNoteId ? res.note : n)));
        showToast('Note updated', 'success');
      }
    } else {
      const res = await TechPrepAPI.createNote({ ...noteForm, studentEmail: user.email });
      if (res?.success && res.note) {
        setNotes((prev) => [res.note, ...prev]);
        showToast('Note created', 'success');
      }
    }
    setShowNoteModal(false);
    setEditingNoteId(null);
    setNoteForm(EMPTY_NOTE);
  };

  const handleTogglePin = async (note) => {
    const res = await TechPrepAPI.togglePinNote(note._id);
    if (res?.success) {
      setNotes((prev) => prev.map((n) => (n._id === note._id ? { ...n, isPinned: !n.isPinned } : n)));
    }
  };

  const handleDeleteNote = async (noteId) => {
    const res = await TechPrepAPI.deleteNote(noteId);
    if (res?.success) {
      setNotes((prev) => prev.filter((n) => n._id !== noteId));
      if (drawerNote?._id === noteId) setDrawerNote(null);
      showToast('Note deleted', 'info');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      showToast('Task title is required', 'warning');
      return;
    }
    const res = await TechPrepAPI.createPlannerTask({ ...taskForm, studentEmail: user.email });
    if (res?.success && res.task) {
      setTasks((prev) => [res.task, ...prev]);
      showToast('Task added', 'success');
      setShowTaskModal(false);
      setTaskForm(EMPTY_TASK);
    } else {
      showToast(res?.message || 'Failed to add task', 'error');
    }
  };

  const handleToggleTask = async (taskId) => {
    const res = await TechPrepAPI.togglePlannerTask(taskId);
    if (res?.success && res.task) {
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.task : t)));
    }
  };

  const handleDeleteTask = async (taskId) => {
    const res = await TechPrepAPI.deletePlannerTask(taskId);
    if (res?.success) {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      showToast('Task deleted', 'info');
    }
  };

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
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20 flex items-center justify-center shrink-0">
                  <i className="fas fa-calendar-check text-xs" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 leading-none">Student Portal</div>
                  <h1 className="text-sm font-bold text-neutral-900 dark:text-white truncate mt-0.5">Notes & Study Planner</h1>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setEditingNoteId(null);
                  setNoteForm(EMPTY_NOTE);
                  setShowNoteModal(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <i className="fas fa-plus" />
                <span>New Note</span>
              </button>
              <button
                onClick={() => {
                  setTaskForm({ ...EMPTY_TASK, type: taskTab });
                  setShowTaskModal(true);
                }}
                className="px-3.5 py-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <i className="fas fa-plus text-blue-500" />
                <span>Add Task</span>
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
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-500/5 via-surface-elevated to-blue-500/5 border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20 flex items-center justify-center shrink-0">
                <i className="fas fa-note-sticky text-xs" />
              </div>
              <div>
                <div className="text-lg font-extrabold font-mono leading-none">{notes.length}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">Revision Notes</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20 flex items-center justify-center shrink-0">
                <i className="fas fa-thumbtack text-xs" />
              </div>
              <div>
                <div className="text-lg font-extrabold font-mono leading-none">{notes.filter((n) => n.isPinned).length}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">Pinned Notes</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20 flex items-center justify-center shrink-0">
                <i className="fas fa-list-check text-xs" />
              </div>
              <div>
                <div className="text-lg font-extrabold font-mono leading-none">{filteredTasks.length}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 capitalize">{taskTab} Tasks</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20 flex items-center justify-center shrink-0">
                <i className="fas fa-chart-line text-xs" />
              </div>
              <div>
                <div className="text-lg font-extrabold font-mono leading-none">{completionPct}%</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">Plan Progress</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            {/* Left: Smart Revision Notes */}
            <section className="p-5 sm:p-6 rounded-2xl bg-surface-elevated border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap gap-3 justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20 flex items-center justify-center shrink-0">
                    <i className="fas fa-note-sticky text-xs" />
                  </div>
                  <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">Smart Revision Notes</h2>
                </div>
                <div className="relative w-full sm:w-52">
                  <i className="fas fa-magnifying-glass text-neutral-400 text-[11px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Search notes..."
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-surface-secondary border border-neutral-200/80 dark:border-neutral-700/80 text-xs w-full focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {NOTE_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setNoteFilter(c.id)}
                    className={`py-1 px-3 rounded-full border text-[11px] whitespace-nowrap transition-all ${
                      noteFilter === c.id
                        ? 'bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 font-semibold shadow-xs'
                        : 'border-neutral-200/80 dark:border-neutral-700/80 text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-surface-secondary'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[600px] overflow-y-auto pr-1">
                {filteredNotes.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center text-center py-12 px-4 text-xs text-neutral-500 border border-dashed border-neutral-200/80 dark:border-neutral-800/80 rounded-2xl bg-surface-secondary/30 gap-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20 flex items-center justify-center">
                      <i className="fas fa-note-sticky text-sm" />
                    </div>
                    <p className="font-medium text-neutral-600 dark:text-neutral-300">No notes found</p>
                    <p className="text-[11px] text-neutral-400">Click "New Note" to capture a revision summary.</p>
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const accent = note.color || '#4f46e5';
                    return (
                      <div
                        key={note._id}
                        onClick={() => setDrawerNote(note)}
                        style={{ borderTopColor: accent, borderTopWidth: 3 }}
                        className="group p-4 rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-surface-primary hover:border-blue-500/40 hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-surface-secondary text-neutral-600 dark:text-neutral-300 ring-1 ring-neutral-200/80 dark:ring-neutral-700/80"
                              >
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
                                {note.category || 'General'}
                              </span>
                              {note.isPinned && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/25">
                                  <i className="fas fa-thumbtack text-[9px]" />
                                  Pinned
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => handleTogglePin(note)}
                                className={`p-1 rounded-lg text-xs transition-colors ${
                                  note.isPinned
                                    ? 'text-amber-500 bg-amber-500/10'
                                    : 'text-neutral-400 hover:text-amber-500 hover:bg-amber-500/10'
                                }`}
                                title="Pin note"
                              >
                                <i className="fas fa-thumbtack text-[11px]" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingNoteId(note._id);
                                  setNoteForm({
                                    title: note.title || '',
                                    content: note.content || '',
                                    category: note.category || 'dsa',
                                    color: note.color || '#4f46e5',
                                    activeRecall: Boolean(note.activeRecall),
                                    srInterval: note.srInterval || 'standard'
                                  });
                                  setShowNoteModal(true);
                                }}
                                className="p-1 rounded-lg text-xs text-neutral-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors"
                                title="Edit"
                              >
                                <i className="fas fa-pen text-[11px]" />
                              </button>
                              <button
                                onClick={() => handleDeleteNote(note._id)}
                                className="p-1 rounded-lg text-xs text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                                title="Delete"
                              >
                                <i className="fas fa-trash text-[11px]" />
                              </button>
                            </div>
                          </div>
                          <h3 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 line-clamp-1 tracking-tight">{note.title}</h3>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1.5 line-clamp-3 whitespace-pre-line leading-relaxed">
                            {(note.content || '').replace(/<[^>]+>/g, '') || 'Empty note'}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-neutral-200/60 dark:border-neutral-800/60 text-[10px] font-mono text-neutral-400">
                          <span>{new Date(note.updatedAt || note.createdAt || Date.now()).toLocaleDateString()}</span>
                          {note.activeRecall && (
                            <span className="text-indigo-500 dark:text-indigo-400 font-semibold">Active Recall</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Right: Daily Study Planner */}
            <section className="p-5 sm:p-6 rounded-2xl bg-surface-elevated border border-neutral-200/80 dark:border-neutral-800/80 shadow-sm flex flex-col gap-5">
              <div className="flex justify-between items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/20 flex items-center justify-center shrink-0">
                    <i className="fas fa-calendar-check text-xs" />
                  </div>
                  <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">Daily Study Planner</h2>
                </div>
                <button
                  onClick={() => {
                    setTaskForm({ ...EMPTY_TASK, type: taskTab });
                    setShowTaskModal(true);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold transition-colors"
                >
                  <i className="fas fa-plus text-blue-500 mr-1" /> Add Task
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-surface-secondary/70 border border-neutral-200/80 dark:border-neutral-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-2 text-neutral-800 dark:text-neutral-200">
                    <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-500 ring-1 ring-amber-500/20 flex items-center justify-center">
                      <i className="fas fa-fire text-[11px]" />
                    </span>
                    Activity Streak
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-neutral-500 dark:text-neutral-400 font-mono">
                    <span>Less</span>
                    <span className="w-2.5 h-2.5 rounded-xs bg-neutral-200 dark:bg-neutral-800" />
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400/60" />
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                    <span>More</span>
                    <span className="ml-1 text-neutral-400">• 12w</span>
                  </div>
                </div>
                <div className="overflow-x-auto pb-1">
                  <div className="inline-grid grid-rows-7 grid-flow-col gap-1.5">
                    {heatmapCells.map((c) => (
                      <div
                        key={c.date}
                        title={`${c.date}: ${c.count} completed`}
                        className={`w-3 h-3 rounded-xs transition-transform duration-150 hover:scale-125 ${
                          c.count === 0
                            ? 'bg-neutral-200/90 dark:bg-neutral-800'
                            : c.count === 1
                            ? 'bg-emerald-400/70'
                            : 'bg-emerald-500'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex bg-surface-secondary/80 rounded-xl p-1 border border-neutral-200/80 dark:border-neutral-800/80 text-xs gap-1">
                {[
                  { id: 'daily', label: 'Daily Goals' },
                  { id: 'weekly', label: 'Weekly Targets' },
                  { id: 'monthly', label: 'Milestones' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTaskTab(t.id)}
                    className={`flex-1 py-1.5 px-2 rounded-lg transition-all font-medium ${
                      taskTab === t.id
                        ? 'bg-surface-elevated text-neutral-900 dark:text-white shadow-sm ring-1 ring-neutral-200/80 dark:ring-neutral-700/80 font-semibold'
                        : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                {filteredTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-10 px-4 text-xs text-neutral-500 border border-dashed border-neutral-200/80 dark:border-neutral-800/80 rounded-2xl bg-surface-secondary/30 gap-2">
                    <i className="fas fa-clipboard-check text-neutral-400 text-base" />
                    <p className="font-medium text-neutral-600 dark:text-neutral-300">No tasks in this tab yet</p>
                    <p className="text-[11px] text-neutral-400">Add a task to track your study progress.</p>
                  </div>
                ) : (
                  filteredTasks.map((task) => {
                    const priorityKey = (task.priority || 'medium').toLowerCase();
                    const priorityClass = PRIORITY_STYLES[priorityKey] || PRIORITY_STYLES.medium;
                    return (
                      <div
                        key={task._id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-200 text-xs ${
                          task.completed
                            ? 'border-neutral-200/60 dark:border-neutral-800/60 bg-surface-secondary/50 opacity-75'
                            : 'border-neutral-200/80 dark:border-neutral-800/80 bg-surface-primary hover:border-blue-500/35 hover:shadow-xs'
                        }`}
                      >
                        <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={Boolean(task.completed)}
                            onChange={() => handleToggleTask(task._id)}
                            className="w-4 h-4 accent-blue-600 rounded transition-transform duration-150 active:scale-90 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div
                              className={`font-semibold truncate transition-all duration-200 ${
                                task.completed ? 'line-through text-neutral-400 dark:text-neutral-500' : 'text-neutral-900 dark:text-neutral-100'
                              }`}
                            >
                              {task.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                              <span className={`px-2 py-0.5 rounded-full uppercase font-semibold ring-1 ${priorityClass}`}>
                                {task.priority || 'medium'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full uppercase bg-surface-secondary text-neutral-500 dark:text-neutral-400 ring-1 ring-neutral-200/80 dark:ring-neutral-700/80">
                                {task.type || task.category || 'daily'}
                              </span>
                              {(task.deadline || task.dueDate) && (
                                <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                                  <i className="fas fa-calendar text-[9px]" />
                                  {task.deadline || task.dueDate}
                                </span>
                              )}
                            </div>
                          </div>
                        </label>
                        <button
                          onClick={() => handleDeleteTask(task._id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                          title="Delete task"
                        >
                          <i className="fas fa-trash text-xs" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-4 border-t border-neutral-200/80 dark:border-neutral-800/80 space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-neutral-500 dark:text-neutral-400">Plan Completion</span>
                  <span className="text-blue-600 dark:text-blue-400 font-mono font-bold">{completionPct}%</span>
                </div>
                <div className="w-full bg-neutral-200/80 dark:bg-neutral-800 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-600 to-indigo-500 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* Note Create/Edit Modal */}
      {showNoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-sm">
          <form
            onSubmit={handleSaveNote}
            className="w-full max-w-lg bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 text-left space-y-4 text-xs"
          >
            <div className="flex justify-between items-center border-b border-neutral-200 dark:border-neutral-800 pb-2">
              <h3 className="text-sm font-bold">{editingNoteId ? 'Edit Note' : 'Create New Note'}</h3>
              <button type="button" onClick={() => setShowNoteModal(false)}><i className="fas fa-times" /></button>
            </div>
            <input
              required
              placeholder="Note Title *"
              value={noteForm.title}
              onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={noteForm.category}
                onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value })}
                className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              >
                {NOTE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <div className="flex items-center gap-1.5">
                {NOTE_COLORS.map((hex) => (
                  <button
                    type="button"
                    key={hex}
                    onClick={() => setNoteForm({ ...noteForm, color: hex })}
                    style={{ backgroundColor: hex }}
                    className={`w-5 h-5 rounded-full ${noteForm.color === hex ? 'ring-2 ring-blue-500 scale-110' : ''}`}
                  />
                ))}
              </div>
            </div>
            <textarea
              rows={6}
              placeholder="Write your revision notes..."
              value={noteForm.content}
              onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={noteForm.activeRecall}
                onChange={(e) => setNoteForm({ ...noteForm, activeRecall: e.target.checked })}
              />
              <span>Enable Spaced Repetition (Active Recall)</span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNoteModal(false)} className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold">Save Note</button>
            </div>
          </form>
        </div>
      )}

      {/* Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-sm">
          <form
            onSubmit={handleCreateTask}
            className="w-full max-w-md bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 text-left space-y-3 text-xs"
          >
            <div className="flex justify-between items-center border-b border-neutral-200 dark:border-neutral-800 pb-2">
              <h3 className="text-sm font-bold">Add Study Task</h3>
              <button type="button" onClick={() => setShowTaskModal(false)}><i className="fas fa-times" /></button>
            </div>
            <input
              required
              placeholder="Task Title *"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={taskForm.type}
                onChange={(e) => setTaskForm({ ...taskForm, type: e.target.value })}
                className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              >
                <option value="daily">Daily Goal</option>
                <option value="weekly">Weekly Target</option>
                <option value="monthly">Milestone</option>
              </select>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
            <input
              type="date"
              value={taskForm.deadline}
              onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowTaskModal(false)} className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold">Add Task</button>
            </div>
          </form>
        </div>
      )}

      {/* Note View Drawer */}
      {drawerNote && (
        <div className="fixed inset-0 z-50 flex justify-end bg-neutral-950/60 backdrop-blur-sm" onClick={() => setDrawerNote(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-surface-elevated h-full p-6 overflow-y-auto border-l border-neutral-200 dark:border-neutral-800 text-left space-y-4"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-bold">{drawerNote.title}</h3>
              <button onClick={() => setDrawerNote(null)} className="text-neutral-400 hover:text-neutral-200">
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="text-xs leading-relaxed whitespace-pre-wrap text-neutral-700 dark:text-neutral-300">
              {(drawerNote.content || '').replace(/<[^>]+>/g, '') || 'No content.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
