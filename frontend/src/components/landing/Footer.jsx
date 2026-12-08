import React, { useState } from 'react';
import { Link } from '../../context/RouterContext';

const FOOTER_COLUMNS = [
  {
    title: 'Platform',
    dot: 'bg-blue-500',
    links: [
      { to: '/dsa-ide', label: 'DSA Code IDE' },
      { to: '/interviews', label: 'Mock Interviews' },
      { to: '/resume-builder', label: 'ATS Resume Studio' },
      { to: '/placements', label: 'Placement Tracker' },
      { to: '/quiz-user', label: 'Daily MCQ Quizzes' },
      { to: '/planner', label: 'Study Planner' }
    ]
  },
  {
    title: 'Curated Sheets',
    dot: 'bg-amber-500',
    links: [
      { to: '/dsa-sheets#striver', label: 'Striver SDE Sheet' },
      { to: '/dsa-sheets#neetcode', label: 'NeetCode 150' },
      { to: '/dsa-sheets#blind75', label: 'Blind 75 List' },
      { to: '/dsa-sheets#system-design', label: 'System Design 101' },
      { to: '/dsa-sheets', label: 'View All 450+' }
    ]
  },
  {
    title: 'Portals',
    dot: 'bg-emerald-500',
    links: [
      { to: '/dashboard', label: 'Student Portal' },
      { to: '/admin', label: 'Admin Console' },
      { to: '/docs', label: 'Documentation' },
      { to: '/partners', label: 'College Partners' },
      { to: '/#faq', label: 'FAQs & Help' }
    ]
  },
  {
    title: 'Trust & Legal',
    dot: 'bg-purple-500',
    links: [
      { to: '/security', label: 'Security Center' },
      { to: '/privacy', label: 'Privacy Policy' },
      { to: '/terms', label: 'Terms of Service' },
      { to: '/partners#recruiters', label: 'For Recruiters' },
      { href: 'mailto:support@techprep.ai', label: 'Help Support' }
    ]
  }
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
    setTimeout(() => setSubscribed(false), 5000);
  };

  return (
    <footer className="relative bg-surface-primary text-neutral-600 dark:text-neutral-400 text-xs pt-16 pb-12 border-t border-neutral-200/80 dark:border-neutral-800/80 overflow-hidden font-sans transition-colors">
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#00FFC2]/50 via-blue-500/50 to-transparent" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-24 bg-blue-500/10 dark:bg-[#00FFC2]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="mb-14 p-6 sm:p-8 rounded-2xl border border-neutral-200 dark:border-neutral-800/80 bg-surface-elevated/70 subtle-glass shadow-xl relative overflow-hidden">
          <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-gradient-to-br from-blue-500/10 to-teal-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2 text-left">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Placement Season 2026 Ready
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white tracking-tight">
                Master Technical Interviews with Confidence
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-xl">
                Get weekly curated DSA question sets, verified campus drive alerts, and ATS score optimization tips straight to your inbox.
              </p>
            </div>

            <div className="lg:col-span-5">
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your college email..."
                    required
                    className="w-full px-4 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all placeholder:text-neutral-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all shadow-md shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Subscribe</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </button>
              </form>
              {subscribed && (
                <p className="text-[11px] font-mono mt-2 text-emerald-600 dark:text-emerald-400 text-left">
                  ✓ Subscribed! Welcome to TechPrep AI updates.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 lg:gap-10 mb-12 text-left">
          <div className="col-span-2 md:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 cursor-pointer select-none group">
              <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-[#0D1520] border border-[#00FFC2]/30 shadow-[0_0_15px_rgba(0,255,194,0.15)] shrink-0 transition-transform group-hover:scale-105">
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

            <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed text-xs max-w-sm">
              The all-in-one developer workspace engineered for engineering students to master Data Structures &amp; Algorithms, craft ATS-optimized resumes, and manage campus placements.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-neutral-700 dark:text-neutral-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>All Systems Live</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-neutral-700 dark:text-neutral-300">
                <span className="text-blue-500 font-bold">50k+</span> Students Active
              </div>
            </div>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="col-span-1 md:col-span-2 space-y-3">
              <div className="font-bold text-neutral-900 dark:text-white uppercase tracking-wider text-[11px] font-mono flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${col.dot}`} /> {col.title}
              </div>
              <ul className="space-y-2 text-xs">
                {col.links.map((item) => (
                  <li key={item.label}>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="hover:text-blue-500 dark:hover:text-[#00FFC2] transition-colors flex items-center gap-1.5 group"
                      >
                        <span className="text-neutral-400 group-hover:translate-x-0.5 transition-transform">›</span> {item.label}
                      </a>
                    ) : (
                      <Link
                        to={item.to}
                        className="hover:text-blue-500 dark:hover:text-[#00FFC2] transition-colors flex items-center gap-1.5 group"
                      >
                        <span className="text-neutral-400 group-hover:translate-x-0.5 transition-transform">›</span> {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-neutral-200 dark:border-neutral-800/80 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-2 text-center md:text-left">
            <span>© 2026 TechPrep AI, Inc. Built with precision for engineering aspirants.</span>
          </div>

          <div className="flex items-center flex-wrap justify-center gap-3 font-mono text-[10px]">
            <span className="px-2 py-0.5 rounded border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">AES-256 Encrypted</span>
            <span className="px-2 py-0.5 rounded border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">ATS Compatible</span>
            <span className="px-2 py-0.5 rounded border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">v2.4.0 Live</span>
          </div>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-all font-mono text-[11px] group cursor-pointer"
            title="Scroll back to top"
          >
            <span>Back to top</span>
            <svg className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}
