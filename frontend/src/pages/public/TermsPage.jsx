import React from 'react';
import PublicNav from '../../components/landing/PublicNav';
import { Link } from '../../context/RouterContext';

export default function TermsPage() {
  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex flex-col antialiased selection:bg-blue-500 selection:text-white bg-grid-pattern">
      <PublicNav />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-8 text-left">
        <div className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            TERMS &amp; CONDITIONS
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs text-neutral-500 font-mono">
            Effective Date: January 1, 2026 • Last Revised: August 13, 2026
          </p>
        </div>

        <div className="prose dark:prose-invert space-y-6 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">1. Acceptance of Terms</h2>
            <p>
              By creating an account or accessing TechPrep AI, you agree to comply with these Terms of Service. These terms apply to all students, administrators, and visitors using our DSA code execution IDE, quiz engine, resume tools, and placement tracking systems.
            </p>
          </section>

          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
              2. Academic Integrity &amp; Exam Conduct
            </h2>
            <p>TechPrep AI maintains strict standards during technical assessments and quizzes:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>
                <strong>Proctoring Telemetry</strong>: Navigating away from active exam tabs triggers security warnings. Exceeding warning thresholds may result in auto-submission or penalty state.
              </li>
              <li>
                <strong>Original Code Submissions</strong>: Users agree to submit genuine code and personal resume information. Plagiarism or fraudulent credentials may result in account suspension by administrators.
              </li>
            </ul>
          </section>

          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
              3. User Account Responsibilities
            </h2>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
              <li>Administrators reserve the right to suspend or modify accounts that violate security or academic rules.</li>
              <li>You agree to keep your profile credentials (CGPA, degree, backlog status) truthful when participating in campus placement tracking.</li>
            </ul>
          </section>

          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
              4. Modifications to Platform &amp; Services
            </h2>
            <p>
              TechPrep AI reserves the right to modify, add, or discontinue features, quizzes, and sheets to align with evolving engineering interview trends. Notice will be posted on the portal.
            </p>
          </section>
        </div>
      </main>

      <footer className="py-8 border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary text-xs text-neutral-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 TechPrep AI, Inc. All rights reserved.</div>
          <div className="flex space-x-4 font-mono text-[11px]">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="text-neutral-900 dark:text-white font-bold underline">Terms of Service</Link>
            <Link to="/security" className="hover:underline">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
