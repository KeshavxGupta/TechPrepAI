import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';
import AdminSidebar from '../../components/layout/AdminSidebar';

const DIFF_BADGE = {
  Easy: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  Medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  Hard: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
};

export default function AdminDsaPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [diffFilter, setDiffFilter] = useState('ALL');

  const [selectedProblem, setSelectedProblem] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newProblem, setNewProblem] = useState({
    title: '',
    problemId: '',
    difficulty: 'Easy',
    category: 'Arrays',
    description: '',
    constraintsText: '',
    starterCode: {
      javascript: 'function solution() {\n  // Write your solution here\n}',
      python: 'def solution():\n    pass',
      cpp: 'class Solution {\npublic:\n};',
      java: 'class Solution {\n}'
    },
    testCases: [{ input: '', expectedOutput: '', isHidden: false }]
  });

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
    } else if (user.role !== 'admin') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    let active = true;
    (async () => {
      setLoading(true);
      const res = await TechPrepAPI.getDsaProblems();
      if (!active) return;
      if (res.success && Array.isArray(res.problems)) {
        setProblems(res.problems);
      } else {
        showToast(res.message || 'Failed to load DSA problems', 'error');
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [user, showToast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return problems.filter((p) => {
      const matchSearch = !q || p.title?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q) || p.problemId?.toLowerCase().includes(q);
      const matchDiff = diffFilter === 'ALL' || p.difficulty === diffFilter;
      return matchSearch && matchDiff;
    });
  }, [problems, search, diffFilter]);

  if (!user || user.role !== 'admin') return null;

  const openInspector = async (problem) => {
    const id = problem.problemId || problem._id;
    setInspectLoading(true);
    setRunResult(null);
    setCustomInput('');
    setSelectedProblem(problem);

    const res = await TechPrepAPI.getDsaProblemById(id);
    const full = res.success && res.problem ? res.problem : problem;
    setSelectedProblem(full);
    const defaultLang = 'javascript';
    setLanguage(defaultLang);
    setCode(full.starterCode?.[defaultLang] || full.templates?.[defaultLang] || '');
    setInspectLoading(false);
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (selectedProblem) {
      setCode(selectedProblem.starterCode?.[nextLang] || selectedProblem.templates?.[nextLang] || '');
    }
  };

  const handleRunSolution = async () => {
    if (!selectedProblem) return;
    setRunning(true);
    setRunResult(null);
    const res = await TechPrepAPI.runDsaCode({
      problemId: selectedProblem.problemId || selectedProblem._id,
      problemTitle: selectedProblem.title,
      language,
      code,
      customInput: customInput.trim() ? customInput : undefined,
      testCases: selectedProblem.testCases || [],
      source: 'admin-studio',
    });
    setRunResult(res);
    setRunning(false);
    if (res.success) {
      showToast(res.status || 'Execution completed', 'success');
    } else {
      showToast(res.message || res.error || 'Execution failed', 'error');
    }
  };

  const handleCreateProblem = async (e) => {
    e.preventDefault();
    if (!newProblem.title.trim() || !newProblem.description.trim()) {
      showToast('Title and description are required', 'warning');
      return;
    }
    setCreating(true);
    try {
      const payload = {
        title: newProblem.title.trim(),
        problemId: newProblem.problemId.trim() || undefined,
        difficulty: newProblem.difficulty,
        category: newProblem.category.trim() || 'Arrays',
        description: newProblem.description,
        constraints: newProblem.constraintsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        starterCode: newProblem.starterCode,
        testCases: newProblem.testCases.filter((tc) => tc.input.trim() || tc.expectedOutput.trim())
      };
      const res = await TechPrepAPI.createDsaProblem(payload);
      if (res.success && res.problem) {
        setProblems((prev) => [res.problem, ...prev]);
        setShowCreateModal(false);
        setNewProblem({
          title: '',
          problemId: '',
          difficulty: 'Easy',
          category: 'Arrays',
          description: '',
          constraintsText: '',
          starterCode: {
            javascript: 'function solution() {\n  // Write your solution here\n}',
            python: 'def solution():\n    pass',
            cpp: 'class Solution {\npublic:\n};',
            java: 'class Solution {\n}'
          },
          testCases: [{ input: '', expectedOutput: '', isHidden: false }]
        });
        showToast('DSA problem created!', 'success');
      } else {
        showToast(res.message || 'Failed to create problem', 'error');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProblem = async (problemId) => {
    const res = await TechPrepAPI.deleteDsaProblem(problemId);
    if (res.success) {
      setProblems((prev) => prev.filter((p) => p.problemId !== problemId));
      showToast('Problem deleted', 'info');
    } else {
      showToast(res.message || 'Failed to delete problem', 'error');
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(problems, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `techprep_dsa_problems_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('DSA problems exported', 'success');
  };

  return (
    <div className="min-h-screen flex bg-surface-primary text-neutral-900 dark:text-neutral-100 bg-grid-pattern">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-surface-primary/90 subtle-glass border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800"
              aria-label="Open sidebar"
            >
              <i className="fas fa-bars" />
            </button>
            <span className="text-xs font-semibold text-neutral-500">DSA Problem Studio</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/dsa-ide"
              className="px-3 py-1.5 text-xs font-semibold rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Open Student IDE →
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs"
              aria-label="Toggle theme"
            >
              <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">DSA Problem Studio & Test Runner</h1>
              <p className="text-xs text-neutral-500 mt-1">
                Inspect backend-seeded coding problems, starter templates, test cases, and verify solutions via the compiler API.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-sm"
              >
                <i className="fas fa-plus" /> Add Problem
              </button>
              <button
                type="button"
                onClick={exportJson}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <i className="fas fa-download mr-1.5" />Export JSON
              </button>
            </div>
          </div>

          {/* Search & Difficulty Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search problem title, slug, or category..."
                className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs w-full sm:w-72 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value)}
                className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs focus:outline-none"
              >
                <option value="ALL">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <span className="text-xs font-mono text-neutral-500">{filtered.length} of {problems.length} problems</span>
          </div>

          {/* Problems Table */}
          <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-mono bg-surface-secondary">
                  <th className="py-3 px-4 font-semibold">PROBLEM</th>
                  <th className="py-3 px-4 font-semibold">DIFFICULTY</th>
                  <th className="py-3 px-4 font-semibold">CATEGORY</th>
                  <th className="py-3 px-4 font-semibold">TEST CASES</th>
                  <th className="py-3 px-4 font-semibold">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="text-center py-10 text-neutral-500 font-mono">Loading problems...</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-10 text-neutral-500 font-mono">No DSA problems match your filter.</td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <tr key={p._id || p.problemId} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-neutral-900 dark:text-white">{p.title}</div>
                        <div className="text-[10px] font-mono text-neutral-500">{p.problemId}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${DIFF_BADGE[p.difficulty] || DIFF_BADGE.Easy}`}>
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-neutral-600 dark:text-neutral-400">{p.category || 'General'}</td>
                      <td className="py-3 px-4 font-mono text-neutral-500">{p.testCases?.length || 0} cases</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openInspector(p)}
                            className="px-2.5 py-1 text-xs rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
                          >
                            Inspect & Test
                          </button>
                          <Link
                            to={`/dsa-ide?p=${encodeURIComponent(p.problemId || p.slug || '')}`}
                            className="px-2.5 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium"
                          >
                            IDE
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteProblem(p.problemId)}
                            className="px-2 py-1 text-xs rounded text-rose-500 hover:bg-rose-500/10"
                            title="Delete Problem"
                          >
                            <i className="fas fa-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>

      {/* Problem Inspector & Solution Runner Modal */}
      {selectedProblem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-5xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div>
                <h3 className="text-base font-extrabold">{selectedProblem.title}</h3>
                <span className="text-[11px] font-mono text-neutral-500">
                  {selectedProblem.problemId} • {selectedProblem.difficulty} • {selectedProblem.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProblem(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
                aria-label="Close modal"
              >
                <i className="fas fa-times" />
              </button>
            </div>

            {inspectLoading ? (
              <p className="text-xs font-mono text-neutral-500 py-8 text-center">Loading problem details...</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                {/* Left: Spec, Constraints, Test Cases */}
                <div className="space-y-4">
                  <div>
                    <h4 className="font-mono font-bold text-neutral-400 uppercase mb-1">Description</h4>
                    <p className="whitespace-pre-line text-neutral-700 dark:text-neutral-300 leading-relaxed bg-surface-secondary p-3 rounded-lg border border-neutral-200 dark:border-neutral-800">
                      {selectedProblem.description}
                    </p>
                  </div>

                  {selectedProblem.constraints?.length > 0 && (
                    <div>
                      <h4 className="font-mono font-bold text-neutral-400 uppercase mb-1">Constraints</h4>
                      <ul className="list-disc pl-5 space-y-1 font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
                        {selectedProblem.constraints.map((c, idx) => <li key={idx}>{c}</li>)}
                      </ul>
                    </div>
                  )}

                  <div>
                    <h4 className="font-mono font-bold text-neutral-400 uppercase mb-1">
                      Test Cases ({selectedProblem.testCases?.length || 0})
                    </h4>
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {(selectedProblem.testCases || []).map((tc, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800 font-mono text-[11px] space-y-1">
                          <div className="flex justify-between text-neutral-400">
                            <span>Case #{idx + 1}</span>
                            <span>{tc.isHidden ? 'Hidden' : 'Sample'}</span>
                          </div>
                          <div><span className="text-neutral-500">Input:</span> {tc.input}</div>
                          <div><span className="text-neutral-500">Expected:</span> {tc.expectedOutput}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Starter Code & Live Test Runner */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-mono font-bold text-neutral-400 uppercase">Test Solution</h4>
                    <select
                      value={language}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      className="p-1.5 rounded border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs font-mono"
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python 3</option>
                      <option value="cpp">C++</option>
                      <option value="java">Java</option>
                    </select>
                  </div>

                  <textarea
                    rows="10"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />

                  <div>
                    <label className="block font-semibold text-neutral-500 mb-1">Custom Input (optional)</label>
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Leave empty to run against problem test cases"
                      className="w-full p-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono text-[11px]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={running}
                    onClick={handleRunSolution}
                    className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold transition-colors"
                  >
                    {running ? 'Executing...' : 'Run Solution via Compiler'}
                  </button>

                  {runResult && (
                    <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-2 font-mono text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className={runResult.success ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                          {runResult.status || (runResult.success ? 'Accepted' : 'Failed')}
                        </span>
                        <span className="text-neutral-500">
                          {runResult.passedCases ?? 0}/{runResult.totalCases ?? 0} passed • {runResult.runtime || '0 ms'}
                        </span>
                      </div>
                      {runResult.error && <div className="text-rose-400 whitespace-pre-wrap">{runResult.error}</div>}
                      {runResult.output !== undefined && !runResult.testResults && (
                        <div className="text-neutral-300 whitespace-pre-wrap">Output: {runResult.output}</div>
                      )}
                      {Array.isArray(runResult.testResults) && runResult.testResults.map((tr) => (
                        <div key={tr.testCaseIndex} className="p-2 rounded bg-surface-primary border border-neutral-200 dark:border-neutral-800">
                          <span className={tr.status === 'Passed' ? 'text-emerald-500' : 'text-rose-500'}>
                            Case #{tr.testCaseIndex}: {tr.status}
                          </span>
                          <div className="text-neutral-500">Expected: {tr.expectedOutput} | Actual: {tr.actualOutput}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Create DSA Problem Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleCreateProblem}
            className="w-full max-w-2xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">Add New DSA Problem</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-neutral-500 hover:text-neutral-300">
                <i className="fas fa-times" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-neutral-500 mb-1">Title *</label>
                <input
                  required
                  placeholder="e.g. Valid Parentheses"
                  value={newProblem.title}
                  onChange={(e) => setNewProblem((p) => ({ ...p, title: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold text-neutral-500 mb-1">Slug / Problem ID (optional)</label>
                <input
                  placeholder="auto-generated from title"
                  value={newProblem.problemId}
                  onChange={(e) => setNewProblem((p) => ({ ...p, problemId: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-neutral-500 mb-1">Difficulty</label>
                <select
                  value={newProblem.difficulty}
                  onChange={(e) => setNewProblem((p) => ({ ...p, difficulty: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-neutral-500 mb-1">Category</label>
                <input
                  placeholder="e.g. Stack, Trees, DP"
                  value={newProblem.category}
                  onChange={(e) => setNewProblem((p) => ({ ...p, category: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-neutral-500 mb-1">Description *</label>
              <textarea
                required
                rows={3}
                placeholder="Problem statement..."
                value={newProblem.description}
                onChange={(e) => setNewProblem((p) => ({ ...p, description: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              />
            </div>

            <div>
              <label className="block font-semibold text-neutral-500 mb-1">Constraints (one per line)</label>
              <textarea
                rows={2}
                placeholder="1 <= n <= 10^5"
                value={newProblem.constraintsText}
                onChange={(e) => setNewProblem((p) => ({ ...p, constraintsText: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-neutral-500 mb-1">JavaScript Starter Code</label>
              <textarea
                rows={3}
                value={newProblem.starterCode.javascript}
                onChange={(e) =>
                  setNewProblem((p) => ({ ...p, starterCode: { ...p.starterCode, javascript: e.target.value } }))
                }
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono text-[11px]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-neutral-500">Test Cases</label>
                <button
                  type="button"
                  onClick={() =>
                    setNewProblem((p) => ({
                      ...p,
                      testCases: [...p.testCases, { input: '', expectedOutput: '', isHidden: false }]
                    }))
                  }
                  className="px-2.5 py-1 rounded bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold"
                >
                  + Add Case
                </button>
              </div>
              {newProblem.testCases.map((tc, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    placeholder="Input (e.g. [2,7,11,15]\n9)"
                    value={tc.input}
                    onChange={(e) =>
                      setNewProblem((p) => ({
                        ...p,
                        testCases: p.testCases.map((item, i) => (i === idx ? { ...item, input: e.target.value } : item))
                      }))
                    }
                    className="sm:col-span-5 p-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono text-[11px]"
                  />
                  <input
                    placeholder="Expected Output"
                    value={tc.expectedOutput}
                    onChange={(e) =>
                      setNewProblem((p) => ({
                        ...p,
                        testCases: p.testCases.map((item, i) =>
                          i === idx ? { ...item, expectedOutput: e.target.value } : item
                        )
                      }))
                    }
                    className="sm:col-span-5 p-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setNewProblem((p) => ({ ...p, testCases: p.testCases.filter((_, i) => i !== idx) }))
                    }
                    className="sm:col-span-2 text-rose-500 font-semibold py-2"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold"
              >
                {creating ? 'Creating...' : 'Create Problem'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
