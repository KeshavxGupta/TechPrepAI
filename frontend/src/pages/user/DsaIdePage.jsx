import React, { useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { attachModelDiagnostics, registerMonacoLanguages } from '../../utils/monacoCompletions';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const DEFAULT_TEMPLATES = {
  javascript: 'function solution() {\n  // Write your solution here\n}\n',
  python: 'def solution():\n    # Write your solution here\n    pass\n',
  cpp: 'class Solution {\npublic:\n    // Write your solution here\n};\n',
  java: 'class Solution {\n    // Write your solution here\n}\n'
};

const SEED_PROBLEMS = [
  {
    id: 'p_two_sum',
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    category: 'Arrays & Hashing',
    acceptanceRate: '49.2%',
    companyTags: ['Google', 'Amazon', 'Meta'],
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    examples: [{ input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' }],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9'],
    hints: ['Use a Hash Map to store seen numbers and their indices.'],
    templates: {
      javascript: 'function twoSum(nums, target) {\n  // Write your solution here\n}',
      python: 'def twoSum(nums: list[int], target: int) -> list[int]:\n    pass',
      cpp: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        return {};\n    }\n};',
      java: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        return new int[]{};\n    }\n}'
    },
    editorial: { approach: 'Single pass hash map lookup for target - nums[i].', timeComplexity: 'O(N)', spaceComplexity: 'O(N)' },
    testCases: [
      { input: '[2,7,11,15]\n9', expectedOutput: '[0,1]', isSample: true },
      { input: '[3,2,4]\n6', expectedOutput: '[1,2]', isSample: true }
    ]
  }
];

function getDiffBadge(diff) {
  if (diff === 'Easy') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
  if (diff === 'Medium') return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
  return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
}

function highlightCode(src) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tokenRe = /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:function|const|let|var|return|if|else|for|while|class|def|import|from|public|private|static|void|int|bool|string|vector|auto|true|false|null|None|True|False|new|this|self|async|await)\b|\b\d+(?:\.\d+)?\b)/gm;
  let out = '';
  let last = 0;
  let m;
  while ((m = tokenRe.exec(src)) !== null) {
    if (m.index > last) out += esc(src.slice(last, m.index));
    const tok = m[0];
    let cls = 'text-amber-300';
    if (tok.startsWith('//') || tok.startsWith('#')) cls = 'text-neutral-500 italic';
    else if (tok.startsWith('"') || tok.startsWith("'")) cls = 'text-emerald-400';
    else if (/^\d/.test(tok)) cls = 'text-cyan-300';
    else cls = 'text-violet-400 font-semibold';
    out += `<span class="${cls}">${esc(tok)}</span>`;
    last = tokenRe.lastIndex;
  }
  if (last < src.length) out += esc(src.slice(last));
  return out + '\n';
}

const EXPLORER_PAGE_SIZE = 25;

export default function DsaIdePage({ embedded = false }) {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { pathname, search, navigate } = useRouter();
  const { showToast } = useToast();

  const [problems, setProblems] = useState([]);
  const [activeProblem, setActiveProblem] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [leftTab, setLeftTab] = useState('description');
  const [subFilter, setSubFilter] = useState('all');
  const [submissions, setSubmissions] = useState([]);

  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [showTerminal, setShowTerminal] = useState(false);
  const [execResult, setExecResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showExplorer, setShowExplorer] = useState(false);
  const [mobilePane, setMobilePane] = useState('problem'); // 'problem' | 'editor'
  const [explorerSearch, setExplorerSearch] = useState('');
  const [explorerDiff, setExplorerDiff] = useState('ALL');
  const [explorerCat, setExplorerCat] = useState('ALL');
  const [explorerPage, setExplorerPage] = useState(1);
  const [showResetModal, setShowResetModal] = useState(false);

  const draftTimerRef = useRef(null);
  const runRef = useRef(null);
  const submitRef = useRef(null);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  const selectProblem = (prob, replace = false) => {
    if (!prob) return;
    setActiveProblem(prob);
    const pid = prob.slug || prob.id;
    if (pid && (pathname === '/dsa-ide' || pathname.startsWith('/dsa-ide/'))) {
      const target = `/dsa-ide/${encodeURIComponent(pid)}`;
      if (pathname !== target) navigate(target, { replace });
    }
    document.title = `${prob.title} - TechPrep AI DSA IDE`;
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    TechPrepAPI.getDsaProblems().then((res) => {
      if (cancelled) return;
      const list =
        res?.success && Array.isArray(res.problems) && res.problems.length > 0
          ? res.problems.map((p) => ({
              ...p,
              id: p.problemId || p.id || p._id,
              slug: p.slug || p.problemId || p.id
            }))
          : SEED_PROBLEMS;
      setProblems(list);

      const pathSlug = pathname.startsWith('/dsa-ide/') ? decodeURIComponent(pathname.slice('/dsa-ide/'.length)) : '';
      const qParams = new URLSearchParams(search);
      const slugParam = pathSlug || qParams.get('problem') || qParams.get('p') || '';
      const initial = list.find((p) => p.slug === slugParam || p.id === slugParam) || list[0];
      selectProblem(initial, true);
    });

    TechPrepAPI.getUserDsaSubmissions(user.email, { source: 'ide' }).then((res) => {
      if (!cancelled && res?.success && Array.isArray(res.submissions)) {
        setSubmissions(res.submissions);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Sync active problem when browser history (Back/Forward) or URL changes
  useEffect(() => {
    if (problems.length === 0) return;
    const pathSlug = pathname.startsWith('/dsa-ide/') ? decodeURIComponent(pathname.slice('/dsa-ide/'.length)) : '';
    const qParams = new URLSearchParams(search);
    const slugParam = pathSlug || qParams.get('problem') || qParams.get('p') || '';
    if (!slugParam) return;
    const match = problems.find((p) => p.slug === slugParam || p.id === slugParam);
    if (match && match.id !== activeProblem?.id) {
      setActiveProblem(match);
      document.title = `${match.title} - TechPrep AI DSA IDE`;
    }
  }, [pathname, search, problems]);

  useEffect(() => {
    if (!activeProblem) return;
    let cancelled = false;
    const pid = activeProblem.slug || activeProblem.id;
    const draftKey = `techprep_dsa_draft_${pid}_${language}`;
    let hasLocal = false;
    try {
      const saved = sessionStorage.getItem(draftKey);
      if (saved !== null) {
        setCode(saved);
        hasLocal = true;
      }
    } catch {}

    if (!hasLocal) {
      const starter =
        activeProblem.starterCode?.[language] ||
        activeProblem.templates?.[language] ||
        (language === 'javascript' && activeProblem.boilerplateCode) ||
        DEFAULT_TEMPLATES[language];
      setCode(starter);

      if (user?.email) {
        TechPrepAPI.getDsaDraft(pid, language, user.email)
          .then((res) => {
            if (!cancelled && res?.draft?.code) {
              setCode(res.draft.code);
              try {
                sessionStorage.setItem(draftKey, res.draft.code);
              } catch {}
            }
          })
          .catch(() => {});
      }
    }

    return () => {
      cancelled = true;
    };
  }, [activeProblem, language, user?.email]);

  const handleCodeChange = (nextCode) => {
    setCode(nextCode);
    if (!activeProblem) return;
    const pid = activeProblem.slug || activeProblem.id;
    try {
      sessionStorage.setItem(`techprep_dsa_draft_${pid}_${language}`, nextCode);
    } catch {}
    if (user?.email) {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      draftTimerRef.current = setTimeout(() => {
        TechPrepAPI.saveDsaDraft(pid, language, nextCode, user.email).catch(() => {});
      }, 1200);
    }
  };

  const solvedSet = useMemo(() => {
    const s = new Set();
    submissions.forEach((sub) => {
      if (sub.status === 'Accepted') s.add(sub.problemId);
    });
    return s;
  }, [submissions]);

  const solvedCounts = useMemo(() => {
    let easy = 0;
    let med = 0;
    let hard = 0;
    problems.forEach((p) => {
      if (solvedSet.has(p.slug) || solvedSet.has(p.id)) {
        if (p.difficulty === 'Easy') easy++;
        else if (p.difficulty === 'Medium') med++;
        else hard++;
      }
    });
    return { easy, med, hard };
  }, [problems, solvedSet]);

  if (!user) return null;

  const refreshSubmissions = async () => {
    const res = await TechPrepAPI.getUserDsaSubmissions(user.email, { source: 'ide' });
    if (res?.success && Array.isArray(res.submissions)) {
      setSubmissions(res.submissions);
    }
  };

  const handleRun = async () => {
    if (!activeProblem || running || submitting) return;
    setRunning(true);
    setShowTerminal(true);
    try {
      const allCases = activeProblem.testCases || [];
      const sampleCases = allCases.filter((tc) => !tc.isHidden);
      const res = await TechPrepAPI.runDsaCode({
        problemId: activeProblem.slug || activeProblem.id,
        problemTitle: activeProblem.title,
        studentEmail: user.email,
        language,
        code,
        customInput: showCustomInput ? customInput : undefined,
        testCases: sampleCases.length > 0 ? sampleCases : allCases.slice(0, 2),
        source: 'ide'
      });
      if (res?.success) {
        setExecResult(res.result || res);
        if (res.submission) setSubmissions((prev) => [res.submission, ...prev]);
      } else {
        setExecResult({ status: 'Error', error: res?.message || 'Execution failed' });
      }
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeProblem || running || submitting) return;
    setSubmitting(true);
    setShowTerminal(true);
    try {
      const res = await TechPrepAPI.submitDsaSolution({
        problemId: activeProblem.slug || activeProblem.id,
        problemTitle: activeProblem.title,
        studentEmail: user.email,
        language,
        code,
        source: 'ide'
      });
      const evaluation = res?.evaluation || res?.result || res;
      setExecResult(evaluation);
      if (res?.submission) {
        setSubmissions((prev) => [res.submission, ...prev]);
      } else {
        refreshSubmissions();
      }
      if (evaluation?.status === 'Accepted') {
        showToast('Accepted! All test cases passed.', 'success');
      } else {
        showToast(evaluation?.status || 'Submission evaluated', 'warning');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const problemSubs = submissions.filter((s) => {
    if (!activeProblem) return false;
    const matchProb = s.problemId === activeProblem.slug || s.problemId === activeProblem.id;
    const matchFilter = subFilter === 'all' || s.actionType === subFilter;
    return matchProb && matchFilter;
  });

  const categories = useMemo(() => {
    const s = new Set(problems.map((p) => p.category).filter(Boolean));
    return ['ALL', ...Array.from(s).sort()];
  }, [problems]);

  const activeIdx = problems.findIndex((p) => p.id === activeProblem?.id);
  const goPrev = () => {
    if (activeIdx > 0) selectProblem(problems[activeIdx - 1]);
  };
  const goNext = () => {
    if (activeIdx >= 0 && activeIdx < problems.length - 1) selectProblem(problems[activeIdx + 1]);
  };

  const filteredExplorer = problems.filter((p) => {
    const q = explorerSearch.trim().toLowerCase();
    const matchText =
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      (p.companyTags || []).some((t) => t.toLowerCase().includes(q));
    const matchDiff = explorerDiff === 'ALL' || p.difficulty === explorerDiff;
    const matchCat = explorerCat === 'ALL' || p.category === explorerCat;
    return matchText && matchDiff && matchCat;
  });

  const totalExplorerPages = Math.max(1, Math.ceil(filteredExplorer.length / EXPLORER_PAGE_SIZE));
  const safeExplorerPage = Math.min(explorerPage, totalExplorerPages);
  const pagedExplorer = filteredExplorer.slice(
    (safeExplorerPage - 1) * EXPLORER_PAGE_SIZE,
    safeExplorerPage * EXPLORER_PAGE_SIZE
  );

  const lineCount = Math.max(1, code.split('\n').length);

  return (
    <div className={`bg-surface-primary text-neutral-900 dark:text-neutral-100 flex flex-col antialiased ${embedded ? 'flex-1 min-h-0' : 'min-h-screen'}`}>
      <header className="min-h-[3.5rem] py-2 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary/95 subtle-glass px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {!embedded && (
            <Link to="/" className="flex items-center gap-2 select-none shrink-0">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0D1520] border border-[#00FFC2]/30 shadow-sm">
                <i className="fas fa-shield-halved text-[#00FFC2] text-xs" />
              </div>
              <span className="font-bold text-sm hidden sm:inline">
                TechPrep <span className="text-[#00FFC2]">AI</span>
              </span>
            </Link>
          )}

          <div className={`flex items-center gap-2 min-w-0 ${!embedded ? 'pl-3 border-l border-neutral-200 dark:border-neutral-800' : ''}`}>
            <button
              onClick={() => setShowExplorer(true)}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs shrink-0"
            >
              <i className="fas fa-list-ul text-blue-500" />
              <span>Problem List</span>
            </button>

            <div className="relative min-w-0">
              <select
                value={activeProblem?.id || ''}
                onChange={(e) => {
                  const found = problems.find((p) => p.id === e.target.value);
                  if (found) selectProblem(found);
                }}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:border-neutral-300 dark:hover:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-xs font-semibold max-w-[180px] sm:max-w-[240px] truncate transition-colors"
              >
                {problems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.difficulty})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                disabled={activeIdx <= 0}
                title="Previous Problem"
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 text-xs transition-colors"
              >
                <i className="fas fa-chevron-left text-[10px]" />
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={activeIdx < 0 || activeIdx >= problems.length - 1}
                title="Next Problem"
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 text-xs transition-colors"
              >
                <i className="fas fa-chevron-right text-[10px]" />
              </button>
            </div>

            {activeProblem && (
              <span className={`hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border shrink-0 ${getDiffBadge(activeProblem.difficulty)}`}>
                {activeProblem.difficulty}
              </span>
            )}
          </div>
        </div>

        <div className="hidden md:flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-neutral-500 mr-1 font-sans font-medium">Solved:</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {solvedCounts.easy} Easy
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            {solvedCounts.med} Medium
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            {solvedCounts.hard} Hard
          </span>
        </div>

        {!embedded && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleTheme}
              className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs flex items-center justify-center transition-colors"
              title="Toggle Theme"
            >
              <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
            </button>
            <Link
              to={user?.role === 'admin' ? '/admin/dsa' : '/dashboard'}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              {user?.role === 'admin' ? 'Admin Studio' : 'Dashboard'}
            </Link>
          </div>
        )}
      </header>

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden grid grid-cols-2 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-xs font-semibold shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('problem')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            mobilePane === 'problem' ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-surface-primary/50' : 'border-transparent text-neutral-500'
          }`}
        >
          <i className="fas fa-file-lines text-[11px]" />
          <span>Problem</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('editor')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            mobilePane === 'editor' ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-surface-primary/50' : 'border-transparent text-neutral-500'
          }`}
        >
          <i className="fas fa-code text-[11px]" />
          <span>Code &amp; Run</span>
        </button>
      </div>

      <div className={`flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 lg:overflow-hidden ${embedded ? 'lg:h-[calc(100vh-7.25rem)]' : 'lg:h-[calc(100vh-3.5rem)]'}`}>
        {/* Left Panel */}
        <div className={`lg:col-span-5 flex-col border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-800 bg-surface-elevated overflow-hidden lg:h-full ${mobilePane === 'problem' ? 'flex min-h-[65vh] lg:min-h-0' : 'hidden lg:flex'}`}>
          <div className="flex items-center gap-1 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary px-3 py-2 shrink-0">
            {[
              { id: 'description', label: 'Description', icon: 'fa-file-lines' },
              { id: 'editorial', label: 'Editorial', icon: 'fa-lightbulb' },
              { id: 'submissions', label: 'Submissions', icon: 'fa-clock-rotate-left' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setLeftTab(t.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-all ${
                  leftTab === t.id
                    ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/25 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60'
                }`}
              >
                <i className={`fas ${t.icon} text-[11px]`} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 p-5 overflow-y-auto text-left">
            {activeProblem && leftTab === 'description' && (
              <div className="space-y-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h1 className="text-xl font-extrabold tracking-tight">{activeProblem.title}</h1>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-surface-secondary border border-neutral-200 dark:border-neutral-800 text-neutral-500">
                      Acceptance: <strong className="text-neutral-800 dark:text-neutral-200">{activeProblem.acceptanceRate || '50%'}</strong>
                    </span>
                  </div>
                  {(activeProblem.companyTags || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeProblem.companyTags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-surface-secondary border border-neutral-200 dark:border-neutral-700/80 text-neutral-600 dark:text-neutral-300"
                        >
                          <i className="fas fa-building text-[9px] text-neutral-400" />
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="text-[13px] text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                  {activeProblem.description}
                </div>

                {(activeProblem.examples || []).length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-[11px] font-bold font-mono text-neutral-500 uppercase tracking-wider">Sample Testcases</h3>
                    {activeProblem.examples.map((ex, i) => (
                      <div key={i} className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-xs space-y-2">
                        <div className="font-mono font-bold text-[11px] text-neutral-500">Example {i + 1}</div>
                        <div className="space-y-1.5 font-mono text-[11px]">
                          <div className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-900/80 border border-neutral-200/70 dark:border-neutral-800 overflow-x-auto">
                            <span className="text-neutral-500 mr-2">Input:</span>
                            <code className="text-blue-600 dark:text-blue-400">{ex.input}</code>
                          </div>
                          <div className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-900/80 border border-neutral-200/70 dark:border-neutral-800 overflow-x-auto">
                            <span className="text-neutral-500 mr-2">Output:</span>
                            <code className="text-emerald-600 dark:text-emerald-400 font-semibold">{ex.output}</code>
                          </div>
                        </div>
                        {ex.explanation && (
                          <div className="text-[11px] text-neutral-500 leading-relaxed pt-0.5">
                            <strong className="font-semibold text-neutral-600 dark:text-neutral-400">Explanation:</strong> {ex.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {(activeProblem.constraints || []).length > 0 && (
                  <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-2">
                    <h3 className="text-[11px] font-bold font-mono text-neutral-500 uppercase tracking-wider">Constraints</h3>
                    <ul className="space-y-1.5 font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                      {activeProblem.constraints.map((c, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-blue-500 mt-0.5">•</span>
                          <code className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-900/80 border border-neutral-200/70 dark:border-neutral-800">{c}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(activeProblem.hints || []).length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-[11px] font-bold font-mono text-neutral-500 uppercase tracking-wider">Hints</h3>
                    {activeProblem.hints.map((h, i) => (
                      <details key={i} className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-xs group">
                        <summary className="font-bold cursor-pointer font-mono flex items-center gap-2 text-neutral-700 dark:text-neutral-200">
                          <i className="fas fa-lightbulb text-amber-500 text-[11px]" />
                          Hint {i + 1}
                        </summary>
                        <p className="mt-2.5 text-neutral-500 dark:text-neutral-400 text-[11px] leading-relaxed">{h}</p>
                      </details>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeProblem && leftTab === 'editorial' && (
              <div className="space-y-4">
                <h2 className="text-sm font-bold font-mono flex items-center gap-2">
                  <i className="fas fa-book-open text-blue-500" />
                  Official Editorial & Walkthrough
                </h2>
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-xs leading-relaxed">
                  {activeProblem.editorial?.approach || 'No editorial posted yet.'}
                </div>
                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
                    <span className="text-neutral-500 text-[10px] uppercase block mb-1">TIME COMPLEXITY</span>
                    <span className="font-bold text-blue-500 text-sm">{activeProblem.editorial?.timeComplexity || 'O(N)'}</span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
                    <span className="text-neutral-500 text-[10px] uppercase block mb-1">SPACE COMPLEXITY</span>
                    <span className="font-bold text-emerald-500 text-sm">{activeProblem.editorial?.spaceComplexity || 'O(1)'}</span>
                  </div>
                </div>
              </div>
            )}

            {activeProblem && leftTab === 'submissions' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2.5 border-b border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-1.5">
                    {['all', 'run', 'submit'].map((f) => (
                      <button
                        key={f}
                        onClick={() => setSubFilter(f)}
                        className={`px-2.5 py-1 rounded-full text-xs font-mono capitalize transition-colors ${
                          subFilter === f
                            ? 'bg-blue-600 text-white font-bold shadow-xs'
                            : 'bg-surface-secondary border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                        }`}
                      >
                        {f === 'all' ? 'All' : `${f}s`}
                      </button>
                    ))}
                  </div>
                  <button onClick={refreshSubmissions} className="text-xs font-mono text-blue-500 hover:text-blue-400 flex items-center gap-1">
                    <i className="fas fa-rotate" />
                    <span>Refresh</span>
                  </button>
                </div>

                {problemSubs.length === 0 ? (
                  <div className="text-center py-10 text-neutral-500 font-mono text-xs border border-dashed border-neutral-300 dark:border-neutral-800 rounded-xl">
                    No attempts recorded yet for this problem.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {problemSubs.map((s, idx) => {
                      const accepted = s.status === 'Accepted';
                      return (
                        <div
                          key={s._id || idx}
                          className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold font-mono border ${
                                  accepted
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                }`}
                              >
                                <i className={`fas ${accepted ? 'fa-check-circle' : 'fa-times-circle'} text-[10px]`} />
                                {s.status}
                              </span>
                              <span className="text-[10px] font-mono text-neutral-500 uppercase">{s.language} • {s.actionType}</span>
                            </div>
                            <div className="text-[10px] text-neutral-500 font-mono mt-1">
                              {s.runtime || `${s.runtimeMs || 0} ms`} • {new Date(s.createdAt || s.timestamp || Date.now()).toLocaleString()}
                            </div>
                          </div>
                          {s.code && (
                            <button
                              onClick={() => {
                                setLanguage(s.language || 'javascript');
                                setCode(s.code);
                                showToast('Loaded submission into editor', 'info');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600/20 font-mono text-[11px] font-semibold shrink-0 transition-colors"
                            >
                              Load
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Editor & Terminal */}
        <div className={`lg:col-span-7 flex-col bg-surface-primary overflow-hidden lg:h-full ${mobilePane === 'editor' ? 'flex min-h-[75vh] lg:min-h-0' : 'hidden lg:flex'}`}>
          <div className="min-h-[2.75rem] py-1.5 px-3 sm:px-4 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-neutral-500 font-semibold flex items-center gap-1.5">
                <i className="fas fa-code text-blue-500" />
                <span className="hidden sm:inline">Language</span>
              </span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-primary hover:border-neutral-300 dark:hover:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-xs font-semibold transition-colors"
              >
                <option value="javascript">JavaScript (Node.js)</option>
                <option value="python">Python 3</option>
                <option value="cpp">C++ 20</option>
                <option value="java">Java 21</option>
              </select>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-end">
              <button
                onClick={() => setShowCustomInput((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                  showCustomInput
                    ? 'border-blue-500/50 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold'
                    : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                <i className="fas fa-terminal text-[10px]" />
                <span>Custom Input</span>
              </button>
              <button
                onClick={() => setShowResetModal(true)}
                className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-[11px] font-mono flex items-center gap-1.5 transition-colors"
              >
                <i className="fas fa-rotate-left text-[10px]" />
                <span>Reset</span>
              </button>
              <button
                onClick={handleRun}
                disabled={running || submitting}
                className="px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-white font-semibold text-[11px] flex items-center gap-1.5 shadow-sm transition-all"
              >
                <i className={`fas ${running ? 'fa-spinner fa-spin' : 'fa-play'} text-[10px]`} />
                <span>{running ? 'Running...' : 'Run Code'}</span>
              </button>
              <button
                onClick={handleSubmit}
                disabled={running || submitting}
                className="px-3.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-sm shadow-emerald-600/20 transition-all"
              >
                <i className={`fas ${submitting ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-[10px]`} />
                <span>{submitting ? 'Submitting...' : 'Submit Code'}</span>
              </button>
            </div>
          </div>

          {showCustomInput && (
            <div className="border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary p-3">
              <label className="text-[11px] font-mono font-bold text-neutral-500 uppercase block mb-1.5">
                Custom Stdin Input
              </label>
              <textarea
                rows={3}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={'[2,7,11,15]\n9'}
                className="w-full p-2.5 bg-neutral-900 text-neutral-100 font-mono text-xs rounded-lg border border-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
              />
            </div>
          )}

          <div className="flex-1 overflow-hidden relative bg-surface-primary">
            {((runRef.current = handleRun), (submitRef.current = handleSubmit), null)}
            <Editor
              height="100%"
              path={`file:///${activeProblem?.slug || activeProblem?.id || 'solution'}.${language === 'python' ? 'py' : language === 'javascript' ? 'js' : language}`}
              language={language === 'cpp' ? 'cpp' : language}
              theme={isDark ? 'vs-dark' : 'light'}
              value={code}
              beforeMount={registerMonacoLanguages}
              onChange={(val) => handleCodeChange(val ?? '')}
              onMount={(editor, monaco) => {
                attachModelDiagnostics(editor, monaco);
                editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
                  runRef.current?.();
                });
                editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
                  submitRef.current?.();
                });
              }}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                lineHeight: 22,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: language === 'python' ? 4 : 2,
                insertSpaces: true,
                wordWrap: 'on',
                padding: { top: 12 },
                quickSuggestions: { other: true, comments: false, strings: false },
                suggestOnTriggerCharacters: true,
                snippetSuggestions: 'inline',
                wordBasedSuggestions: 'currentDocument',
                parameterHints: { enabled: true },
                tabCompletion: 'on',
              }}
            />
          </div>

          {showTerminal && (
            <div className="border-t border-neutral-200 dark:border-neutral-800 bg-surface-elevated max-h-64 overflow-y-auto p-4 text-xs text-left space-y-3">
              {!execResult ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500">
                    <span>Sample Test Cases • Click Run Code or press Ctrl+Enter</span>
                  </div>
                  {(activeProblem?.testCases || []).filter((tc) => !tc.isHidden).length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(activeProblem?.testCases || [])
                        .filter((tc) => !tc.isHidden)
                        .map((tc, i) => (
                          <div key={i} className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary font-mono text-[11px] space-y-1">
                            <div className="font-bold text-neutral-700 dark:text-neutral-200">Case {i + 1}</div>
                            <div className="text-neutral-500 truncate">In: <span className="text-neutral-700 dark:text-neutral-300">{tc.input}</span></div>
                            <div className="text-neutral-500 truncate">Exp: <span className="text-emerald-600 dark:text-emerald-400">{tc.expectedOutput}</span></div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-neutral-500">Console ready. Run or submit your solution to inspect output.</div>
                  )}
                </div>
              ) : (
                <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold font-mono text-xs border ${
                      execResult.status === 'Accepted'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                    }`}
                  >
                    <i className={`fas ${execResult.status === 'Accepted' ? 'fa-check-circle' : 'fa-circle-exclamation'}`} />
                    {execResult.status || 'Executed'}
                  </span>
                  {execResult.runtimePercentile && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      Beats {execResult.runtimePercentile}%
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-neutral-500">
                  {execResult.runtime || `${execResult.runtimeMs || 0} ms`} • {execResult.memory || `${execResult.memoryMb || '40.0'} MB`}
                </span>
              </div>
              {execResult.error && (
                <pre className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 font-mono text-[11px] overflow-x-auto">
                  {execResult.error}
                </pre>
              )}
              {execResult.output !== undefined && (
                <pre className="p-3 rounded-xl bg-surface-secondary border border-neutral-200 dark:border-neutral-800 font-mono text-[11px] overflow-x-auto">
                  {execResult.output}
                </pre>
              )}
              {Array.isArray(execResult.testResults) && execResult.testResults.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {execResult.testResults.map((tc, i) => {
                    const passed = tc.status === 'Passed';
                    return (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border bg-surface-secondary font-mono text-[11px] space-y-1 ${
                          passed ? 'border-emerald-500/25' : 'border-rose-500/25'
                        }`}
                      >
                        <div className="flex justify-between items-center font-bold mb-1">
                          <span>Case {tc.testCaseIndex || i + 1}</span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] ${
                              passed ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                            }`}
                          >
                            <i className={`fas ${passed ? 'fa-check' : 'fa-xmark'}`} />
                            {tc.status}
                          </span>
                        </div>
                        <div className="text-neutral-500 truncate">In: <span className="text-neutral-700 dark:text-neutral-300">{tc.input}</span></div>
                        <div className="text-neutral-500 truncate">Exp: <span className="text-emerald-600 dark:text-emerald-400">{tc.expectedOutput}</span></div>
                        <div className="text-neutral-500 truncate">Out: <span className="text-neutral-800 dark:text-neutral-200">{tc.actualOutput}</span></div>
                      </div>
                    );
                  })}
                </div>
              )}
                </>
              )}
            </div>
          )}

          <div className="h-10 px-4 border-t border-neutral-200 dark:border-neutral-800 bg-surface-primary flex items-center justify-between shrink-0">
            <button
              onClick={() => setShowTerminal((v) => !v)}
              className="text-xs font-mono text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <i className={`fas fa-chevron-${showTerminal ? 'down' : 'up'} text-[10px]`} />
              <span>Console & Test Results</span>
            </button>
            <span className="text-[11px] font-mono text-neutral-400 hidden sm:inline">
              Ctrl+Enter Run • Ctrl+Shift+Enter Submit
            </span>
          </div>
        </div>
      </div>

      {showExplorer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-4xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 text-left space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">Explore DSA Coding Problems</h3>
              <button onClick={() => setShowExplorer(false)} className="text-neutral-500 hover:text-neutral-300">
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <input
                type="text"
                value={explorerSearch}
                onChange={(e) => { setExplorerSearch(e.target.value); setExplorerPage(1); }}
                placeholder="Search title, category, or company..."
                className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs w-full sm:flex-1"
              />
              <div className="flex gap-2">
                <select
                  value={explorerCat}
                  onChange={(e) => { setExplorerCat(e.target.value); setExplorerPage(1); }}
                  className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
                <select
                  value={explorerDiff}
                  onChange={(e) => { setExplorerDiff(e.target.value); setExplorerPage(1); }}
                  className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs"
                >
                  <option value="ALL">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-mono bg-surface-secondary">
                  <th className="py-2 px-3">STATUS</th>
                  <th className="py-2 px-3">TITLE & CATEGORY</th>
                  <th className="py-2 px-3">DIFFICULTY</th>
                  <th className="py-2 px-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {pagedExplorer.map((p) => {
                  const isSolved = solvedSet.has(p.slug) || solvedSet.has(p.id);
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3 font-mono">{isSolved ? '✅' : '○'}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold">{p.title}</div>
                        <div className="text-[10px] text-neutral-500">{p.category}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${getDiffBadge(p.difficulty)}`}>
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => {
                            selectProblem(p);
                            setShowExplorer(false);
                          }}
                          className="px-3 py-1 rounded bg-blue-600 text-white font-semibold"
                        >
                          Solve
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-neutral-800 text-xs">
              <span className="font-mono text-neutral-500">
                Showing {(safeExplorerPage - 1) * EXPLORER_PAGE_SIZE + (pagedExplorer.length ? 1 : 0)}–
                {(safeExplorerPage - 1) * EXPLORER_PAGE_SIZE + pagedExplorer.length} of {filteredExplorer.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeExplorerPage <= 1}
                  onClick={() => setExplorerPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 disabled:opacity-40 font-semibold"
                >
                  Prev
                </button>
                <span className="font-mono">
                  {safeExplorerPage} / {totalExplorerPages}
                </span>
                <button
                  type="button"
                  disabled={safeExplorerPage >= totalExplorerPages}
                  onClick={() => setExplorerPage((p) => Math.min(totalExplorerPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 disabled:opacity-40 font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 text-left space-y-4">
            <h3 className="text-base font-extrabold">Reset Starter Code?</h3>
            <p className="text-xs text-neutral-500">
              All unsubmitted changes in the editor will be replaced by the default template.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const starter = activeProblem?.starterCode?.[language] || activeProblem?.templates?.[language] || DEFAULT_TEMPLATES[language];
                  setCode(starter);
                  if (activeProblem) {
                    const pid = activeProblem.slug || activeProblem.id;
                    try { sessionStorage.removeItem(`techprep_dsa_draft_${pid}_${language}`); } catch {}
                  }
                  setShowResetModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold"
              >
                Reset Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
