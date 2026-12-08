import React from 'react';
import PublicNav from '../../components/landing/PublicNav';
import { Link } from '../../context/RouterContext';

export default function DocsPage() {
  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex flex-col antialiased selection:bg-blue-500 selection:text-white bg-grid-pattern">
      <PublicNav />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 space-y-10 text-left">
        <div className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            DOCUMENTATION &amp; GUIDES
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
            Platform Documentation
          </h1>
          <p className="text-sm text-neutral-500">
            Comprehensive guides for Students, Placement Candidates, and Tech Hub Administrators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <a href="#dsa-ide" className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated hover:border-blue-500 transition-colors space-y-1 block">
            <span className="text-xs font-mono text-blue-500 font-bold">01. MODULE</span>
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">DSA Code IDE</h3>
          </a>
          <a href="#ats-engine" className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated hover:border-emerald-500 transition-colors space-y-1 block">
            <span className="text-xs font-mono text-emerald-500 font-bold">02. MODULE</span>
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">ATS Resume Engine</h3>
          </a>
          <a href="#placement-tracker" className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated hover:border-amber-500 transition-colors space-y-1 block">
            <span className="text-xs font-mono text-amber-500 font-bold">03. MODULE</span>
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">Drive Tracker</h3>
          </a>
          <a href="#admin-guide" className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated hover:border-purple-500 transition-colors space-y-1 block">
            <span className="text-xs font-mono text-purple-500 font-bold">04. MODULE</span>
            <h3 className="font-bold text-sm text-neutral-900 dark:text-white">Admin Console</h3>
          </a>
        </div>

        <div className="space-y-8 text-sm text-neutral-600 dark:text-neutral-300">
          <section id="dsa-ide" className="p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="flex items-center space-x-2 text-blue-500 font-mono text-xs font-bold uppercase">
              <span>01 / DSA Code Execution IDE</span>
            </div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
              Multi-Language Code Runner &amp; Problem Sheets
            </h2>
            <p className="leading-relaxed">
              The TechPrep AI Code Runner allows students to solve curated Data Structures &amp; Algorithms (DSA) problems in 4 programming languages: C++, Python 3, Java 17, and Node.js JavaScript.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>
                <strong>Execution Sandbox</strong>: Simulates compiling, testcase assertions, time complexity metrics, and memory bounds.
              </li>
              <li>
                <strong>Topic Sheets</strong>: Grouped into Sliding Window, Two Pointers, Dynamic Programming, Graphs, Trees, and Priority Queues.
              </li>
            </ul>
          </section>

          <section id="ats-engine" className="p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="flex items-center space-x-2 text-emerald-500 font-mono text-xs font-bold uppercase">
              <span>02 / AI Resume Designer &amp; ATS Matcher</span>
            </div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
              Real-Time ATS Parsing &amp; LaTeX Formatting
            </h2>
            <p className="leading-relaxed">
              The ATS Resume Designer analyzes resume bullet points against recruiter algorithms used by Workday, Greenhouse, and Lever.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>
                <strong>Single-Column Template Validation</strong>: Verifies layout readability to eliminate parsing crashes.
              </li>
              <li>
                <strong>Keyword Density Suggestions</strong>: Identifies missing technical stack keywords (e.g., PostgreSQL, System Design, REST APIs).
              </li>
            </ul>
          </section>

          <section id="placement-tracker" className="p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="flex items-center space-x-2 text-amber-500 font-mono text-xs font-bold uppercase">
              <span>03 / Campus Placement Drive Tracker</span>
            </div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
              Campus Eligibility &amp; Pipeline Tracking
            </h2>
            <p className="leading-relaxed">
              Filter campus recruitment drives based on package (LPA), minimum CGPA cutoffs, backlog rules, and application status (Applied, Shortlisted, Interview Round, Offer Extended).
            </p>
          </section>

          <section id="admin-guide" className="p-6 sm:p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="flex items-center space-x-2 text-purple-500 font-mono text-xs font-bold uppercase">
              <span>04 / Admin Console &amp; Site Management</span>
            </div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
              Tech Hub Administration, Bulk Importers &amp; System Logs
            </h2>
            <p className="leading-relaxed">
              Administrators can seed custom quizzes via Excel/Word/TXT importers, monitor student directory telemetry, manage FAQs, export/restore full database backups, and inspect live security audit logs.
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
            <Link to="/docs" className="text-neutral-900 dark:text-white font-bold underline">Documentation</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
