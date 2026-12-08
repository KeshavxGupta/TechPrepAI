import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { preloadRoute } from '../../App';

const HUB_TABS = [
  { id: 'overview', label: 'Overview & Telemetry', icon: 'fa-chart-line' },
  { id: 'quizzes', label: 'Quiz Management', icon: 'fa-sliders' },
  { id: 'interviews', label: 'Mock Interviews', icon: 'fa-microphone-lines' },
  { id: 'placements', label: 'Placement Drives', icon: 'fa-briefcase' },
  { id: 'users', label: 'User Management', icon: 'fa-users' },
];

export default function AdminSidebar({ isOpen = false, onClose, activeTab, onSelectTab }) {
  const { logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { pathname, navigate } = useRouter();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return sessionStorage.getItem('techprep_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem('techprep_admin_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const handleTabClick = (tabId) => {
    if (pathname === '/admin' && onSelectTab) {
      onSelectTab(tabId);
      navigate(`/admin?tab=${tabId}`, { replace: true });
    } else {
      navigate(`/admin?tab=${tabId}`);
    }
    onClose?.();
  };

  const handleLogout = () => {
    logout();
    onClose?.();
    navigate('/login');
  };

  const navLinkClass = (active) =>
    `flex items-center space-x-2.5 px-3 py-2.5 rounded-lg text-left transition-all w-full text-xs font-semibold ${
      collapsed ? 'lg:justify-center lg:px-2 lg:space-x-0' : ''
    } ${
      active
        ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
    }`;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-neutral-950/60 backdrop-blur-sm z-30 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 w-64 ${
          collapsed ? 'lg:w-20 lg:p-3' : 'lg:w-64'
        } h-screen border-r border-neutral-200 dark:border-neutral-800 bg-surface-primary/95 subtle-glass flex flex-col justify-between p-5 transition-all duration-300 shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-6 overflow-y-auto overflow-x-hidden">
          {/* Logo */}
          <div className={`flex items-center ${collapsed ? 'lg:flex-col lg:gap-2' : 'justify-between'} justify-between`}>
            <Link to="/" onClick={onClose} className="flex items-center gap-2.5 select-none group" title="TechPrep AI">
              <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-[#0D1520] border border-[#00FFC2]/30 shadow-[0_0_15px_rgba(0,255,194,0.15)] shrink-0">
                <svg className="w-6 h-6 text-[#00FFC2]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="#00FFC2" fillOpacity="0.08" />
                  <path d="M12 8v4" stroke="#38BDF8" />
                  <path d="M9.5 10.5l5 3" stroke="#38BDF8" />
                  <circle cx="12" cy="7" r="1.2" fill="#00FFC2" />
                  <circle cx="8.5" cy="11" r="1.2" fill="#00FFC2" />
                  <circle cx="15.5" cy="11" r="1.2" fill="#00FFC2" />
                  <circle cx="12" cy="16" r="1.2" fill="#00FFC2" />
                  <path d="M10 14.5l2 1.5 2-1.5" stroke="#38BDF8" />
                </svg>
              </div>
              <div className={`flex flex-col text-left ${collapsed ? 'lg:hidden' : ''}`}>
                <span className="text-lg font-extrabold tracking-tight text-neutral-900 dark:text-white leading-none">
                  TechPrep <span className="text-[#00FFC2]">AI</span>
                </span>
                <span className="text-[9px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase mt-0.5">
                  Admin Console
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={toggleCollapsed}
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <i className={`fas ${collapsed ? 'fa-angles-right' : 'fa-angles-left'} text-xs`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="lg:hidden text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300"
              aria-label="Close sidebar"
            >
              <i className="fas fa-times text-sm" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="space-y-1.5 flex flex-col">
            {HUB_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                title={tab.label}
                onClick={() => handleTabClick(tab.id)}
                className={navLinkClass(pathname === '/admin' && activeTab === tab.id)}
              >
                <i className={`fas ${tab.icon} w-4 text-center`} />
                <span className={collapsed ? 'lg:hidden' : ''}>{tab.label}</span>
              </button>
            ))}

            <div className="pt-2 mt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-1.5">
              <Link
                to="/admin/dsa"
                title="DSA Problem Studio"
                onClick={onClose}
                onMouseEnter={() => preloadRoute('/admin/dsa')}
                onFocus={() => preloadRoute('/admin/dsa')}
                className={navLinkClass(pathname === '/admin/dsa')}
              >
                <i className="fas fa-code w-4 text-center" />
                <span className={collapsed ? 'lg:hidden' : ''}>DSA Problem Studio</span>
              </Link>

              <Link
                to="/admin/resume-studio"
                title="Resume & ATS Studio"
                onClick={onClose}
                onMouseEnter={() => preloadRoute('/admin/resume-studio')}
                onFocus={() => preloadRoute('/admin/resume-studio')}
                className={navLinkClass(pathname === '/admin/resume-studio')}
              >
                <i className="fas fa-file-alt w-4 text-center" />
                <span className={collapsed ? 'lg:hidden' : ''}>Resume & ATS Studio</span>
              </Link>

              <Link
                to="/dashboard"
                title="Student Dashboard"
                onClick={onClose}
                onMouseEnter={() => preloadRoute('/dashboard')}
                onFocus={() => preloadRoute('/dashboard')}
                className={navLinkClass(false)}
              >
                <i className="fas fa-arrow-left w-4 text-center" />
                <span className={collapsed ? 'lg:hidden' : ''}>Student Dashboard</span>
              </Link>
            </div>
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 flex flex-col space-y-1.5">
          <button
            type="button"
            title={isDark ? 'Light Mode' : 'Dark Mode'}
            onClick={toggleTheme}
            className={navLinkClass(false)}
          >
            <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-600'} w-4 text-center`} />
            <span className={collapsed ? 'lg:hidden' : ''}>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <button
            type="button"
            title="Admin Profile"
            onClick={() => handleTabClick('profile')}
            className={navLinkClass(pathname === '/admin' && activeTab === 'profile')}
          >
            <i className="fas fa-user-shield w-4 text-center" />
            <span className={collapsed ? 'lg:hidden' : ''}>Admin Profile</span>
          </button>

          <button
            type="button"
            title="Logout"
            onClick={handleLogout}
            className={`flex items-center space-x-2.5 px-3 py-2.5 rounded-lg text-left transition-all hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 w-full text-xs font-semibold ${
              collapsed ? 'lg:justify-center lg:px-2 lg:space-x-0' : ''
            }`}
          >
            <i className="fas fa-sign-out-alt w-4 text-center" />
            <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
