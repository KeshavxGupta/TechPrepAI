import React from 'react';
import PublicNav from '../../components/landing/PublicNav';
import { Link } from '../../context/RouterContext';

const PARTNERS = ['Google', 'Microsoft', 'Amazon', 'Atlassian', 'Uber', 'Adobe', 'Flipkart', 'Swiggy'];

export default function PartnersPage() {
  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex flex-col antialiased selection:bg-blue-500 selection:text-white bg-grid-pattern">
      <PublicNav />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 space-y-10 text-left">
        <div className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
            CAMPUS &amp; CORPORATE PARTNERSHIPS
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
            College Partners &amp; Recruiters
          </h1>
          <p className="text-sm text-neutral-500">
            Powering placement drives for 400+ engineering institutions &amp; 1,200+ tech employers.
          </p>
        </div>

        <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
          <h2 className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider">
            TRUSTED HIRING ENTERPRISES
          </h2>
          <div className="flex flex-wrap gap-3">
            {PARTNERS.map((name) => (
              <span
                key={name}
                className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary font-mono font-bold text-xs"
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0112 20.055a11.952 11.952 0 01-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
              For College Placement Officers (TPOs)
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Monitor your batch&apos;s DSA problem-solving telemetry, track ATS resume readiness across CSE, ECE, and IT branches, and streamline campus drive eligibility verification.
            </p>
            <a
              href="mailto:tpo@techprep.ai"
              className="inline-block text-xs font-mono text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              Request TPO Campus Access →
            </a>
          </div>

          <div className="p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
              For Corporate Recruiters &amp; Startups
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Post off-campus and on-campus engineering roles, set custom CGPA/backlog eligibility thresholds, and access verified pre-screened student talent.
            </p>
            <a
              href="mailto:recruiters@techprep.ai"
              className="inline-block text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
            >
              Post a Campus Drive →
            </a>
          </div>
        </div>
      </main>

      <footer className="py-8 border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary text-xs text-neutral-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 TechPrep AI, Inc. All rights reserved.</div>
          <div className="flex space-x-4 font-mono text-[11px]">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Service</Link>
            <Link to="/partners" className="text-neutral-900 dark:text-white font-bold underline">College Partners</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
