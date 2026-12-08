import React, { useState } from 'react';
import { Link } from '../../context/RouterContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

function BrandLogo() {
  return (
    <Link to="/" className="flex items-center gap-3 cursor-pointer select-none group">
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
        <span className="text-lg sm:text-xl font-extrabold tracking-tight text-neutral-900 dark:text-white leading-none">
          TechPrep <span className="text-[#00FFC2]">AI</span>
        </span>
        <span className="text-[8px] sm:text-[9px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase mt-0.5">
          Empowering Technical Careers
        </span>
      </div>
    </Link>
  );
}

function ThemeIcon() {
  return (
    <>
      <svg className="w-4 h-4 hidden dark:block text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
      <svg className="w-4 h-4 block dark:hidden text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
      </svg>
    </>
  );
}

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#features', label: 'Features' },
  { href: '#about', label: 'About' },
  { href: '#testimonials', label: 'Testimonials' },
  { href: '#contact', label: 'Contact' }
];

export default function Header({ onOpenAuth }) {
  const { toggleTheme } = useTheme();
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = isAdmin ? '/admin' : '/dashboard';

  return (
    <header className="sticky top-0 z-50 bg-surface-primary/90 subtle-glass border-b border-neutral-200 dark:border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <BrandLogo />
          </div>

          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-neutral-600 dark:text-neutral-400">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-neutral-900 dark:hover:text-white transition-colors">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center space-x-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white border border-neutral-200 dark:border-neutral-700 transition-colors flex items-center space-x-1.5 text-xs font-medium"
              title="Toggle Light / Dark mode"
            >
              <ThemeIcon />
              <span className="hidden lg:inline text-[11px] font-mono">Theme</span>
            </button>

            {user ? (
              <div className="flex items-center space-x-2">
                <Link
                  to={dashboardPath}
                  className="px-4 py-1.5 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
                >
                  {isAdmin ? 'Admin Console' : 'Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="px-3 py-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth?.('login')}
                  className="px-3.5 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.('signup')}
                  className="px-4 py-1.5 text-xs font-semibold rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors shadow-sm"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center md:hidden space-x-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700"
              aria-label="Toggle theme"
            >
              <ThemeIcon />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white focus:outline-none"
              aria-label="Toggle mobile menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary px-4 pt-3 pb-5 space-y-3">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 py-1"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 flex flex-col space-y-2 border-t border-neutral-200 dark:border-neutral-800">
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2 text-sm font-semibold rounded-md bg-blue-600 text-white"
                >
                  {isAdmin ? 'Admin Console' : 'Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="w-full text-center px-4 py-2 text-sm font-semibold rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth?.('login');
                  }}
                  className="w-full text-center px-4 py-2 text-sm font-semibold rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth?.('signup');
                  }}
                  className="w-full text-center px-4 py-2 text-sm font-semibold rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
