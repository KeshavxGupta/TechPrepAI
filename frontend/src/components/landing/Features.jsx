import React, { useState } from 'react';

const PIPELINE_STEPS = [
  {
    key: 'learn',
    step: 'STEP 1',
    shortTitle: 'Learn',
    subtitle: 'Core CS & OS',
    title: '1. Learn: Core CS & System Fundamentals',
    desc: 'Master Computer Science core subjects (OS, DBMS, Computer Networks, System Design) through curated bite-sized modules and video walkthroughs tailored for interviews.',
    metrics: ['120+ Micro Modules', 'System Design Checklists', 'SQL & OS Interview Sheets']
  },
  {
    key: 'practice',
    step: 'STEP 2',
    shortTitle: 'Practice',
    subtitle: 'DSA Roadmaps',
    title: '2. Practice: Curated DSA Roadmaps',
    desc: 'Solve patterns instead of random problems. Access Striver SDE sheet, NeetCode 150, and company-specific DSA tags with real time/space complexity analysis.',
    metrics: ['350+ Curated Problems', 'Instant Code Judge', 'Pattern-Based Learning']
  },
  {
    key: 'build',
    step: 'STEP 3',
    shortTitle: 'Build',
    subtitle: 'Full-Stack Projects',
    title: '3. Build: Production-Grade Portfolio Projects',
    desc: 'Construct high-impact full-stack and machine learning projects with real architecture diagrams, deployment pipelines, and GitHub README templates.',
    metrics: ['Full Stack & AI Projects', 'Architecture Specs', 'Docker & Cloud Deployment']
  },
  {
    key: 'resume',
    step: 'STEP 4',
    shortTitle: 'Resume',
    subtitle: 'AI ATS Optimization',
    title: '4. Resume: AI Resume Designer & ATS Scoring',
    desc: 'Design ATS-compliant engineering resumes with modern single-column templates, live formatting validation, and instant keyword density match scoring.',
    metrics: ['Visual Resume Designer', '95+ ATS Pass Rate', 'LaTeX & PDF Export']
  },
  {
    key: 'apply',
    step: 'STEP 5',
    shortTitle: 'Apply',
    subtitle: 'Drive Tracker',
    title: '5. Apply: Intelligent Placement Tracker',
    desc: 'Organize placement applications across Tier-1 Tech, Unicorn Startups, and On-Campus drives with eligibility filters, package details (LPA), and interview dates.',
    metrics: ['Company Criteria Database', 'Application Reminders', 'Referral Tracker']
  },
  {
    key: 'placement',
    step: 'STEP 6',
    shortTitle: 'Placement',
    subtitle: 'Offer & Onboard',
    title: '6. Placement: Offer Negotiation & Onboarding',
    desc: 'Evaluate multiple compensation offers (Base vs ESOPs vs Joining Bonus), access alumni compensation benchmarks, and prepare for onboarding.',
    metrics: ['Salary Benchmark Database', 'Offer Comparison Engine', 'Alumni Placement Network']
  }
];

const CAMPUS_DRIVES = [
  {
    company: 'Microsoft Security',
    role: 'Software Engineer 1 • Hyderabad',
    pkg: '₹45.0 LPA',
    status: 'Shortlisted for OA',
    statusClass: 'text-blue-500'
  },
  {
    company: 'Uber Technologies',
    role: 'Backend Systems Engineer • Bangalore',
    pkg: '₹38.0 LPA',
    status: 'Interview Scheduled',
    statusClass: 'text-emerald-500'
  }
];

function CheckIcon() {
  return (
    <svg className="w-5 h-5 text-emerald-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
    </svg>
  );
}

export default function Features() {
  const [activeStepKey, setActiveStepKey] = useState('learn');
  const [driveSearch, setDriveSearch] = useState('');

  const activeStep = PIPELINE_STEPS.find((s) => s.key === activeStepKey) || PIPELINE_STEPS[0];
  const filteredDrives = CAMPUS_DRIVES.filter(
    (d) =>
      d.company.toLowerCase().includes(driveSearch.toLowerCase().trim()) ||
      d.role.toLowerCase().includes(driveSearch.toLowerCase().trim())
  );

  return (
    <>
      <section id="features" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
            <h2 className="text-xs font-mono font-bold tracking-widest text-blue-600 dark:text-blue-500 uppercase">
              Platform Features & Tools
            </h2>
            <p className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
              The Complete Engineering Placement Pipeline
            </p>
            <p className="text-base text-neutral-600 dark:text-neutral-400">
              A clear, step-by-step roadmap from college fundamentals to signing your dream tech offer.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs font-medium">
              <a href="#dsa-section" className="px-3 py-1 rounded-full bg-surface-elevated border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                DSA IDE Workspace
              </a>
              <a href="#resume-section" className="px-3 py-1 rounded-full bg-surface-elevated border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                AI Resume Designer & ATS Scoring
              </a>
              <a href="#placement-section" className="px-3 py-1 rounded-full bg-surface-elevated border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
                Campus Placement Tracker
              </a>
              <a href="#about" className="px-3 py-1 rounded-full bg-surface-elevated border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Skill Gap Analytics Radar
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
            {PIPELINE_STEPS.map((step) => {
              const active = step.key === activeStepKey;
              return (
                <button
                  key={step.key}
                  type="button"
                  onClick={() => setActiveStepKey(step.key)}
                  className={`text-left p-3.5 rounded-xl border cursor-pointer transition-all ${
                    active
                      ? 'border-blue-500 bg-blue-500/5 dark:bg-blue-500/10 shadow-sm'
                      : 'border-neutral-200 dark:border-neutral-800 bg-surface-elevated hover:border-blue-500/50'
                  }`}
                >
                  <div className={`text-xs font-mono font-bold ${active ? 'text-blue-500' : 'text-neutral-500'}`}>
                    {step.step}
                  </div>
                  <div className="text-sm font-bold text-neutral-900 dark:text-white mt-1">{step.shortTitle}</div>
                  <div className="text-[11px] text-neutral-500 mt-1">{step.subtitle}</div>
                </button>
              );
            })}
          </div>

          <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">{activeStep.title}</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{activeStep.desc}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {activeStep.metrics.map((m) => (
                <span
                  key={m}
                  className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="resume-section" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 text-left">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                01 / RESUME DESIGNER & ATS SCORING
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
                AI Resume Designer & Real-Time ATS Scoring
              </h2>
              <p className="text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Generic resumes get rejected by automated recruiters. TechPrep AI provides a visual Resume Designer with single-column templates, live formatting checks, role-matched keyword suggestions, and instant ATS score benchmarks.
              </p>
              <ul className="space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start"><CheckIcon /><span><strong>Visual Resume Designer</strong>: Clean single-column templates engineered for Workday, Greenhouse, and Lever recruiters.</span></li>
                <li className="flex items-start"><CheckIcon /><span><strong>Real-Time ATS Scoring</strong>: Instant match calculation and keyword density audit against target SDE job descriptions.</span></li>
                <li className="flex items-start"><CheckIcon /><span><strong>One-Click PDF & LaTeX Export</strong>: Export clean, error-free resumes preferred by MAANG technical screeners.</span></li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500" />
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="font-mono text-xs text-neutral-500 ml-2">techprep_ats_engine.py</span>
                  </div>
                  <span className="text-xs font-mono text-emerald-500 font-bold">MATCH: 94.2%</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded bg-surface-secondary border border-neutral-200 dark:border-neutral-800">
                    <div className="text-neutral-500">Target Role</div>
                    <div className="font-bold text-neutral-900 dark:text-white mt-1">Backend Engineer (SDE-1)</div>
                  </div>
                  <div className="p-3 rounded bg-surface-secondary border border-neutral-200 dark:border-neutral-800">
                    <div className="text-neutral-500">ATS Parsing Index</div>
                    <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-1">Passed (0 Format Errors)</div>
                  </div>
                </div>

                <div className="p-3 rounded bg-surface-secondary border border-neutral-200 dark:border-neutral-800 space-y-2 text-xs">
                  <div className="font-semibold text-neutral-900 dark:text-white">RECOMMENDED KEYWORD INSERTIONS</div>
                  <div className="flex flex-wrap gap-2">
                    {['+ System Design', '+ Distributed Caching', '+ Microservices', '+ CI/CD Automation'].map((kw) => (
                      <span key={kw} className="px-2 py-1 rounded bg-blue-500/10 text-blue-500 font-mono text-[11px]">{kw}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="dsa-section" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-950 p-5 text-neutral-100 font-mono text-xs space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold">C++20</span>
                    <span className="text-neutral-400">Problem: Merge K Sorted Lists (Hard)</span>
                  </div>
                  <span className="text-emerald-400 font-bold">Passed (45/45 Testcases)</span>
                </div>

                <pre className="text-neutral-300 leading-relaxed font-mono overflow-x-auto">
{`struct Compare {
  bool operator()(ListNode* a, ListNode* b) {
    return a->val > b->val;
  }
};`}
                </pre>

                <div className="p-3 rounded bg-neutral-900 border border-neutral-800 grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div><span className="text-neutral-500 block">TIME COMPLEXITY</span> <strong className="text-emerald-400">O(N log K)</strong></div>
                  <div><span className="text-neutral-500 block">SPACE COMPLEXITY</span> <strong className="text-emerald-400">O(K)</strong></div>
                  <div><span className="text-neutral-500 block">PERCENTILE</span> <strong className="text-blue-400">Beats 98.4%</strong></div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2 space-y-5 text-left">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                02 / DSA WORKSPACE
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Curated Problem Sheets, Not Endless Grinding
              </h2>
              <p className="text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Stop wasting time solving 1,500 random problems. TechPrep AI curates the essential 350 Data Structures & Algorithms patterns tested in Tier-1 technical interviews.
              </p>
              <ul className="space-y-3 text-sm text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start"><CheckIcon /><span>Pattern-based roadmaps: Sliding Window, Two Pointers, Graphs, Dynamic Programming.</span></li>
                <li className="flex items-start"><CheckIcon /><span>Instant multi-language execution in C++, Python, Java, and JavaScript.</span></li>
                <li className="flex items-start"><CheckIcon /><span>Automatic time & space complexity feedback with memory bottleneck alerts.</span></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="placement-section" className="py-16 lg:py-24 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 text-left">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                03 / CAMPUS PLACEMENT TRACKER
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
                Never Miss Application Deadlines Again
              </h2>
              <p className="text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Manage your entire placement season in one organized dashboard. Filter target tech companies by package (LPA), eligibility criteria, CGPA cutoffs, and application stages.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-mono">
                <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
                  <div className="text-neutral-500">MAANG & TIER 1</div>
                  <div className="text-lg font-bold text-neutral-900 dark:text-white mt-1">₹24 - ₹55 LPA</div>
                </div>
                <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary">
                  <div className="text-neutral-500">PRODUCT UNICORNS</div>
                  <div className="text-lg font-bold text-neutral-900 dark:text-white mt-1">₹14 - ₹30 LPA</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-lg space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={driveSearch}
                    onChange={(e) => setDriveSearch(e.target.value)}
                    placeholder="Search company (e.g. Microsoft, Uber)..."
                    className="w-full max-w-xs px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-surface-secondary focus:outline-none text-neutral-900 dark:text-white"
                  />
                  <span className="text-xs font-mono text-neutral-500 shrink-0">Live Campus Drive Directory</span>
                </div>

                <div className="space-y-2 text-xs">
                  {filteredDrives.length ? (
                    filteredDrives.map((drive) => (
                      <div
                        key={drive.company}
                        className="p-3 rounded border border-neutral-200 dark:border-neutral-800 bg-surface-secondary flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-neutral-900 dark:text-white">{drive.company}</div>
                          <div className="text-[11px] text-neutral-500">{drive.role}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{drive.pkg}</div>
                          <span className={`text-[10px] ${drive.statusClass}`}>{drive.status}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-neutral-500 font-mono">No matching campus drives found.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
