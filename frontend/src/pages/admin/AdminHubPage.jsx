import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import TechPrepAPI from '../../services/api';
import AdminSidebar from '../../components/layout/AdminSidebar';
import AdminOverviewTab from '../../components/admin/AdminOverviewTab';
import AdminQuizzesTab from '../../components/admin/AdminQuizzesTab';
import AdminInterviewsTab from '../../components/admin/AdminInterviewsTab';
import AdminPlacementsTab from '../../components/admin/AdminPlacementsTab';
import AdminUsersTab from '../../components/admin/AdminUsersTab';
import AdminProfileTab from '../../components/admin/AdminProfileTab';

export default function AdminHubPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { search, navigate } = useRouter();

  const initialTab = useMemo(() => {
    const p = new URLSearchParams(search || '');
    const t = p.get('tab');
    return ['overview', 'quizzes', 'interviews', 'placements', 'users', 'profile'].includes(t) ? t : 'overview';
  }, [search]);

  const [activeTab, setActiveTab] = useState(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [telemetry, setTelemetry] = useState(null);
  const [quizResults, setQuizResults] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
    } else if (user.role !== 'admin') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    const [telRes, resRes, quizRes, placRes, userRes] = await Promise.all([
      TechPrepAPI.getAdminTelemetry(),
      TechPrepAPI.getAllQuizResults(),
      TechPrepAPI.getQuizzes(),
      TechPrepAPI.getPlacements(),
      TechPrepAPI.getAllUsers(),
    ]);
    if (telRes.success) setTelemetry(telRes.telemetry);
    if (resRes.success && Array.isArray(resRes.results)) setQuizResults(resRes.results);
    if (quizRes.success && Array.isArray(quizRes.quizzes)) setQuizzes(quizRes.quizzes);
    if (placRes.success && Array.isArray(placRes.placements)) setPlacements(placRes.placements);
    if (userRes.success && Array.isArray(userRes.users)) setUsers(userRes.users);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const students = useMemo(() => users.filter((u) => u.role !== 'admin'), [users]);

  const placementStats = useMemo(() => {
    const nums = placements
      .map((p) => parseFloat(String(p.package || '').replace(/[^0-9.]/g, '')))
      .filter((n) => !isNaN(n) && n > 0);
    const highest = nums.length ? Math.max(...nums).toFixed(1) : '0';
    const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '0';
    const open = placements.filter((p) => !['rejected', 'selected'].includes(p.status)).length;
    return { total: placements.length, open, highest, avg };
  }, [placements]);

  if (!user || user.role !== 'admin') return null;

  const initials = (user.name || 'AD').slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex bg-surface-primary text-neutral-900 dark:text-neutral-100 bg-grid-pattern">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-surface-primary/90 subtle-glass border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"
              aria-label="Open sidebar"
            >
              <i className="fas fa-bars" />
            </button>
            <span className="text-xs font-semibold text-neutral-500">Admin Hub Console</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs"
              aria-label="Toggle theme"
            >
              <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 pl-2 border-l border-neutral-200 dark:border-neutral-800"
            >
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center font-mono">
                {initials}
              </div>
              <span className="hidden sm:block text-xs font-semibold">{user.name}</span>
            </button>
          </div>
        </header>

        <main className="p-6 sm:p-8 flex-1 max-w-7xl mx-auto w-full space-y-6">
          {activeTab === 'overview' && (
            <AdminOverviewTab
              telemetry={telemetry}
              students={students}
              quizzes={quizzes}
              quizResults={quizResults}
              placements={placements}
              placementStats={placementStats}
              loading={loading}
              onRefresh={loadAll}
            />
          )}
          {activeTab === 'quizzes' && (
            <AdminQuizzesTab quizzes={quizzes} setQuizzes={setQuizzes} onSaved={loadAll} />
          )}
          {activeTab === 'interviews' && <AdminInterviewsTab />}
          {activeTab === 'placements' && (
            <AdminPlacementsTab
              placements={placements}
              setPlacements={setPlacements}
              placementStats={placementStats}
              onSaved={loadAll}
            />
          )}
          {activeTab === 'users' && <AdminUsersTab students={students} setUsers={setUsers} />}
          {activeTab === 'profile' && <AdminProfileTab />}
        </main>
      </div>
    </div>
  );
}
