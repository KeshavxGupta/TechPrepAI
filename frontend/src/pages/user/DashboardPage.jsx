import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import UserSidebar from '../../components/layout/UserSidebar';
import DsaIdePage from './DsaIdePage';
import ResumeBuilderPage from './ResumeBuilderPage';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const DASHBOARD_TABS = [
  { id: 'quizzes', label: 'Overview & Quizzes', short: 'Overview' },
  { id: 'dsa', label: 'DSA IDE', short: 'DSA IDE' },
  { id: 'resume', label: 'ATS Resume', short: 'Resume' },
  { id: 'history', label: 'Attempt History', short: 'History' },
  { id: 'profile', label: 'Profile', short: 'Profile' }
];

const PROFILE_INPUT_GROUPS = [
  {
    section: '1. Personal & Basic Information',
    fields: [
      { key: 'name', label: 'Full Name', type: 'text', required: true },
      { key: 'email', label: 'Email Address', type: 'email', required: true },
      { key: 'contact', label: 'Contact Number', type: 'tel', placeholder: 'e.g. 9876543210' },
      { key: 'dob', label: 'Date of Birth', type: 'date' },
      { key: 'address', label: 'Home Address', type: 'text', placeholder: 'e.g. 12, MG Road, Bangalore', span: 2 }
    ]
  },
  {
    section: '2. Education & Academic Scores',
    fields: [
      { key: 'college', label: 'College Name', type: 'text', span: 2 },
      { key: 'degree', label: 'Degree / Course', type: 'text', placeholder: 'B.Tech / BCA' },
      { key: 'branch', label: 'Branch / Major', type: 'text', placeholder: 'Computer Science' },
      { key: 'specialization', label: 'Specialization', type: 'text', placeholder: 'AI / Cloud' },
      { key: 'gradYear', label: 'Graduation Year', type: 'number', placeholder: '2026' },
      { key: 'cgpa', label: 'Current CGPA', type: 'number', step: '0.01' },
      { key: 'marks10', label: '10th Score (%)', type: 'number', step: '0.1' },
      { key: 'marks12', label: '12th Score (%)', type: 'number', step: '0.1' }
    ]
  },
  {
    section: '3. Technical Skills & Social Links',
    fields: [
      { key: 'skills', label: 'Technical Skills (comma-separated)', type: 'text', span: 3, placeholder: 'DSA, Python, React' },
      { key: 'leetcode', label: 'Coding Profile URL', type: 'url', placeholder: 'https://leetcode.com/...' },
      { key: 'github', label: 'GitHub Profile URL', type: 'url', placeholder: 'https://github.com/...' },
      { key: 'linkedin', label: 'LinkedIn Profile URL', type: 'url', placeholder: 'https://linkedin.com/in/...' },
      { key: 'portfolio', label: 'Personal Portfolio URL', type: 'url', placeholder: 'https://mywebsite.com' }
    ]
  }
];

export default function DashboardPage() {
  const { user, setUser, updateProfile, checkProfileCompleteness } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { pathname, search, navigate } = useRouter();
  const { showToast } = useToast();

  const isDsaRoute = pathname === '/dsa-ide' || pathname.startsWith('/dsa-ide/');

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    if (isDsaRoute) return 'dsa';
    if (pathname === '/resume-builder') return 'resume';
    return 'quizzes';
  });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [quizQuery, setQuizQuery] = useState('');
  const [quizFilter, setQuizFilter] = useState('all');

  const [quizzes, setQuizzes] = useState([]);
  const [quizResults, setQuizResults] = useState([]);
  const [dsaSubmissions, setDsaSubmissions] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [resumes, setResumes] = useState([]);

  const [profileForm, setProfileForm] = useState({});
  const chartCanvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const isAdminUser = user?.role === 'admin' || user?.email === 'khushboo2006june@admin.com';

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (isDsaRoute) {
      setActiveTab('dsa');
      return;
    }
    if (pathname === '/resume-builder') {
      setActiveTab('resume');
      return;
    }
    const params = new URLSearchParams(search);
    const tab = params.get('tab');
    if (tab && ['quizzes', 'dsa', 'resume', 'history', 'profile'].includes(tab)) {
      setActiveTab(tab);
    } else if (pathname === '/dashboard') {
      setActiveTab((prev) => (prev === 'dsa' || prev === 'resume' ? 'quizzes' : prev));
    }
  }, [pathname, search, isDsaRoute]);

  const selectTab = (id) => {
    setActiveTab(id);
    if (id === 'dsa' && !isDsaRoute) navigate('/dsa-ide');
    else if (id === 'resume' && pathname !== '/resume-builder') navigate('/resume-builder');
    else if (id !== 'dsa' && id !== 'resume') {
      const targetUrl = id === 'quizzes' ? '/dashboard' : `/dashboard?tab=${id}`;
      if (pathname !== '/dashboard' || search !== (id === 'quizzes' ? '' : `?tab=${id}`)) {
        navigate(targetUrl, { replace: pathname === '/dashboard' });
      }
    }
  };

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        profilePic: user.profilePic || '',
        contact: user.contact || '',
        dob: user.dob || '',
        address: user.address || '',
        college: user.college || '',
        degree: user.degree || '',
        branch: user.branch || '',
        specialization: user.specialization || '',
        gradYear: user.gradYear || '',
        cgpa: user.cgpa || '',
        marks10: user.marks10 || '',
        marks12: user.marks12 || '',
        skills: user.skills || '',
        leetcode: user.leetcode || '',
        github: user.github || '',
        linkedin: user.linkedin || '',
        portfolio: user.portfolio || ''
      });
    }
  }, [user]);

  const loadDashboardData = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const [meRes, qRes, rRes, dsaRes, plRes, taskRes, resRes] = await Promise.allSettled([
        TechPrepAPI.getMe(user.email),
        TechPrepAPI.getQuizzes(),
        TechPrepAPI.getStudentQuizResults(user.email),
        TechPrepAPI.getUserDsaSubmissions(user.email),
        TechPrepAPI.getUserPlacements(user.email),
        TechPrepAPI.getUserPlannerTasks(user.email),
        TechPrepAPI.getUserResumes(user.email)
      ]);
      if (meRes.status === 'fulfilled' && meRes.value?.success && meRes.value.user) {
        setUser({ ...user, ...meRes.value.user });
      }
      if (qRes.status === 'fulfilled' && qRes.value?.success && Array.isArray(qRes.value.quizzes)) {
        setQuizzes(qRes.value.quizzes.map((q) => ({ ...q, id: q.customId || q._id || q.id })));
      }
      if (rRes.status === 'fulfilled' && rRes.value?.success && Array.isArray(rRes.value.results)) {
        setQuizResults(rRes.value.results);
      }
      if (dsaRes.status === 'fulfilled' && dsaRes.value?.success && Array.isArray(dsaRes.value.submissions)) {
        setDsaSubmissions(dsaRes.value.submissions);
      }
      if (plRes.status === 'fulfilled' && plRes.value?.success && Array.isArray(plRes.value.placements)) {
        setPlacements(plRes.value.placements);
      }
      if (taskRes.status === 'fulfilled' && taskRes.value?.success && Array.isArray(taskRes.value.tasks)) {
        setTasks(taskRes.value.tasks);
      }
      if (resRes.status === 'fulfilled' && resRes.value?.success && Array.isArray(resRes.value.resumes)) {
        setResumes(resRes.value.resumes);
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible' && user?.email) {
        loadDashboardData();
      }
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [loadDashboardData, user?.email]);

  const stats = useMemo(() => {
    const totalQuizzes = quizResults.length;
    const scores = quizResults.map((r) => Number(r.percentage ?? r.scorePercent ?? 0));
    const avgScore = totalQuizzes ? Math.round(scores.reduce((a, b) => a + b, 0) / totalQuizzes) : 0;
    const highScore = totalQuizzes ? Math.max(...scores) : 0;
    const solvedDsa = new Set(
      dsaSubmissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
    ).size;
    const completedTasks = tasks.filter((t) => t.completed).length;
    const activePlacements = placements.filter((p) => !p.isArchived).length;
    return {
      totalQuizzes,
      avgScore,
      highScore,
      solvedDsa,
      completedTasks,
      totalTasks: tasks.length,
      activePlacements,
      resumeCount: resumes.length
    };
  }, [quizResults, dsaSubmissions, placements, tasks, resumes]);

  useEffect(() => {
    if (!chartCanvasRef.current || activeTab !== 'quizzes') return;
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }
    const textColor = isDark ? '#9ca3af' : '#4b5563';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

    chartInstanceRef.current = new Chart(chartCanvasRef.current, {
      type: 'bar',
      data: {
        labels: ['Quizzes Taken', 'DSA Solved', 'Active Drives', 'Tasks Done', 'Resumes'],
        datasets: [
          {
            label: 'Your Progress',
            data: [
              stats.totalQuizzes,
              stats.solvedDsa,
              stats.activePlacements,
              stats.completedTasks,
              stats.resumeCount
            ],
            backgroundColor: ['#3b82f6', '#10b981', '#06b6d4', '#f43f5e', '#8b5cf6'],
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } }
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [stats, isDark, activeTab]);

  useEffect(() => {
    if (!showProfileModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowProfileModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showProfileModal]);

  if (!user) return null;
  if (isAdminUser && isDsaRoute) {
    return <DsaIdePage />;
  }

  const completeness = checkProfileCompleteness(user);

  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 4);
  const recentDsa = [...dsaSubmissions].slice(-4).reverse();

  const filteredQuizzes = quizzes.filter((q) => {
    const matchesText =
      !quizQuery.trim() ||
      (q.title || '').toLowerCase().includes(quizQuery.toLowerCase()) ||
      (q.description || '').toLowerCase().includes(quizQuery.toLowerCase());
    if (!matchesText) return false;
    if (quizFilter === 'all') return true;
    const attempted = quizResults.some((r) => r.quizId === q.id || r.quizId === q.customId);
    return quizFilter === 'attempted' ? attempted : !attempted;
  });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.name?.trim() || !profileForm.email?.trim()) {
      showToast('Name and Email are required', 'warning');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateProfile(profileForm);
      if (res.success) {
        showToast('Profile details updated successfully!', 'success');
        setShowProfileModal(false);
      } else {
        showToast(res.message || 'Failed to update profile', 'error');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setProfileForm((prev) => ({ ...prev, profilePic: evt.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const renderProfileEditor = () => (
    <form onSubmit={handleProfileSave} className="space-y-6 text-xs text-left">
      <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-lg bg-surface-secondary/60 border border-neutral-200 dark:border-neutral-800">
        <div className="w-16 h-16 rounded-full border border-neutral-300 dark:border-neutral-700 bg-surface-primary flex items-center justify-center font-mono font-bold text-lg text-neutral-400 overflow-hidden shrink-0">
          {profileForm.profilePic ? (
            <img src={profileForm.profilePic} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            (profileForm.name || 'ST').slice(0, 2).toUpperCase()
          )}
        </div>
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          <div>
            <label className="block text-neutral-500 font-medium mb-1">Profile Photo Upload</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="w-full text-[11px] text-neutral-500 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[11px] file:font-semibold file:bg-blue-600 file:text-white cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-neutral-500 font-medium mb-1">Or Photo URL</label>
            <input
              type="url"
              value={profileForm.profilePic || ''}
              onChange={(e) => setProfileForm((p) => ({ ...p, profilePic: e.target.value }))}
              placeholder="https://..."
              className="w-full p-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary text-neutral-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {PROFILE_INPUT_GROUPS.map((group, idx) => (
        <div
          key={group.section}
          className={`space-y-3.5 ${idx > 0 ? 'pt-5 border-t border-neutral-200/80 dark:border-neutral-800' : ''}`}
        >
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 rounded-full bg-blue-500/80" />
            <h3 className="text-xs font-bold text-neutral-600 dark:text-neutral-300 uppercase tracking-wider font-mono">
              {group.section}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {group.fields.map((f) => (
              <div key={f.key} className={f.span === 2 ? 'sm:col-span-2' : f.span === 3 ? 'sm:col-span-3' : ''}>
                <label className="block text-neutral-700 dark:text-neutral-300 font-semibold mb-1">{f.label}</label>
                <input
                  type={f.type}
                  step={f.step}
                  required={f.required}
                  placeholder={f.placeholder || ''}
                  value={profileForm[f.key] || ''}
                  onChange={(e) => setProfileForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end gap-2">
        {showProfileModal && (
          <button
            type="button"
            onClick={() => setShowProfileModal(false)}
            className="px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={savingProfile}
          className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold shadow-md transition-colors text-xs"
        >
          {savingProfile ? 'Saving...' : 'Save Profile Details'}
        </button>
      </div>
    </form>
  );

  return (
    <div className={`bg-surface-primary text-neutral-900 dark:text-neutral-100 flex antialiased bg-grid-pattern ${activeTab === 'dsa' ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'}`}>
      <UserSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className={`flex-1 flex flex-col max-w-full ${activeTab === 'dsa' ? 'min-h-screen lg:h-screen lg:min-h-0 lg:overflow-hidden' : 'min-h-screen overflow-x-hidden'}`}>
        <header className="sticky top-0 z-20 bg-surface-primary/90 subtle-glass border-b border-neutral-200 dark:border-neutral-800 w-full">
          <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                aria-label="Toggle Sidebar"
              >
                <i className="fas fa-bars" />
              </button>
              <span className="text-xs font-semibold text-neutral-500">Student Portal Dashboard</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex bg-surface-secondary p-1 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
                {DASHBOARD_TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => selectTab(t.id)}
                    className={`px-3 py-1 rounded-md transition-colors ${
                      activeTab === t.id
                        ? 'bg-surface-elevated text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadDashboardData}
                className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs hover:bg-neutral-200/70 dark:hover:bg-neutral-700/70 transition-colors"
                title="Refresh Dashboard"
                aria-label="Refresh Dashboard"
              >
                <i className={`fas fa-sync-alt ${loading ? 'fa-spin text-blue-500' : 'text-neutral-600 dark:text-neutral-300'}`} />
              </button>

              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs"
                title="Toggle theme"
              >
                <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
              </button>

              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center gap-2 pl-2 border-l border-neutral-200 dark:border-neutral-800 hover:opacity-80"
                title="Edit Profile"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center font-mono overflow-hidden">
                  {user.profilePic ? (
                    <img src={user.profilePic} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    (user.name || 'ST').slice(0, 2).toUpperCase()
                  )}
                </div>
                <span className="hidden sm:block text-xs font-semibold">{user.name || 'Student'}</span>
              </button>
            </div>
          </div>

          <div className="flex md:hidden px-4 pb-2.5 gap-1.5 overflow-x-auto">
            {DASHBOARD_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => selectTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-surface-secondary text-neutral-500 border border-neutral-200 dark:border-neutral-800'
                }`}
              >
                {t.short}
              </button>
            ))}
          </div>
        </header>

        {activeTab === 'dsa' ? (
          <DsaIdePage embedded />
        ) : activeTab === 'resume' ? (
          <ResumeBuilderPage embedded />
        ) : (
        <main className="p-6 sm:p-8 flex-1 w-full text-left max-w-7xl mx-auto space-y-6">
          {activeTab === 'quizzes' && (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated p-6 sm:p-7 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-emerald-500/10" />
                <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Student Workspace
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                      Welcome back, <span className="text-blue-600 dark:text-blue-400">{user.name || 'Student'}</span>!
                    </h1>
                    <p className="text-xs text-neutral-500 max-w-xl">
                      Track your technical assessments, DSA progress, placements, and study milestones in one place.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                    <Link
                      to="/dsa-ide"
                      className="px-3.5 py-2 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/15 transition-colors flex items-center gap-1.5"
                    >
                      <i className="fas fa-code text-[11px]" />
                      <span>DSA IDE</span>
                    </Link>
                    <Link
                      to="/resume-builder"
                      className="px-3.5 py-2 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 hover:bg-purple-500/15 transition-colors flex items-center gap-1.5"
                    >
                      <i className="fas fa-file-lines text-[11px]" />
                      <span>Resume Builder</span>
                    </Link>
                    <Link
                      to="/interviews"
                      className="px-3.5 py-2 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/15 transition-colors flex items-center gap-1.5"
                    >
                      <i className="fas fa-microphone-lines text-[11px]" />
                      <span>Mock Interviews</span>
                    </Link>
                    <Link
                      to="/planner"
                      className="px-3.5 py-2 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 hover:bg-rose-500/15 transition-colors flex items-center gap-1.5"
                    >
                      <i className="fas fa-calendar-check text-[11px]" />
                      <span>Planner</span>
                    </Link>
                    <button
                      onClick={() => setShowProfileModal(true)}
                      className="px-3.5 py-2 rounded-full border border-neutral-300 dark:border-neutral-700 bg-surface-primary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <i className="fas fa-user-pen text-blue-500 text-[11px]" />
                      <span>Profile ({completeness.percentage}%)</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                <Link
                  to="/quiz-user"
                  className="group p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-blue-500/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-500 uppercase">Quizzes Done</span>
                    <span className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                      <i className="fas fa-clipboard-question" />
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono mt-1.5">{stats.totalQuizzes}</div>
                  <div className="text-[11px] text-blue-500 font-mono mt-0.5">Avg: {stats.avgScore}% • Best: {stats.highScore}%</div>
                </Link>
                <Link
                  to="/dsa-ide"
                  className="group p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-500/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-500 uppercase">DSA Solved</span>
                    <span className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                      <i className="fas fa-code" />
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-500 mt-1.5">{stats.solvedDsa}</div>
                  <div className="text-[11px] text-neutral-400 font-mono mt-0.5">{dsaSubmissions.length} total runs/submits</div>
                </Link>
                <Link
                  to="/placements"
                  className="group p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-cyan-500/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-500 uppercase">Placements</span>
                    <span className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                      <i className="fas fa-briefcase" />
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-cyan-500 mt-1.5">{stats.activePlacements}</div>
                  <div className="text-[11px] text-neutral-400 font-mono mt-0.5">Active drives tracked</div>
                </Link>
                <Link
                  to="/planner"
                  className="group p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-rose-500/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-500 uppercase">Planner Tasks</span>
                    <span className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                      <i className="fas fa-calendar-check" />
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-rose-500 mt-1.5">
                    {stats.completedTasks}/{stats.totalTasks}
                  </div>
                  <div className="text-[11px] text-neutral-400 font-mono mt-0.5">Completed milestones</div>
                </Link>
                <Link
                  to="/resume-builder"
                  className="group sm:col-span-2 lg:col-span-1 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-purple-500/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-500 uppercase">Saved Resumes</span>
                    <span className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                      <i className="fas fa-file-lines" />
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-purple-500 mt-1.5">{stats.resumeCount}</div>
                  <div className="text-[11px] text-neutral-400 font-mono mt-0.5">ATS drafts</div>
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500 font-mono mb-3">
                    Preparation Activity Overview
                  </h2>
                  <div className="h-52">
                    <canvas ref={chartCanvasRef} />
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500 font-mono">
                        Next Up &amp; Recent
                      </h2>
                      <Link to="/planner" className="text-[11px] font-semibold text-blue-500 hover:underline">
                        Open Planner →
                      </Link>
                    </div>
                    {pendingTasks.length === 0 ? (
                      <p className="text-xs text-neutral-500 py-2">All caught up on study tasks!</p>
                    ) : (
                      <ul className="space-y-2">
                        {pendingTasks.map((t) => (
                          <li
                            key={t._id || t.id}
                            className="flex items-center gap-2 text-xs p-2 rounded-lg bg-surface-secondary/70 border border-neutral-200/70 dark:border-neutral-800"
                          >
                            <i className="far fa-circle text-rose-500 text-[10px]" />
                            <span className="truncate flex-1 font-medium">{t.title}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                        Recent DSA Runs
                      </span>
                      <Link to="/dsa-ide" className="text-[11px] font-semibold text-emerald-500 hover:underline">
                        IDE →
                      </Link>
                    </div>
                    {recentDsa.length === 0 ? (
                      <p className="text-[11px] text-neutral-500">No DSA submissions yet.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {recentDsa.map((s, idx) => (
                          <div key={s._id || idx} className="flex items-center justify-between text-[11px] font-mono">
                            <span className="truncate text-neutral-600 dark:text-neutral-300">{s.problemId}</span>
                            <span className={s.status === 'Accepted' ? 'text-emerald-500 font-bold' : 'text-amber-500'}>
                              {s.status || s.actionType}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-mono">
                    Available Technical Assessments
                  </h2>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={quizQuery}
                      onChange={(e) => setQuizQuery(e.target.value)}
                      placeholder="Search assessments..."
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-elevated text-xs w-44 sm:w-52 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <select
                      value={quizFilter}
                      onChange={(e) => setQuizFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-elevated text-xs font-semibold"
                    >
                      <option value="all">All</option>
                      <option value="pending">Not Attempted</option>
                      <option value="attempted">Attempted</option>
                    </select>
                  </div>
                </div>
                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-44 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated animate-pulse p-5"
                      />
                    ))}
                  </div>
                ) : filteredQuizzes.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-8 text-center">No matching assessments found.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredQuizzes.map((q) => {
                      const attempts = quizResults.filter((r) => r.quizId === q.id || r.quizId === q.customId);
                      const best = attempts.length
                        ? Math.max(...attempts.map((a) => Number(a.percentage ?? a.scorePercent ?? 0)))
                        : null;
                      const passed = best !== null && best >= (q.passPercentage || 70);
                      return (
                        <div
                          key={q.id}
                          className="group flex flex-col justify-between p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:border-blue-500/40 hover:shadow-md transition-all"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold uppercase">
                                  {q.questions?.length || 0} Qs
                                </span>
                                {q.difficulty && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 font-semibold capitalize">
                                    {q.difficulty}
                                  </span>
                                )}
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-neutral-100 dark:bg-neutral-800 text-neutral-500 border border-neutral-200 dark:border-neutral-700">
                                <i className="far fa-clock mr-1" />
                                {q.timeLimit}m
                              </span>
                            </div>
                            <h3 className="text-sm font-bold line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {q.title}
                            </h3>
                            <p className="text-xs text-neutral-500 mt-2 line-clamp-2">{q.description}</p>
                            <div className="mt-4 flex items-center justify-between">
                              <span className="text-[10px] text-neutral-400 font-mono">Pass: {q.passPercentage}%</span>
                              {best !== null && (
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                                    passed
                                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                  }`}
                                >
                                  Best: {best}% ({passed ? 'Passed' : 'Failed'})
                                </span>
                              )}
                            </div>
                          </div>
                          <Link
                            to={`/quiz-user?quizId=${encodeURIComponent(q.id)}`}
                            className="mt-5 block w-full text-center py-2.5 text-xs font-semibold rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                          >
                            {attempts.length ? 'Re-Attempt Quiz' : 'Start Assessment'}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'history' && (
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-500 font-mono bg-surface-secondary/80">
                    <th className="py-3.5 px-4 font-semibold">Assessment Topic</th>
                    <th className="py-3.5 px-4 font-semibold">Score</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-4 font-semibold">Tab Warnings</th>
                    <th className="py-3.5 px-4 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                  {quizResults.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-neutral-500">
                        No examination attempts logged yet.
                      </td>
                    </tr>
                  ) : (
                    [...quizResults].reverse().map((r, idx) => {
                      const pct = r.percentage ?? r.scorePercent ?? 0;
                      const passed = r.passed ?? r.status === 'PASSED';
                      return (
                        <tr
                          key={r._id || idx}
                          className="even:bg-surface-secondary/30 hover:bg-blue-500/5 transition-colors"
                        >
                          <td className="px-4 py-3.5 font-semibold">
                            {r.quizTitle || 'Technical Assessment'}
                            {r.submissionReason && (
                              <span className="block text-[10px] font-normal text-neutral-400 mt-0.5">{r.submissionReason}</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-neutral-600 dark:text-neutral-300">
                            {r.score || 0}/{r.totalQuestions || 1} ({pct}%)
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                passed
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${passed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                              {passed ? 'PASSED' : 'FAILED'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-neutral-500">
                            {r.violations > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] font-bold">
                                {r.violations} Strikes
                              </span>
                            ) : (
                              <span className="text-emerald-500/80">0 Clean</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-neutral-400">
                            {new Date(r.timestamp || r.submittedAt || r.createdAt || Date.now()).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="max-w-4xl mx-auto w-full bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 border-b border-neutral-200 dark:border-neutral-800 gap-4">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">Profile Settings &amp; Credentials</h2>
                  <p className="text-xs text-neutral-500 mt-0.5">Keep your academic and coding profiles up to date.</p>
                </div>
                <div className="w-full md:w-64 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-neutral-500">Profile Completion</span>
                    <span className="text-blue-600 dark:text-blue-400 font-mono">{completeness.percentage}%</span>
                  </div>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-600 to-emerald-500 h-2 rounded-full transition-all"
                      style={{ width: `${completeness.percentage}%` }}
                    />
                  </div>
                </div>
              </div>
              {completeness.percentage < 100 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
                  <div className="text-amber-600 dark:text-amber-500 font-bold uppercase font-mono mb-1">
                    Incomplete Profile
                  </div>
                  <p className="text-neutral-500 font-mono text-[11px]">Missing: {completeness.missing.join(', ')}</p>
                </div>
              )}
              {renderProfileEditor()}
            </div>
          )}
        </main>
        )}
      </div>

      {showProfileModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProfileModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-3xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">Edit Student Profile</h3>
              <button onClick={() => setShowProfileModal(false)} className="text-neutral-500 hover:text-neutral-300">
                <i className="fas fa-times" />
              </button>
            </div>
            {renderProfileEditor()}
          </div>
        </div>
      )}
    </div>
  );
}
