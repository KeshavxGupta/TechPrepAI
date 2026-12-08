import React from 'react';

export default function AdminOverviewTab({
  telemetry,
  students,
  quizzes,
  quizResults,
  placements,
  placementStats,
  loading,
  onRefresh,
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Platform Overview &amp; Telemetry</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Live MongoDB metrics across users, quizzes, mock interviews, placements, DSA, and resumes.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <i className={`fas fa-sync-alt mr-1.5 ${loading ? 'fa-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {[
          {
            label: 'Total Students',
            val: telemetry?.users?.total ?? students.length,
            sub: `${telemetry?.users?.active ?? 0} active / ${telemetry?.users?.suspended ?? 0} suspended`,
            color: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Quizzes & Attempts',
            val: telemetry?.quizzes?.total ?? quizzes.length,
            sub: `${telemetry?.quizzes?.totalAttempts ?? quizResults.length} total attempts`,
            color: 'text-emerald-600 dark:text-emerald-400',
          },
          {
            label: 'Placement Drives',
            val: telemetry?.placements?.totalDrives ?? placements.length,
            sub: `${placementStats.open} active drives`,
            color: 'text-purple-600 dark:text-purple-400',
          },
          {
            label: 'DSA & Resumes',
            val: telemetry?.dsa?.totalProblems ?? 0,
            sub: `${telemetry?.resumes?.totalResumes ?? 0} saved resumes`,
            color: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Mock Interviews',
            val: telemetry?.interviews?.total ?? 0,
            sub: `${telemetry?.interviews?.totalAttempts ?? 0} student attempts`,
            color: 'text-indigo-600 dark:text-indigo-400',
          },
        ].map((c) => (
          <div key={c.label} className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">{c.label}</span>
            <div className={`text-3xl font-extrabold font-mono mt-2 ${c.color}`}>{c.val}</div>
            <p className="text-[11px] text-neutral-500 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3 text-xs">
          <h3 className="font-mono font-bold uppercase text-neutral-400">System Health</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-neutral-500">Status</span>
              <span className="font-mono text-emerald-500 font-bold">{telemetry?.system?.status || 'Optimal'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Database</span>
              <span className="font-mono">{telemetry?.system?.database || 'Connected'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Node</span>
              <span className="font-mono">{telemetry?.system?.nodeVersion || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Avg Student CGPA</span>
              <span className="font-mono font-bold">{telemetry?.users?.avgCgpa || '0.00'}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase text-neutral-400">
            Recent Quiz Results ({quizResults.length})
          </h3>
          <div className="overflow-x-auto max-h-64">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-mono">
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Quiz</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/50">
                {quizResults.slice(0, 10).map((r, i) => (
                  <tr key={r._id || i}>
                    <td className="py-2 pr-3 font-mono text-[11px]">{r.studentEmail || r.userEmail || 'Guest'}</td>
                    <td className="py-2 pr-3 font-semibold">{r.quizTitle}</td>
                    <td className="py-2 pr-3 font-mono">{r.percentage ?? r.scorePercent ?? 0}%</td>
                    <td className={`py-2 font-bold ${r.status === 'PASSED' ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {r.status}
                    </td>
                  </tr>
                ))}
                {quizResults.length === 0 && (
                  <tr>
                    <td colSpan="4" className="py-6 text-center text-neutral-500 font-mono">
                      No quiz attempts recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
