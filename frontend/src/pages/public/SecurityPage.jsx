import React from 'react';
import PublicNav from '../../components/landing/PublicNav';
import { Link } from '../../context/RouterContext';

export default function SecurityPage() {
  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex flex-col antialiased selection:bg-blue-500 selection:text-white bg-grid-pattern">
      <PublicNav />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-8 text-left">
        <div className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            ENTERPRISE SECURITY
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
            Security &amp; Compliance
          </h1>
          <p className="text-xs text-neutral-500 font-mono">
            Status: All Systems Operational • Real-time Proctoring Active
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-2">
            <div className="flex items-center space-x-2 text-blue-500 font-bold text-xs font-mono">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span>ROLE-BASED ACCESS CONTROL</span>
            </div>
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
              Strict Admin vs. Student Isolation
            </h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Admin console routes (<code>/admin</code>) strictly redirect non-administrator accounts to student portals, ensuring system data protection.
            </p>
          </div>

          <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-2">
            <div className="flex items-center space-x-2 text-emerald-500 font-bold text-xs font-mono">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>LIVE PROCTORING &amp; AUDIT LOGS</span>
            </div>
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
              Tab Violation Telemetry
            </h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Real-time tab switch tracking logs test integrity events. System logs are recorded and accessible in the Admin Site Management console.
            </p>
          </div>
        </div>

        <div className="prose dark:prose-invert space-y-6 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
              Database Backup &amp; Disaster Recovery
            </h2>
            <p className="text-xs">
              TechPrep AI provides site administrators with 1-click JSON backup export and validation-checked database restoration. Complete snapshot backups protect against data loss.
            </p>
          </section>
        </div>
      </main>

      <footer className="py-8 border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary text-xs text-neutral-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 TechPrep AI, Inc. All rights reserved.</div>
          <div className="flex space-x-4 font-mono text-[11px]">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Service</Link>
            <Link to="/security" className="text-neutral-900 dark:text-white font-bold underline">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
