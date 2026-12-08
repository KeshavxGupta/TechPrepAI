import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { preloadRoute } from '../../App';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'fa-gauge-high', color: 'text-blue-500' },
  { to: '/dsa-ide', label: 'DSA Code IDE', icon: 'fa-code', color: 'text-emerald-500' },
  { to: '/quiz-user', label: 'Quizzes', icon: 'fa-clipboard-question', color: 'text-amber-500' },
  { to: '/interviews', label: 'Mock Interviews', icon: 'fa-microphone-lines', color: 'text-indigo-500' },
  { to: '/resume-builder', label: 'ATS Resume Builder', icon: 'fa-file-lines', color: 'text-purple-500' },
  { to: '/placements', label: 'Placement Tracker', icon: 'fa-briefcase', color: 'text-cyan-500' },
  { to: '/planner', label: 'Daily Planner', icon: 'fa-calendar-check', color: 'text-rose-500' }
];

function getInitials(name) {
  const parts = (name || 'ST').trim().split(/\s+/);
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

export default function UserSidebar({ isOpen: controlledOpen, onClose }) {
  const { user, logout, checkProfileCompleteness } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { pathname, navigate } = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return sessionStorage.getItem('techprep_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem('techprep_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const close = () => {
    if (onClose) onClose();
    else setInternalOpen(false);
  };

  const completeness = checkProfileCompleteness(user);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {controlledOpen === undefined && (
        <button
          onClick={() => setInternalOpen(true)}
          className="lg:hidden fixed bottom-4 left-4 z-30 p-3 rounded-full bg-blue-600 text-white shadow-lg"
          aria-label="Open menu"
        >
          <i className="fas fa-bars text-sm" />
        </button>
      )}

      {isOpen && (
        <div
          onClick={close}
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
          <div className={`flex items-center ${collapsed ? 'lg:flex-col lg:gap-2' : 'justify-between'} justify-between`}>
            <Link to="/" onClick={close} className="flex items-center gap-2.5 select-none" title="TechPrep AI">
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#0D1520] border border-[#00FFC2]/30 shadow-[0_0_15px_rgba(0,255,194,0.15)] shrink-0">
                <i className="fas fa-shield-halved text-[#00FFC2] text-sm" />
              </div>
              <div className={`flex flex-col text-left ${collapsed ? 'lg:hidden' : ''}`}>
                <span className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-white leading-none">
                  TechPrep <span className="text-[#00FFC2]">AI</span>
                </span>
                <span className="text-[9px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase mt-0.5">
                  Student Portal
                </span>
              </div>
            </Link>
            <button
              onClick={toggleCollapsed}
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <i className={`fas ${collapsed ? 'fa-angles-right' : 'fa-angles-left'} text-xs`} />
            </button>
            <button
              onClick={close}
              className="lg:hidden text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 p-1"
              aria-label="Close sidebar"
            >
              <i className="fas fa-times text-sm" />
            </button>
          </div>

          {user && (
            <div
              title={`${user.name || 'Student'} • Profile ${completeness.percentage}%`}
              className={`p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/70 space-y-2.5 ${
                collapsed ? 'lg:p-2 lg:flex lg:justify-center lg:space-y-0' : ''
              }`}
            >
              <div className={`flex items-center gap-2.5 ${collapsed ? 'lg:justify-center' : ''}`}>
                {user.profilePic ? (
                  <img
                    src={user.profilePic}
                    alt={user.name}
                    className="w-9 h-9 rounded-full object-cover border border-neutral-300 dark:border-neutral-700 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center font-mono shrink-0">
                    {getInitials(user.name)}
                  </div>
                )}
                <div className={`min-w-0 text-left ${collapsed ? 'lg:hidden' : ''}`}>
                  <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{user.name || 'Student'}</p>
                  <p className="text-[10px] text-neutral-500 truncate">{user.email}</p>
                </div>
              </div>
              <div className={`space-y-1 ${collapsed ? 'lg:hidden' : ''}`}>
                <div className="flex justify-between text-[10px] font-semibold">
                  <span className="text-neutral-500">Profile</span>
                  <span className="text-blue-600 dark:text-blue-400 font-mono">{completeness.percentage}%</span>
                </div>
                <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${completeness.percentage}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          <nav className="space-y-1 flex flex-col text-xs font-semibold">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={close}
                  onMouseEnter={() => preloadRoute(item.to)}
                  onFocus={() => preloadRoute(item.to)}
                  title={item.label}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all ${
                    collapsed ? 'lg:justify-center lg:px-2' : ''
                  } ${
                    active
                      ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <i className={`fas ${item.icon} w-4 text-center ${item.color}`} />
                  <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                </Link>
              );
            })}
            <Link
              to="/"
              onClick={close}
              title="Home Page"
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white ${
                collapsed ? 'lg:justify-center lg:px-2' : ''
              }`}
            >
              <i className="fas fa-home w-4 text-center text-neutral-400" />
              <span className={collapsed ? 'lg:hidden' : ''}>Home Page</span>
            </Link>
            {(user?.role === 'admin' || user?.email === 'khushboo2006june@admin.com') && (
              <Link
                to="/admin"
                onClick={close}
                title="Admin Console"
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 ${
                  collapsed ? 'lg:justify-center lg:px-2' : ''
                }`}
              >
                <i className="fas fa-shield-halved w-4 text-center" />
                <span className={collapsed ? 'lg:hidden' : ''}>Admin Console</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 space-y-1.5">
          <button
            onClick={toggleTheme}
            title={isDark ? 'Light Mode' : 'Dark Mode'}
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 w-full transition-colors ${
              collapsed ? 'lg:justify-center lg:px-2' : ''
            }`}
          >
            <span className="flex items-center gap-2.5">
              <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-600'} w-4 text-center`} />
              <span className={collapsed ? 'lg:hidden' : ''}>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </span>
          </button>
          <button
            onClick={handleLogout}
            title="Logout"
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 w-full text-xs font-semibold ${
              collapsed ? 'lg:justify-center lg:px-2' : ''
            }`}
          >
            <i className="fas fa-right-from-bracket w-4 text-center" />
            <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
