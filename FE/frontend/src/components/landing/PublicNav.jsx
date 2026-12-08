import React, { useState } from 'react';
import { Link, useRouter } from '../../context/RouterContext';
import { useTheme } from '../../context/ThemeContext';
import { preloadRoute } from '../../App';

const NAV_LINKS = [
  { to: '/docs', label: 'Docs' },
  { to: '/dsa-sheets', label: 'DSA Sheets' },
  { to: '/partners', label: 'Partners' },
];

export default function PublicNav() {
  const { pathname } = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-surface-primary/90 subtle-glass border-b border-neutral-200 dark:border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <Link to="/" className="flex items-center gap-3 cursor-pointer select-none group shrink-0">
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
            <div className="flex flex-col text-left">
              <span className="text-base sm:text-xl font-extrabold tracking-tight text-neutral-900 dark:text-white leading-none">
                TechPrep <span className="text-[#00FFC2]">AI</span>
              </span>
              <span className="text-[8px] sm:text-[9px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase mt-0.5">
                Empowering Technical Careers
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Public navigation">
            {NAV_LINKS.map(({ to, label }) => {
              const active = pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  onMouseEnter={() => preloadRoute(to)}
                  onFocus={() => preloadRoute(to)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    active
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white border border-neutral-200 dark:border-neutral-700 transition-colors flex items-center gap-1 text-xs"
              title="Toggle Light / Dark mode"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
              <span className="hidden sm:inline font-mono">Theme</span>
            </button>

            <Link
              to="/login"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-semibold rounded-md border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="hidden sm:inline-flex px-3.5 py-1.5 text-xs font-semibold rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
            >
              Sign up
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs"
              aria-label="Toggle navigation menu"
            >
              <i className={`fas ${mobileOpen ? 'fa-times' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary px-4 py-3 space-y-2">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map(({ to, label }) => {
              const active = pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg ${
                    active
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800 sm:hidden">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-center text-xs font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-center text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
            >
              Sign up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
