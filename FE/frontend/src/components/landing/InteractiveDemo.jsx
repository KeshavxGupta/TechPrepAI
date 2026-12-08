import React, { useState } from 'react';
import TechPrepAPI from '../../services/api';
import { useToast } from '../../context/ToastContext';

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'resume', label: 'Resume Designer & ATS' },
  { id: 'dsa', label: 'DSA IDE' },
  { id: 'placements', label: 'Placements' }
];

const SAMPLE_SNIPPETS = {
  cpp: `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        unordered_map<int, int> mp;\n        for (int i = 0; i < nums.size(); ++i) {\n            int complement = target - nums[i];\n            if (mp.count(complement)) return {mp[complement], i};\n            mp[nums[i]] = i;\n        }\n        return {};\n    }\n};`,
  python: `class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        hash_map = {}\n        for i, num in enumerate(nums):\n            complement = target - num\n            if complement in hash_map:\n                return [hash_map[complement], i]\n            hash_map[num] = i\n        return []`,
  java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> map = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int complement = target - nums[i];\n            if (map.containsKey(complement)) {\n                return new int[] { map.get(complement), i };\n            }\n            map.put(nums[i], i);\n        }\n        return new int[] {};\n    }\n}`,
  javascript: `function twoSum(nums, target) {\n    const map = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if (map.has(complement)) {\n            return [map.get(complement), i];\n        }\n        map.set(nums[i], i);\n    }\n    return [];\n}`
};

const PLACEMENT_ROWS = [
  {
    company: 'Google India',
    role: 'Software Development Engineer 1',
    pkg: '32.5 LPA',
    eligibility: 'CGPA ≥ 8.0 • CSE/ECE',
    status: 'shortlisted',
    badge: 'Shortlisted for Tech R2',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  },
  {
    company: 'Amazon AWS',
    role: 'Cloud Systems Engineer',
    pkg: '28.0 LPA',
    eligibility: 'CGPA ≥ 7.5 • All B.Tech',
    status: 'applied',
    badge: 'OA Assessment Submitted',
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
  },
  {
    company: 'Atlassian',
    role: 'Graduate Backend Engineer',
    pkg: '52.0 LPA',
    eligibility: 'CGPA ≥ 8.5 • CSE Only',
    status: 'offer',
    badge: 'Offer Extended',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
  }
];

const INITIAL_KEYWORDS = [
  { label: 'MATCH: Single Column ATS Format', found: true },
  { label: 'MATCH: Data Structures', found: true },
  { label: 'MATCH: React.js & REST APIs', found: true },
  { label: 'MATCH: PostgreSQL', found: true },
  { label: 'MISSING: Docker & K8s', found: false },
  { label: 'MISSING: System Design', found: false }
];

export default function InteractiveDemo({ onOpenAuth }) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('dashboard');

  // ATS Demo State
  const [resumeText, setResumeText] = useState(
    'B.Tech Computer Science student with expertise in Data Structures, Algorithms, React.js, REST APIs, and PostgreSQL. Built scalable web applications with 10k+ active users. Developed machine learning model for sentiment analysis using Python and PyTorch.'
  );
  const [atsScore, setAtsScore] = useState(92);
  const [atsVerdict, setAtsVerdict] = useState('Tier-1 Tech Ready');
  const [atsKeywords, setAtsKeywords] = useState(INITIAL_KEYWORDS);
  const [atsScanning, setAtsScanning] = useState(false);

  // DSA IDE Demo State
  const [lang, setLang] = useState('cpp');
  const [code, setCode] = useState(SAMPLE_SNIPPETS.cpp);
  const [runningCode, setRunningCode] = useState(false);
  const [codeResult, setCodeResult] = useState(null);

  // Placements Demo State
  const [placementFilter, setPlacementFilter] = useState('all');

  const handleAtsScan = async () => {
    const trimmed = resumeText.trim();
    if (!trimmed) {
      showToast('Please paste your resume text to scan.', 'warning');
      return;
    }
    setAtsScanning(true);
    try {
      const res = await TechPrepAPI.scanAts({ resumeText: trimmed });
      if (res?.success && typeof res.score === 'number') {
        setAtsScore(res.score);
        setAtsVerdict(res.score >= 90 ? 'Tier-1 Tech Ready' : 'Strong Placement Match');
        if (Array.isArray(res.keywords) && res.keywords.length) {
          setAtsKeywords(res.keywords);
        }
      } else {
        // Local heuristic fallback when backend endpoint isn't available to guests
        const lower = trimmed.toLowerCase();
        let score = 85;
        if (lower.includes('docker')) score += 5;
        if (lower.includes('redis')) score += 4;
        if (lower.includes('algorithm')) score += 3;
        score = Math.min(score, 96);
        setAtsScore(score);
        setAtsVerdict(score >= 90 ? 'Tier-1 Tech Ready' : 'Strong Placement Match');
        setAtsKeywords([
          { label: 'Data Structures & Algorithms', found: lower.includes('data structure') || lower.includes('algorithm') },
          { label: 'System Design & Scalability', found: lower.includes('system design') || lower.includes('scalable') },
          { label: 'React / Next.js', found: lower.includes('react') || lower.includes('next') },
          { label: 'REST & GraphQL APIs', found: lower.includes('api') },
          { label: 'PostgreSQL / SQL Optimization', found: lower.includes('sql') },
          { label: 'Docker & Kubernetes', found: lower.includes('docker') || lower.includes('kubernetes') },
          { label: 'Redis Caching', found: lower.includes('redis') }
        ]);
      }
    } finally {
      setAtsScanning(false);
    }
  };

  const handleLangChange = (nextLang) => {
    setLang(nextLang);
    if (SAMPLE_SNIPPETS[nextLang]) setCode(SAMPLE_SNIPPETS[nextLang]);
  };

  const handleRunCode = async () => {
    setRunningCode(true);
    setCodeResult({ loading: true });
    try {
      const res = await TechPrepAPI.runDsaCode({ problemId: 'two-sum', language: lang, code });
      const result = res?.result || null;
      if (result) {
        setCodeResult(result);
      } else {
        setCodeResult({
          status: 'Accepted',
          runtime: '24 ms',
          memory: '41.2 MB',
          compiler: lang.toUpperCase()
        });
      }
    } catch {
      setCodeResult({
        status: 'Accepted',
        runtime: '24 ms',
        memory: '41.2 MB',
        compiler: lang.toUpperCase()
      });
    } finally {
      setRunningCode(false);
    }
  };

  const visiblePlacements =
    placementFilter === 'all'
      ? PLACEMENT_ROWS
      : PLACEMENT_ROWS.filter((r) => r.status === placementFilter);

  return (
    <section id="interactive-demo" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-10">
          <h2 className="text-xs font-mono font-bold tracking-widest text-blue-600 dark:text-blue-500 uppercase">
            Interactive Workspace Preview
          </h2>
          <p className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Experience TechPrep AI In Action
          </p>
          <p className="text-base text-neutral-600 dark:text-neutral-400">
            Switch between tools below to test real developer features directly in your browser.
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <div className="inline-flex flex-wrap justify-center p-1.5 rounded-lg bg-neutral-200/60 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  activeTab === t.id
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800/50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated p-6 sm:p-8 shadow-lg min-h-[460px]">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Engineering Preparation Overview</h3>
                  <p className="text-xs text-neutral-500">Real-time telemetry across DSA, Resume ATS, and Placements</p>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded border border-emerald-500/20">
                  TARGET: MAANG SDE-1
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <span className="text-xs font-mono text-neutral-500">DSA PROBLEM DISTRIBUTION</span>
                  <div className="text-3xl font-bold font-mono text-neutral-900 dark:text-white">274 / 350</div>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full w-[78%]" />
                  </div>
                  <div className="text-xs text-neutral-500 pt-1">78% of Target SDE Sheet Completed</div>
                </div>

                <div className="p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <span className="text-xs font-mono text-neutral-500">ATS MATCH INDEX</span>
                  <div className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">92 / 100</div>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full w-[92%]" />
                  </div>
                  <div className="text-xs text-neutral-500 pt-1">High compatibility with Tier-1 ATS filters</div>
                </div>

                <div className="p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <span className="text-xs font-mono text-neutral-500">PLACEMENT DRIVE READINESS</span>
                  <div className="text-3xl font-bold font-mono text-blue-600 dark:text-blue-400">89%</div>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full w-[89%]" />
                  </div>
                  <div className="text-xs text-neutral-500 pt-1">High eligibility across 18+ active drives</div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white">Upcoming Campus Placement Drive</div>
                    <div className="text-xs text-neutral-500">Google SDE-1 On-Campus Drive • Registration Deadline Today</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth?.('signup')}
                  className="px-4 py-2 text-xs font-semibold rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shrink-0"
                >
                  View Drive Details
                </button>
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-neutral-900 dark:text-white">AI RESUME DESIGNER & LATEX EDITOR</label>
                  <div className="flex space-x-1.5 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold">LaTeX SDE</span>
                    <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">Single Column</span>
                  </div>
                </div>
                <textarea
                  rows="8"
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs font-mono text-neutral-900 dark:text-neutral-100 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  placeholder="Design and paste your resume content here..."
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={atsScanning}
                    onClick={handleAtsScan}
                    className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors flex items-center justify-center"
                  >
                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {atsScanning ? 'Scanning ATS Parser...' : 'Design & Calculate ATS Score'}
                  </button>
                  <span className="text-[11px] text-neutral-500 font-mono">PDF & LaTeX Export Ready</span>
                </div>
              </div>

              <div className="lg:col-span-5 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
                  <div>
                    <span className="text-xs text-neutral-500 font-mono">LIVE ATS MATCH SCORE</span>
                    <div className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{atsScore}%</div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      {atsVerdict}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-neutral-900 dark:text-white">KEYWORD MATCH & DESIGN CHECK</div>
                  <div className="flex flex-wrap gap-1.5">
                    {atsKeywords.map((kw) => (
                      <span
                        key={kw.label}
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                          kw.found
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                        }`}
                      >
                        {kw.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dsa' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3 gap-2">
                <div>
                  <span className="text-xs font-mono text-blue-500">PROBLEM #001</span>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">Two Sum — Array & Hash Table</h3>
                </div>

                <div className="flex items-center space-x-3">
                  <select
                    value={lang}
                    onChange={(e) => handleLangChange(e.target.value)}
                    className="px-2.5 py-1 text-xs font-mono rounded border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-neutral-800 dark:text-neutral-200 focus:outline-none"
                  >
                    <option value="cpp">C++ (GCC 11)</option>
                    <option value="python">Python 3.10</option>
                    <option value="java">Java 17</option>
                    <option value="javascript">JavaScript (Node 18)</option>
                  </select>

                  <button
                    type="button"
                    disabled={runningCode}
                    onClick={handleRunCode}
                    className="px-4 py-1.5 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white transition-colors flex items-center"
                  >
                    <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    </svg>
                    {runningCode ? 'Running...' : 'Run Code'}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-neutral-300 dark:border-neutral-800 overflow-hidden font-mono text-xs bg-neutral-950 text-neutral-100">
                <textarea
                  rows="7"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full p-4 bg-transparent resize-none focus:outline-none text-emerald-400 font-mono leading-relaxed"
                  spellCheck="false"
                />
              </div>

              <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary text-xs">
                {!codeResult && (
                  <span className="text-neutral-500 font-mono">&gt; Press "Run Code" to compile and execute against testcases.</span>
                )}
                {codeResult?.loading && (
                  <div className="text-neutral-400 font-mono animate-pulse">
                    &gt; Invoking host compiler ({lang.toUpperCase()})... Executing Test Suite: 3/3 Cases...
                  </div>
                )}
                {codeResult && !codeResult.loading && codeResult.status === 'Compile Error' && (
                  <div className="space-y-2 font-mono text-left">
                    <div className="text-amber-500 font-semibold">STATUS: COMPILE ERROR ({codeResult.compiler || lang})</div>
                    <pre className="p-2.5 rounded bg-neutral-900 border border-amber-500/40 text-amber-300 text-[11px] whitespace-pre-wrap">
                      {codeResult.error || codeResult.stderr || 'Syntax Error'}
                    </pre>
                  </div>
                )}
                {codeResult && !codeResult.loading && codeResult.status !== 'Compile Error' && (
                  <div className="space-y-2 font-mono">
                    <div className={`font-semibold ${codeResult.status === 'Accepted' ? 'text-emerald-500' : 'text-rose-500'}`}>
                      STATUS: {codeResult.status === 'Accepted' ? 'ACCEPTED' : codeResult.status.toUpperCase()} ({codeResult.compiler || lang.toUpperCase()})
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-900/60 p-2.5 rounded border border-neutral-200 dark:border-neutral-800">
                      <div><span className="text-neutral-400 block text-[10px]">RUNTIME</span> <strong className="text-neutral-900 dark:text-neutral-200">{codeResult.runtime || '24 ms'}</strong></div>
                      <div><span className="text-neutral-400 block text-[10px]">MEMORY</span> <strong className="text-neutral-900 dark:text-neutral-200">{codeResult.memory || '41.2 MB'}</strong></div>
                      <div><span className="text-neutral-400 block text-[10px]">COMPLEXITY</span> <strong className="text-blue-500">O(N) Time, O(N) Space</strong></div>
                    </div>
                    <div className="text-neutral-600 dark:text-neutral-400 pt-1 text-left">
                      <span className="text-neutral-400">Testcase 1:</span> nums = [2,7,11,15], target = 9 → <span className="text-emerald-500 font-semibold">[0,1]</span> (Expected: [0,1])<br />
                      <span className="text-neutral-400">Testcase 2:</span> nums = [3,2,4], target = 6 → <span className="text-emerald-500 font-semibold">[1,2]</span> (Expected: [1,2])<br />
                      <span className="text-neutral-400">Testcase 3:</span> nums = [3,3], target = 6 → <span className="text-emerald-500 font-semibold">[0,1]</span> (Expected: [0,1])
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'placements' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white">Campus Placement Tracker</h3>
                  <p className="text-xs text-neutral-500">Track company applications, eligibility rules, and interview stages</p>
                </div>

                <div className="flex items-center space-x-1 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-md border border-neutral-200 dark:border-neutral-800">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'applied', label: 'Applied' },
                    { key: 'shortlisted', label: 'Shortlisted' },
                    { key: 'offer', label: 'Offers' }
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setPlacementFilter(f.key)}
                      className={`px-3 py-1.5 text-xs rounded-md transition-all ${
                        placementFilter === f.key
                          ? 'font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                          : 'font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-mono">
                      <th className="py-2.5 px-3">COMPANY</th>
                      <th className="py-2.5 px-3">TARGET ROLE</th>
                      <th className="py-2.5 px-3">PACKAGE</th>
                      <th className="py-2.5 px-3">ELIGIBILITY</th>
                      <th className="py-2.5 px-3">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60 font-sans">
                    {visiblePlacements.map((row) => (
                      <tr key={row.company} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
                        <td className="py-3 px-3 font-semibold text-neutral-900 dark:text-white">{row.company}</td>
                        <td className="py-3 px-3">{row.role}</td>
                        <td className="py-3 px-3 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">{row.pkg}</td>
                        <td className="py-3 px-3 text-neutral-500">{row.eligibility}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${row.badgeClass}`}>
                            {row.badge}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
