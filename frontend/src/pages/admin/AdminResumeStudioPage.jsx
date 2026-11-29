import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';
import AdminSidebar from '../../components/layout/AdminSidebar';

const INITIAL_TEMPLATES = [
  {
    id: 'tmpl_silicon_valley',
    title: 'Silicon Valley Standard (ATS #1)',
    category: 'Software Engineering',
    description: 'Single-column layout preferred by Tier-1 tech recruiters for maximum ATS readability.',
    layoutType: 'silicon_valley',
    defaultColor: '#0f172a',
    fontFamily: 'Inter, sans-serif',
  },
  {
    id: 'tmpl_modern_sidebar',
    title: 'Modern Tech (Accent Sidebar)',
    category: 'Full Stack & DevOps',
    description: 'Two-column design with left accent sidebar for contacts, skills matrix, and education.',
    layoutType: 'modern_sidebar',
    defaultColor: '#2563eb',
    fontFamily: 'Inter, sans-serif',
  },
  {
    id: 'tmpl_executive_grid',
    title: 'Executive Lead & Architect',
    category: 'Product & Eng Management',
    description: 'Header banner card with split competencies, leadership milestones, and metric callouts.',
    layoutType: 'executive_grid',
    defaultColor: '#4f46e5',
    fontFamily: 'Inter, sans-serif',
  },
  {
    id: 'tmpl_ivy_classic',
    title: 'Ivy League Academic Classic',
    category: 'Research & Science',
    description: 'Formal serif typography layout with traditional rules and publication formatting.',
    layoutType: 'ivy_classic',
    defaultColor: '#0f172a',
    fontFamily: 'Georgia, serif',
  },
  {
    id: 'tmpl_terminal_dev',
    title: 'Developer Terminal & Badges',
    category: 'Backend & Systems',
    description: 'Developer aesthetic with monospace accents, skill pill tags, and GitHub links.',
    layoutType: 'terminal_dev',
    defaultColor: '#0d9488',
    fontFamily: "'JetBrains Mono', monospace",
  },
  {
    id: 'tmpl_compact_dense',
    title: 'Compact 1-Page High-Density',
    category: 'College & Internship',
    description: 'Tight spacing engineered to fit 3+ projects and internships onto one page.',
    layoutType: 'compact_dense',
    defaultColor: '#059669',
    fontFamily: 'Roboto, sans-serif',
  },
];

const EMPTY_TEMPLATE = {
  id: '',
  title: '',
  category: 'Software Engineering',
  layoutType: 'modern_sidebar',
  fontFamily: 'Inter, sans-serif',
  defaultColor: '#2563eb',
  description: '',
};

const SAMPLE_RESUME_TEXT = `Aarav Sharma — Software Development Engineer
Skills: JavaScript, Python, React, Node.js, Express, MongoDB, SQL, Data Structures, Algorithms, System Design, Git, Docker, AWS, REST API, CI/CD
Experience: Built scalable microservices in Node.js and React, reducing API latency by 35% and automating CI/CD pipelines with Docker on AWS.`;

export default function AdminResumeStudioPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tab, setTab] = useState('templates');

  // Templates & Preview
  const [templates, setTemplates] = useState(INITIAL_TEMPLATES);
  const [previewTemplate, setPreviewTemplate] = useState(INITIAL_TEMPLATES[0]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_TEMPLATE);

  // ATS Scanner
  const [targetRole, setTargetRole] = useState('Software Development Engineer');
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME_TEXT);
  const [scanning, setScanning] = useState(false);
  const [atsResult, setAtsResult] = useState(null);

  // Student Resumes Lookup
  const [students, setStudents] = useState([]);
  const [lookupEmail, setLookupEmail] = useState('');
  const [userResumes, setUserResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(false);
  const [inspectedResume, setInspectedResume] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
    } else if (user.role !== 'admin') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    TechPrepAPI.getResumeTemplates().then((res) => {
      if (res.success && Array.isArray(res.templates) && res.templates.length) {
        const mapped = res.templates.map((t) => ({ ...t, id: t.templateId || t._id }));
        setTemplates(mapped);
        setPreviewTemplate(mapped[0]);
      }
    });
    TechPrepAPI.getAllUsers().then((res) => {
      if (res.success && Array.isArray(res.users)) {
        const list = res.users.filter((u) => u.role !== 'admin');
        setStudents(list);
        if (list[0]?.email) setLookupEmail(list[0].email);
      }
    });
  }, [user]);

  if (!user || user.role !== 'admin') return null;

  const openTemplateModal = (tmpl = null) => {
    setForm(tmpl ? { ...tmpl } : { ...EMPTY_TEMPLATE });
    setModalOpen(true);
  };

  const saveTemplate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const res = await TechPrepAPI.saveResumeTemplate(form);
    if (res.success && res.template) {
      const saved = { ...res.template, id: res.template.templateId || res.template._id };
      if (form.id) {
        setTemplates((prev) => prev.map((t) => (t.id === form.id ? saved : t)));
        if (previewTemplate?.id === form.id) setPreviewTemplate(saved);
        showToast('Template updated in database', 'success');
      } else {
        setTemplates((prev) => [...prev, saved]);
        setPreviewTemplate(saved);
        showToast('Template published to students', 'success');
      }
      setModalOpen(false);
    } else {
      showToast(res.message || 'Failed to save template', 'error');
    }
  };

  const deleteTemplate = async (id) => {
    const res = await TechPrepAPI.deleteResumeTemplate(id);
    if (res.success) {
      setTemplates((prev) => {
        const next = prev.filter((t) => t.id !== id);
        if (previewTemplate?.id === id) setPreviewTemplate(next[0] || null);
        return next;
      });
      showToast('Template removed', 'info');
    } else {
      showToast(res.message || 'Failed to delete template', 'error');
    }
  };

  const handleRunAtsScan = async (e) => {
    e.preventDefault();
    if (!resumeText.trim()) {
      showToast('Enter resume text to scan', 'warning');
      return;
    }
    setScanning(true);
    const res = await TechPrepAPI.scanAts({ targetRole, resumeText });
    setScanning(false);
    if (res.success && res.analysis) {
      setAtsResult(res.analysis);
      showToast(`ATS Score: ${res.analysis.overallScore}%`, 'success');
    } else {
      showToast(res.message || 'ATS scan failed', 'error');
    }
  };

  const fetchUserResumes = async (email = lookupEmail) => {
    if (!email.trim()) return;
    setResumesLoading(true);
    const res = await TechPrepAPI.getUserResumes(email.trim());
    setResumesLoading(false);
    if (res.success && Array.isArray(res.resumes)) {
      setUserResumes(res.resumes);
    } else {
      setUserResumes([]);
      showToast(res.message || 'Failed to load user resumes', 'error');
    }
  };

  const handleDeleteUserResume = async (id) => {
    const res = await TechPrepAPI.deleteResume(id);
    if (res.success) {
      setUserResumes((prev) => prev.filter((r) => (r._id || r.id) !== id));
      showToast('Resume deleted', 'success');
    } else {
      showToast(res.message || 'Delete failed', 'error');
    }
  };

  const tabBtnClass = (id) =>
    `px-4 py-2 font-semibold text-xs border-b-2 transition-colors ${
      tab === id
        ? 'border-blue-600 text-blue-600 dark:text-blue-400'
        : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex bg-surface-primary text-neutral-900 dark:text-neutral-100 bg-grid-pattern">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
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
            <span className="text-xs font-semibold text-neutral-500">Resume & ATS Studio</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/resume-builder"
              className="px-3 py-1.5 text-xs font-semibold rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Open Student Builder →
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
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Resume & ATS Studio</h1>
              <p className="text-xs text-neutral-500 mt-1">
                Manage resume layout templates with live preview, test the backend ATS keyword scanner, and inspect student resumes.
              </p>
            </div>
            {tab === 'templates' && (
              <button
                type="button"
                onClick={() => openTemplateModal()}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md self-start"
              >
                + Add Layout Template
              </button>
            )}
          </div>

          {/* Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-neutral-800">
            <button type="button" onClick={() => setTab('templates')} className={tabBtnClass('templates')}>
              Templates & Preview ({templates.length})
            </button>
            <button type="button" onClick={() => setTab('ats')} className={tabBtnClass('ats')}>
              ATS Keyword Scanner
            </button>
            <button type="button" onClick={() => setTab('user-resumes')} className={tabBtnClass('user-resumes')}>
              User Resumes Lookup
            </button>
          </div>

          {/* Tab 1: Templates & Live Preview */}
          {tab === 'templates' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-mono bg-surface-secondary">
                      <th className="py-3 px-4 font-semibold">TEMPLATE</th>
                      <th className="py-3 px-4 font-semibold">CATEGORY</th>
                      <th className="py-3 px-4 font-semibold">LAYOUT</th>
                      <th className="py-3 px-4 font-semibold">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                    {templates.map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => setPreviewTemplate(t)}
                        className={`cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors ${
                          previewTemplate?.id === t.id ? 'bg-blue-500/5' : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-bold flex items-center gap-2">
                          <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: t.defaultColor }} />
                          <span>{t.title}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-neutral-500">{t.category}</td>
                        <td className="py-3 px-4 font-mono text-blue-600 dark:text-blue-400 font-bold">{t.layoutType}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => openTemplateModal(t)}
                              className="px-2.5 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTemplate(t.id)}
                              className="px-2.5 py-1 text-xs rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 hover:bg-rose-500/20"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Live Template Preview */}
              <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
                <h3 className="text-xs font-mono font-bold uppercase text-neutral-400">Live Layout Preview</h3>
                {previewTemplate ? (
                  <div
                    className="p-5 rounded-lg bg-white text-gray-900 shadow border border-gray-200 space-y-3 text-[11px]"
                    style={{ fontFamily: previewTemplate.fontFamily }}
                  >
                    <div className="pb-2 border-b-2" style={{ borderColor: previewTemplate.defaultColor }}>
                      <div className="text-base font-extrabold uppercase tracking-tight">Alex Rivera</div>
                      <div className="font-semibold" style={{ color: previewTemplate.defaultColor }}>
                        Senior Software Engineer • {previewTemplate.layoutType}
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">alex@techprep.ai • github.com/alexr</div>
                    </div>
                    <div>
                      <div className="font-bold uppercase text-[10px]" style={{ color: previewTemplate.defaultColor }}>
                        Summary
                      </div>
                      <p className="text-gray-600 mt-0.5">{previewTemplate.description}</p>
                    </div>
                    <div>
                      <div className="font-bold uppercase text-[10px]" style={{ color: previewTemplate.defaultColor }}>
                        Core Skills
                      </div>
                      <p className="text-gray-700 mt-0.5">React • Node.js • MongoDB • Docker • System Design</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500">Select a template to preview.</p>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: ATS Keyword Scanner */}
          {tab === 'ats' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleRunAtsScan} className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Test ATS Keyword Scanner</h2>
                  <button
                    type="button"
                    onClick={() => setResumeText(SAMPLE_RESUME_TEXT)}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                  >
                    Load Sample Text
                  </button>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Target Role</label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Resume Content</label>
                  <textarea
                    rows="10"
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste plain-text resume content..."
                    className="w-full p-3 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary font-mono text-[11px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={scanning}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold"
                >
                  {scanning ? 'Scanning...' : 'Run ATS Scan'}
                </button>
              </form>

              <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4 text-xs">
                <h2 className="text-sm font-bold">ATS Analysis Output</h2>
                {!atsResult ? (
                  <p className="text-neutral-500 font-mono py-8 text-center">
                    Run a scan to inspect keyword matching, overall score, and recommendations.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-neutral-500">Overall ATS Score</div>
                        <div className="text-xs text-neutral-400 mt-0.5">{atsResult.targetRole}</div>
                      </div>
                      <div className="text-3xl font-extrabold font-mono text-emerald-500">{atsResult.overallScore}%</div>
                    </div>

                    <div>
                      <h4 className="font-mono font-bold text-emerald-500 uppercase mb-1.5">
                        Matched Keywords ({atsResult.matchedKeywords?.length || 0})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(atsResult.matchedKeywords || []).map((kw) => (
                          <span key={kw} className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono text-[11px]">
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-mono font-bold text-amber-500 uppercase mb-1.5">Missing Keywords</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(atsResult.missingKeywords || []).map((kw) => (
                          <span key={kw} className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-mono text-[11px]">
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-mono font-bold text-neutral-400 uppercase mb-1">Recommendations</h4>
                      <ul className="list-disc pl-5 space-y-1 text-neutral-600 dark:text-neutral-300">
                        {(atsResult.recommendations || []).map((rec, i) => <li key={i}>{rec}</li>)}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: User Resumes Lookup */}
          {tab === 'user-resumes' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated">
                <select
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs sm:w-72"
                >
                  <option value="">Select student...</option>
                  {students.map((s) => (
                    <option key={s._id || s.email} value={s.email}>{s.name} ({s.email})</option>
                  ))}
                </select>
                <input
                  type="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="Or enter student email..."
                  className="p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => fetchUserResumes()}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  {resumesLoading ? 'Loading...' : 'Fetch Resumes'}
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-mono bg-surface-secondary">
                      <th className="py-3 px-4 font-semibold">TITLE</th>
                      <th className="py-3 px-4 font-semibold">TEMPLATE</th>
                      <th className="py-3 px-4 font-semibold">ATS SCORE</th>
                      <th className="py-3 px-4 font-semibold">UPDATED</th>
                      <th className="py-3 px-4 font-semibold">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                    {userResumes.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-8 text-neutral-500 font-mono">
                          No resumes loaded. Select a student and click Fetch Resumes.
                        </td>
                      </tr>
                    ) : (
                      userResumes.map((r) => (
                        <tr key={r._id || r.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
                          <td className="py-3 px-4 font-bold">{r.title}</td>
                          <td className="py-3 px-4 font-mono text-neutral-500">{r.template || 'modern'}</td>
                          <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">{r.atsScore || 0}%</td>
                          <td className="py-3 px-4 font-mono text-neutral-500">
                            {r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInspectedResume(r)}
                                className="px-2.5 py-1 rounded border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                Inspect
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUserResume(r._id || r.id)}
                                className="px-2.5 py-1 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Template Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <form
            onSubmit={saveTemplate}
            className="w-full max-w-lg bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">{form.id ? 'Edit Template' : 'Create Layout Template'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-neutral-500 p-1">
                <i className="fas fa-times" />
              </button>
            </div>

            <div>
              <label className="block font-semibold mb-1">Template Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Layout Architecture</label>
                <select
                  value={form.layoutType}
                  onChange={(e) => setForm({ ...form, layoutType: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                >
                  <option value="silicon_valley">silicon_valley</option>
                  <option value="modern_sidebar">modern_sidebar</option>
                  <option value="executive_grid">executive_grid</option>
                  <option value="ivy_classic">ivy_classic</option>
                  <option value="terminal_dev">terminal_dev</option>
                  <option value="compact_dense">compact_dense</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Font Family</label>
                <select
                  value={form.fontFamily}
                  onChange={(e) => setForm({ ...form, fontFamily: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                >
                  <option value="Inter, sans-serif">Inter</option>
                  <option value="Roboto, sans-serif">Roboto</option>
                  <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                  <option value="Georgia, serif">Georgia</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Accent Color</label>
                <input
                  type="color"
                  value={form.defaultColor}
                  onChange={(e) => setForm({ ...form, defaultColor: e.target.value })}
                  className="w-full h-10 p-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Description</label>
              <textarea
                rows="3"
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold">
                Save Template
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Student Resume Modal */}
      {inspectedResume && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">{inspectedResume.title}</h3>
              <button type="button" onClick={() => setInspectedResume(null)} className="text-neutral-500 p-1">
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="p-5 bg-white text-gray-900 rounded-lg space-y-3">
              <div className="border-b-2 border-blue-600 pb-2">
                <h4 className="text-lg font-bold">{inspectedResume.personalInfo?.fullName || inspectedResume.personalInfo?.name || inspectedResume.studentEmail}</h4>
                <p className="text-gray-600">{inspectedResume.personalInfo?.email} • {inspectedResume.personalInfo?.phone}</p>
              </div>
              {inspectedResume.summary && (
                <div>
                  <strong className="text-blue-600 uppercase">Summary</strong>
                  <p className="mt-0.5 text-gray-700">{inspectedResume.summary}</p>
                </div>
              )}
              <div>
                <strong className="text-blue-600 uppercase">Experience ({inspectedResume.experience?.length || 0})</strong>
                {(inspectedResume.experience || []).map((e, i) => (
                  <div key={i} className="mt-1 border-l-2 border-blue-200 pl-2">
                    <div className="font-bold">{e.role || e.jobTitle} — {e.company}</div>
                    <div className="text-gray-600">{e.description}</div>
                  </div>
                ))}
              </div>
              <div>
                <strong className="text-blue-600 uppercase">Projects ({inspectedResume.projects?.length || 0})</strong>
                {(inspectedResume.projects || []).map((p, i) => (
                  <div key={i} className="mt-1 border-l-2 border-purple-200 pl-2">
                    <div className="font-bold">{p.title}</div>
                    <div className="text-gray-600">{p.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
