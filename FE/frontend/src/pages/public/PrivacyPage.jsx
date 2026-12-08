import React from 'react';
import PublicNav from '../../components/landing/PublicNav';
import { Link } from '../../context/RouterContext';

export default function PrivacyPage() {
  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex flex-col antialiased selection:bg-blue-500 selection:text-white bg-grid-pattern">
      <PublicNav />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-8 text-left">
        <div className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            LEGAL &amp; COMPLIANCE
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-neutral-500 font-mono">
            Effective Date: January 1, 2026 • Last Revised: August 13, 2026
          </p>
        </div>

        <div className="prose dark:prose-invert space-y-6 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">1. Information We Collect</h2>
            <p>
              TechPrep AI collects student and administrator data required to provide Data Structures &amp; Algorithms (DSA) training, ATS resume scoring, and campus placement tracking:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>
                <strong>Account Identity Information</strong>: Name, email address, password hashes, contact numbers, and profile avatars.
              </li>
              <li>
                <strong>Academic Credentials</strong>: College name, degree, department branch, CGPA, 10th/12th percentages, graduation year, and backlog status.
              </li>
              <li>
                <strong>Technical Telemetry</strong>: Quiz attempts, completion timestamps, score metrics, code editor execution outputs, and proctoring tab-switch warnings.
              </li>
            </ul>
          </section>

          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">2. How We Use Your Data</h2>
            <p>We use collected information solely for educational and placement preparation purposes:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>Calculating student placement readiness scores and generating skill analytics radars.</li>
              <li>Performing ATS keyword matching and parsing feedback against target Software Engineer job descriptions.</li>
              <li>Displaying student performance telemetry to authorized college Training &amp; Placement Officers (TPOs) and TechPrep AI administrators.</li>
              <li>Maintaining exam security through tab-switch infraction counters during live assessments.</li>
            </ul>
          </section>

          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">3. Data Security &amp; Encryption</h2>
            <p>We enforce strict security safeguards to protect your personal and academic information:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>All student resumes and code submissions are stored securely and never sold to third-party ad networks.</li>
              <li>All application data is securely persisted in MongoDB Atlas cloud storage with TLS encryption and strict access controls.</li>
              <li>Passwords are stored using secure salted hash digests.</li>
            </ul>
          </section>

          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">4. Your Rights &amp; Data Export</h2>
            <p>Students and administrators have full control over their registered profile data:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>You may update or complete your academic profile details anytime from your Student Portal dashboard.</li>
              <li>Administrators can export a full JSON database backup of all site data via the Site Management console.</li>
              <li>
                You may request complete account deletion by contacting{' '}
                <a href="mailto:privacy@techprep.ai" className="text-blue-500 font-semibold hover:underline">
                  privacy@techprep.ai
                </a>.
              </li>
            </ul>
          </section>
        </div>
      </main>

      <footer className="py-8 border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary text-xs text-neutral-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 TechPrep AI, Inc. All rights reserved.</div>
          <div className="flex space-x-4 font-mono text-[11px]">
            <Link to="/privacy" className="text-neutral-900 dark:text-white font-bold underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Service</Link>
            <Link to="/security" className="hover:underline">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
