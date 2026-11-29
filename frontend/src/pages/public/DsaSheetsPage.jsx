import React, { useEffect, useMemo, useState } from 'react';
import PublicNav from '../../components/landing/PublicNav';
import { Link } from '../../context/RouterContext';
import { useAuth } from '../../context/AuthContext';
import TechPrepAPI from '../../services/api';

const STATIC_SHEETS = [
  {
    id: 'striver',
    badge: '190 PROBLEMS',
    tag: 'TOP PATTERNS',
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    title: 'Striver SDE Sheet',
    description:
      'Comprehensive collection covering Arrays, Matrix, Linked List, Greedy, Recursion, Binary Search, Trees, Graphs, and Dynamic Programming.',
    cta: 'Solve in DSA IDE →',
  },
  {
    id: 'neetcode',
    badge: '150 PROBLEMS',
    tag: 'PATTERN ROADMAP',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    title: 'NeetCode 150',
    description:
      'Structured pattern-first roadmap: Two Pointers, Sliding Window, Stack, Binary Search, Backtracking, Graphs, and Advanced DP.',
    cta: 'Solve in DSA IDE →',
  },
  {
    id: 'blind75',
    badge: '75 ESSENTIALS',
    tag: 'HIGH YIELD',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    title: 'Blind 75 Must-Do List',
    description:
      'The legendary 75 questions most frequently asked in Meta, Amazon, Apple, Netflix, and Google technical rounds.',
    cta: 'Solve in DSA IDE →',
  },
  {
    id: 'system-design',
    badge: 'ARCHITECTURE',
    tag: 'HLD & LLD',
    badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    title: 'System Design 101',
    description:
      'Master Load Balancers, Distributed Caching (Redis), Database Sharding, Rate Limiters, Message Queues (Kafka), and Microservices architecture.',
    cta: 'Explore System Design →',
  },
];

export default function DsaSheetsPage() {
  const { user } = useAuth();
  const [liveProblems, setLiveProblems] = useState([]);
  const [solvedIds, setSolvedIds] = useState([]);

  useEffect(() => {
    let cancelled = false;
    TechPrepAPI.getDsaProblems({ metaOnly: true })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : res?.problems || [];
        setLiveProblems(list);
      })
      .catch(() => {
        // Fallback to static curated sheets when backend is unavailable
      });

    if (user?.email) {
      TechPrepAPI.getUserDsaSubmissions(user.email, { actionType: 'submit' })
        .then((res) => {
          if (!cancelled && Array.isArray(res?.solvedProblemIds)) {
            setSolvedIds(res.solvedProblemIds);
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const totalLive = liveProblems.length;
  const solvedCount = useMemo(
    () => liveProblems.filter((p) => solvedSet.has(p.problemId || p.slug || p.id)).length,
    [liveProblems, solvedSet]
  );

  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex flex-col antialiased selection:bg-blue-500 selection:text-white bg-grid-pattern">
      <PublicNav />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 space-y-10 text-left">
        <div className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            TECHNICAL INTERVIEW ROADMAPS
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
            Curated DSA &amp; System Design Sheets
          </h1>
          <p className="text-sm text-neutral-500">
            Industry-standard problem sets tailored for MAANG and Tier-1 engineering placements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STATIC_SHEETS.map((sheet) => (
            <div
              key={sheet.id}
              id={sheet.id}
              className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold border ${sheet.badgeClass}`}>
                  {sheet.badge}
                </span>
                <span className="text-xs text-neutral-500 font-mono">{sheet.tag}</span>
              </div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{sheet.title}</h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {sheet.description}
              </p>
              <Link
                to="/#interactive-demo"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-semibold"
              >
                {sheet.cta}
              </Link>
            </div>
          ))}
        </div>

        {liveProblems.length > 0 && (
          <section className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-neutral-500">
                Live Problem Bank ({totalLive}){solvedCount > 0 ? ` • ${solvedCount} Solved` : ''}
              </h2>
              <Link to="/dsa-ide" className="text-xs font-mono text-blue-500 hover:underline">
                Open DSA IDE →
              </Link>
            </div>
            {totalLive > 0 && (
              <div className="w-full h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.round((solvedCount / totalLive) * 100)}%` }}
                />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {liveProblems.slice(0, 8).map((p, idx) => {
                const pid = p.problemId || p.slug || p.id;
                const isSolved = solvedSet.has(pid);
                return (
                  <Link
                    key={p._id || pid || idx}
                    to={`/dsa-ide?problem=${encodeURIComponent(pid)}`}
                    className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary hover:border-blue-500 transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-semibold text-neutral-900 dark:text-white truncate flex items-center gap-1.5">
                      {isSolved && <i className="fas fa-check-circle text-emerald-500 text-[11px]" />}
                      <span className="truncate">{p.title || p.name}</span>
                    </span>
                    {p.difficulty && (
                      <span className="text-[11px] font-mono text-neutral-500 shrink-0">
                        {p.difficulty}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="py-8 border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary text-xs text-neutral-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>© 2026 TechPrep AI, Inc. All rights reserved.</div>
          <div className="flex space-x-4 font-mono text-[11px]">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Service</Link>
            <Link to="/dsa-sheets" className="text-neutral-900 dark:text-white font-bold underline">DSA Sheets</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
