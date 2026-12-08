import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const DEFAULT_TEMPLATES = [
  { id: 'silicon_valley', templateId: 'silicon_valley', name: 'Silicon Valley Standard', title: 'Silicon Valley Standard', layoutType: 'silicon_valley', desc: 'Clean single-column ATS classic', defaultColor: '#2563eb', fontFamily: 'Inter, sans-serif' },
  { id: 'modern_sidebar', templateId: 'modern_sidebar', name: 'Modern Accent Sidebar', title: 'Modern Accent Sidebar', layoutType: 'modern_sidebar', desc: 'Two-column split with skill sidebar', defaultColor: '#2563eb', fontFamily: 'Inter, sans-serif' },
  { id: 'terminal_dev', templateId: 'terminal_dev', name: 'Developer Terminal', title: 'Developer Terminal', layoutType: 'terminal_dev', desc: 'Tech-forward monospace header', defaultColor: '#0d9488', fontFamily: "'JetBrains Mono', monospace" }
];

const FONTS = [
  { id: 'Inter, sans-serif', name: 'Inter (Modern Sans)' },
  { id: 'Georgia, serif', name: 'Georgia (Classic Serif)' },
  { id: "'JetBrains Mono', monospace", name: 'JetBrains Mono (Dev)' }
];

const EDITOR_SECTIONS = [
  { id: 'style', label: 'Style', icon: 'fa-palette' },
  { id: 'personal', label: 'Personal', icon: 'fa-user' },
  { id: 'experience', label: 'Experience', icon: 'fa-briefcase' },
  { id: 'projects', label: 'Projects', icon: 'fa-code-branch' },
  { id: 'education', label: 'Education', icon: 'fa-graduation-cap' },
  { id: 'skills', label: 'Skills', icon: 'fa-microchip' }
];

const COLORS = ['#0f172a', '#2563eb', '#059669', '#4f46e5', '#dc2626', '#0d9488', '#7c3aed'];

const SAMPLE_RESUME = {
  title: 'Software Engineer Resume',
  template: 'silicon_valley',
  accentColor: '#2563eb',
  fontFamily: 'Inter, sans-serif',
  personalInfo: {
    name: 'Alex Rivera',
    title: 'Full-Stack Software Engineer',
    email: 'alex.rivera@techprep.dev',
    phone: '+1 (415) 890-2415',
    location: 'San Francisco, CA',
    linkedin: 'linkedin.com/in/alex-rivera-dev',
    github: 'github.com/alexrivera',
    portfolio: 'https://alexrivera.dev'
  },
  summary:
    'Results-driven Full-Stack Engineer with 3+ years of experience architecting distributed cloud systems, React apps, and Node.js microservices. Reduced API latency by 42%.',
  experience: [
    {
      jobTitle: 'Software Engineer II',
      company: 'CloudScale Technologies',
      location: 'San Francisco, CA',
      startDate: 'Jun 2024',
      endDate: 'Present',
      description:
        '• Architected multi-tenant microservices using Node.js and PostgreSQL, reducing response times by 38%.\n• Modernized React frontend, boosting Lighthouse score from 64 to 98.'
    }
  ],
  projects: [
    {
      title: 'Distributed Code Sandbox IDE',
      techStack: 'React, TypeScript, Docker, Redis',
      description: '• Built isolated code execution engine supporting Python, C++, and Java with 200ms turnaround.'
    }
  ],
  education: [
    {
      degree: 'B.S. in Computer Science',
      institution: 'UC Berkeley',
      gradYear: '2024',
      cgpa: '3.88 / 4.0'
    }
  ],
  skills: {
    languages: 'JavaScript, TypeScript, Python, C++, SQL',
    frameworks: 'React, Node.js, Express, Tailwind CSS',
    tools: 'Git, Docker, AWS, MongoDB, Redis',
    coreCS: 'Data Structures & Algorithms, System Design, REST APIs'
  },
  certifications: [{ name: 'AWS Certified Solutions Architect', issuer: 'AWS', year: '2024' }]
};

function compileResumeText(r) {
  const p = r.personalInfo || {};
  return [
    p.name,
    p.title,
    r.summary,
    ...(r.experience || []).map((e) => `${e.jobTitle} ${e.company} ${e.description}`),
    ...(r.projects || []).map((pr) => `${pr.title} ${pr.techStack} ${pr.description}`),
    ...(r.education || []).map((ed) => `${ed.degree} ${ed.institution}`),
    r.skills?.languages,
    r.skills?.frameworks,
    r.skills?.tools,
    r.skills?.coreCS
  ]
    .filter(Boolean)
    .join(' ');
}

export default function ResumeBuilderPage({ embedded = false }) {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [drafts, setDrafts] = useState([]);
  const [resume, setResume] = useState(SAMPLE_RESUME);
  const [mobileTab, setMobileTab] = useState('editor');
  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES);
  const [activeSection, setActiveSection] = useState('personal');
  const [showAllSections, setShowAllSections] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.9);
  const [saving, setSaving] = useState(false);

  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [showAtsModal, setShowAtsModal] = useState(false);
  const [atsLoading, setAtsLoading] = useState(false);
  const [atsResult, setAtsResult] = useState(null);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    TechPrepAPI.getResumeTemplates().then((res) => {
      if (res?.success && Array.isArray(res.templates) && res.templates.length > 0) {
        setTemplates(
          res.templates.map((t) => ({
            ...t,
            id: t.templateId || t._id,
            name: t.title || t.name,
            desc: t.description || t.category || ''
          }))
        );
      }
    });
  }, []);

  useEffect(() => {
    if (!user?.email) return;
    let cancelled = false;
    TechPrepAPI.getUserResumes(user.email).then((res) => {
      if (!cancelled && res?.success && Array.isArray(res.resumes)) {
        setDrafts(res.resumes);
        if (res.resumes.length > 0) {
          const first = res.resumes[0];
          setResume({
            ...SAMPLE_RESUME,
            ...first,
            id: first._id,
            personalInfo: { ...SAMPLE_RESUME.personalInfo, ...(first.personalInfo || {}) },
            skills: { ...SAMPLE_RESUME.skills, ...(first.skills || {}) }
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  if (!user) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await TechPrepAPI.saveResume({
        ...resume,
        id: resume._id || resume.id,
        studentEmail: user.email,
        atsScore: atsResult?.overallScore ?? resume.atsScore ?? 0,
        atsFeedback: atsResult || resume.atsFeedback || {}
      });
      if (res?.success && res.resume) {
        setResume((prev) => ({ ...prev, _id: res.resume._id, id: res.resume._id }));
        setDrafts((prev) => {
          const exists = prev.some((d) => d._id === res.resume._id);
          return exists ? prev.map((d) => (d._id === res.resume._id ? res.resume : d)) : [res.resume, ...prev];
        });
        showToast('Resume saved to cloud!', 'success');
      } else {
        showToast(res?.message || 'Save failed', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDraft = async (id) => {
    const res = await TechPrepAPI.deleteResume(id);
    if (res?.success) {
      setDrafts((prev) => prev.filter((d) => d._id !== id));
      if (resume._id === id) setResume(SAMPLE_RESUME);
      showToast('Draft deleted', 'info');
    }
  };

  const handleAtsScan = async () => {
    setShowAtsModal(true);
    setAtsLoading(true);
    try {
      const res = await TechPrepAPI.scanAts({
        resumeText: compileResumeText(resume),
        targetRole: resume.personalInfo?.title || 'Software Engineer',
        skills: resume.skills
      });
      if (res?.success && res.analysis) {
        setAtsResult(res.analysis);
      } else {
        showToast(res?.message || 'ATS scan failed', 'error');
      }
    } finally {
      setAtsLoading(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(resume.title || 'resume').replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateInfo = (key, val) =>
    setResume((prev) => ({ ...prev, personalInfo: { ...prev.personalInfo, [key]: val } }));

  const updateListItem = (section, idx, key, val) =>
    setResume((prev) => ({
      ...prev,
      [section]: (prev[section] || []).map((item, i) => (i === idx ? { ...item, [key]: val } : item))
    }));

  const addListItem = (section, template) =>
    setResume((prev) => ({ ...prev, [section]: [...(prev[section] || []), template] }));

  const removeListItem = (section, idx) =>
    setResume((prev) => ({ ...prev, [section]: (prev[section] || []).filter((_, i) => i !== idx) }));

  const info = resume.personalInfo || {};
  const accent = resume.accentColor || '#2563eb';
  const activeTemplateObj = templates.find((t) => t.id === (resume.template || 'silicon_valley'));
  const activeLayout = activeTemplateObj?.layoutType || resume.template || 'silicon_valley';

  return (
    <div className={`bg-surface-primary text-neutral-900 dark:text-neutral-100 overflow-x-hidden lg:overflow-hidden flex flex-col antialiased ${embedded ? 'flex-1 min-h-[calc(100vh-3.75rem)] lg:h-[calc(100vh-3.75rem)]' : 'min-h-screen lg:h-screen'}`}>
      {/* Header */}
      <header className="min-h-[3.5rem] py-2 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary/95 subtle-glass px-3 sm:px-4 flex flex-wrap items-center justify-between shrink-0 no-print gap-2">
        <div className="flex items-center gap-3 min-w-0">
          {!embedded && (
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#0D1520] border border-[#00FFC2]/30 flex items-center justify-center shadow-sm">
                <i className="fas fa-shield-halved text-[#00FFC2] text-xs" />
              </div>
              <span className="font-bold text-sm hidden lg:inline">
                TechPrep <span className="text-[#00FFC2]">AI</span>
              </span>
            </Link>
          )}
          <div className="relative flex items-center min-w-0">
            <i className="fas fa-pen text-[10px] text-neutral-400 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={resume.title || ''}
              onChange={(e) => setResume({ ...resume, title: e.target.value })}
              className="pl-7 pr-2.5 py-1.5 rounded-lg border border-transparent hover:border-neutral-200 dark:hover:border-neutral-700 focus:border-blue-500/40 focus:outline-none bg-transparent text-xs font-semibold w-36 sm:w-52 truncate transition-colors"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-600/20 transition-all"
          >
            <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'} text-[11px]`} />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
          <button
            onClick={handleAtsScan}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-600/20 transition-all"
          >
            <i className="fas fa-wand-magic-sparkles text-[11px]" />
            <span>ATS Scan</span>
            {atsResult && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-mono leading-none">
                {atsResult.overallScore}%
              </span>
            )}
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <i className="fas fa-file-pdf text-rose-500 text-[11px]" />
            <span>PDF</span>
          </button>
          <button
            onClick={handleExportJson}
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs transition-colors"
            title="Export JSON"
          >
            <i className="fas fa-download" />
          </button>
          <button
            onClick={() => setShowDraftsModal(true)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <i className="fas fa-folder-open text-amber-500 text-[11px]" />
            <span>Drafts</span>
            <span className="px-1.5 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-700 text-[10px] font-mono leading-none">
              {drafts.length}
            </span>
          </button>
          {!embedded && (
            <>
              <button
                onClick={toggleTheme}
                className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs flex items-center justify-center transition-colors"
              >
                <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
              </button>
              <Link
                to="/dashboard"
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                Dashboard
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden flex justify-around border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary py-1.5 no-print text-xs font-semibold">
        <button onClick={() => setMobileTab('editor')} className={mobileTab === 'editor' ? 'text-blue-500 font-bold' : 'text-neutral-500'}>
          Form Editor
        </button>
        <button onClick={() => setMobileTab('preview')} className={mobileTab === 'preview' ? 'text-blue-500 font-bold' : 'text-neutral-500'}>
          Live Preview
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left: Form Editor */}
        <div
          className={`lg:col-span-5 xl:col-span-5 flex flex-col min-h-0 border-r border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-left no-print ${
            mobileTab === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Section Pill Navigator */}
          <div className="px-4 py-2.5 border-b border-neutral-200 dark:border-neutral-800 bg-surface-secondary/70 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {EDITOR_SECTIONS.map((sec) => {
                const count =
                  sec.id === 'experience'
                    ? (resume.experience || []).length
                    : sec.id === 'projects'
                    ? (resume.projects || []).length
                    : sec.id === 'education'
                    ? (resume.education || []).length
                    : null;
                const active = !showAllSections && activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setShowAllSections(false);
                      setActiveSection(sec.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <i className={`fas ${sec.icon} text-[10px]`} />
                    <span>{sec.label}</span>
                    {count !== null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono leading-none ${
                          active ? 'bg-white/20 text-white' : 'bg-neutral-200 dark:bg-neutral-700'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowAllSections((v) => !v)}
              title={showAllSections ? 'Focus single section' : 'Expand all sections'}
              className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border whitespace-nowrap transition-colors ${
                showAllSections
                  ? 'bg-blue-600/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {showAllSections ? 'Focused' : 'All'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Style Controls */}
            {(showAllSections || activeSection === 'style') && (
              <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/60 space-y-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-neutral-100">
                  <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                    <i className="fas fa-palette text-xs" />
                  </span>
                  <span>Template, Typography &amp; Accent</span>
                </div>

                <div className="space-y-2">
                  <label className="font-semibold text-neutral-500 block">Layout Template</label>
                  <div className="grid grid-cols-1 gap-2">
                    {templates.map((t) => {
                      const selected = (resume.template || 'silicon_valley') === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setResume({
                              ...resume,
                              template: t.id,
                              accentColor: t.defaultColor || resume.accentColor,
                              fontFamily: t.fontFamily || resume.fontFamily
                            })
                          }
                          className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                            selected
                              ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30'
                              : 'border-neutral-200 dark:border-neutral-800 bg-surface-primary hover:border-neutral-300 dark:hover:border-neutral-700'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-neutral-900 dark:text-white">{t.name || t.title}</div>
                            <div className="text-[11px] text-neutral-500">{t.desc || t.description}</div>
                          </div>
                          {selected && <i className="fas fa-circle-check text-blue-500 text-sm" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="font-semibold text-neutral-500 block mb-1.5">Typography</label>
                    <select
                      value={resume.fontFamily || 'Inter, sans-serif'}
                      onChange={(e) => setResume({ ...resume, fontFamily: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                      {FONTS.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-neutral-500 block mb-1.5">Accent Color</label>
                    <div className="flex items-center gap-2 pt-1.5 flex-wrap">
                      {COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setResume({ ...resume, accentColor: c })}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-full transition-transform ${
                            accent === c ? 'ring-2 ring-offset-2 ring-blue-500 scale-110 dark:ring-offset-neutral-900' : 'hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Personal Info */}
            {(showAllSections || activeSection === 'personal') && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/60 p-4 text-xs space-y-4">
                <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-neutral-100">
                  <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                    <i className="fas fa-user text-xs" />
                  </span>
                  <span>Personal Information &amp; Summary</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    ['name', 'Full Name'],
                    ['title', 'Target Role'],
                    ['email', 'Email'],
                    ['phone', 'Phone'],
                    ['location', 'Location'],
                    ['github', 'GitHub'],
                    ['linkedin', 'LinkedIn'],
                    ['portfolio', 'Portfolio URL']
                  ].map(([k, label]) => (
                    <div key={k}>
                      <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">{label}</label>
                      <input
                        placeholder={label}
                        value={info[k] || ''}
                        onChange={(e) => updateInfo(k, e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">Professional Summary</label>
                  <textarea
                    rows={3}
                    placeholder="Concise 2–3 line impact summary..."
                    value={resume.summary || ''}
                    onChange={(e) => setResume({ ...resume, summary: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              </div>
            )}

            {/* Experience */}
            {(showAllSections || activeSection === 'experience') && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/60 p-4 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-neutral-100">
                    <span className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                      <i className="fas fa-briefcase text-xs" />
                    </span>
                    <span>Work Experience</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addListItem('experience', { jobTitle: '', company: '', startDate: '', endDate: '', description: '' })}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <i className="fas fa-plus text-[10px]" /> Add Role
                  </button>
                </div>
                {(resume.experience || []).length === 0 ? (
                  <p className="text-neutral-500 py-4 text-center">No experience added yet. Click &ldquo;Add Role&rdquo; to begin.</p>
                ) : (
                  (resume.experience || []).map((exp, i) => (
                    <div key={i} className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-primary space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input placeholder="Job Title" value={exp.jobTitle || ''} onChange={(e) => updateListItem('experience', i, 'jobTitle', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                        <input placeholder="Company" value={exp.company || ''} onChange={(e) => updateListItem('experience', i, 'company', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                        <input placeholder="Start Date" value={exp.startDate || ''} onChange={(e) => updateListItem('experience', i, 'startDate', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                        <input placeholder="End Date" value={exp.endDate || ''} onChange={(e) => updateListItem('experience', i, 'endDate', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      </div>
                      <textarea rows={3} placeholder="• Quantified impact bullets..." value={exp.description || ''} onChange={(e) => updateListItem('experience', i, 'description', e.target.value)} className="w-full p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      <div className="flex justify-end">
                        <button type="button" onClick={() => removeListItem('experience', i)} className="text-rose-500 hover:text-rose-400 text-[11px] font-medium flex items-center gap-1">
                          <i className="fas fa-trash-can text-[10px]" /> Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Projects */}
            {(showAllSections || activeSection === 'projects') && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/60 p-4 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-neutral-100">
                    <span className="w-7 h-7 rounded-lg bg-violet-500/10 text-violet-500 flex items-center justify-center">
                      <i className="fas fa-code-branch text-xs" />
                    </span>
                    <span>Technical Projects</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addListItem('projects', { title: '', techStack: '', description: '' })}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <i className="fas fa-plus text-[10px]" /> Add Project
                  </button>
                </div>
                {(resume.projects || []).map((proj, i) => (
                  <div key={i} className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-primary space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input placeholder="Project Title" value={proj.title || ''} onChange={(e) => updateListItem('projects', i, 'title', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      <input placeholder="Tech Stack" value={proj.techStack || ''} onChange={(e) => updateListItem('projects', i, 'techStack', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                    </div>
                    <textarea rows={2} placeholder="• Key architecture & results..." value={proj.description || ''} onChange={(e) => updateListItem('projects', i, 'description', e.target.value)} className="w-full p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                    <div className="flex justify-end">
                      <button type="button" onClick={() => removeListItem('projects', i)} className="text-rose-500 hover:text-rose-400 text-[11px] font-medium flex items-center gap-1">
                        <i className="fas fa-trash-can text-[10px]" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Education */}
            {(showAllSections || activeSection === 'education') && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/60 p-4 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-neutral-100">
                    <span className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
                      <i className="fas fa-graduation-cap text-xs" />
                    </span>
                    <span>Education</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addListItem('education', { degree: '', institution: '', gradYear: '', cgpa: '' })}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5 shadow-sm"
                  >
                    <i className="fas fa-plus text-[10px]" /> Add Degree
                  </button>
                </div>
                {(resume.education || []).map((ed, i) => (
                  <div key={i} className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-primary space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input placeholder="Degree" value={ed.degree || ''} onChange={(e) => updateListItem('education', i, 'degree', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      <input placeholder="Institution" value={ed.institution || ''} onChange={(e) => updateListItem('education', i, 'institution', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      <input placeholder="Grad Year" value={ed.gradYear || ''} onChange={(e) => updateListItem('education', i, 'gradYear', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                      <input placeholder="CGPA" value={ed.cgpa || ''} onChange={(e) => updateListItem('education', i, 'cgpa', e.target.value)} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                    </div>
                    <div className="flex justify-end">
                      <button type="button" onClick={() => removeListItem('education', i)} className="text-rose-500 hover:text-rose-400 text-[11px] font-medium flex items-center gap-1">
                        <i className="fas fa-trash-can text-[10px]" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Skills */}
            {(showAllSections || activeSection === 'skills') && (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary/60 p-4 text-xs space-y-3">
                <div className="flex items-center gap-2 font-bold text-neutral-800 dark:text-neutral-100">
                  <span className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                    <i className="fas fa-microchip text-xs" />
                  </span>
                  <span>Technical Skills</span>
                </div>
                <div className="space-y-3">
                  {[
                    ['languages', 'Programming Languages'],
                    ['frameworks', 'Frameworks & Libraries'],
                    ['tools', 'Cloud, DevOps & Tools'],
                    ['coreCS', 'Core CS Fundamentals']
                  ].map(([k, label]) => (
                    <div key={k}>
                      <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">{label}</label>
                      <input
                        placeholder={`e.g. ${label}`}
                        value={resume.skills?.[k] || ''}
                        onChange={(e) =>
                          setResume((prev) => ({ ...prev, skills: { ...(prev.skills || {}), [k]: e.target.value } }))
                        }
                        className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live A4 Studio Preview */}
        <div
          className={`lg:col-span-7 flex flex-col min-h-0 bg-neutral-200/80 dark:bg-neutral-950/80 bg-grid-pattern ${
            mobileTab === 'editor' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Studio Preview Bar */}
          <div className="px-4 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-surface-primary/80 backdrop-blur-sm flex items-center justify-between text-[11px] no-print shrink-0">
            <div className="flex items-center gap-2 text-neutral-500 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>
                A4 Live Preview •{' '}
                {templates.find((t) => t.id === (resume.template || 'silicon_valley'))?.name || 'Silicon Valley Standard'}
              </span>
            </div>
            <div className="flex items-center gap-1 bg-surface-secondary p-0.5 rounded-lg border border-neutral-200 dark:border-neutral-800">
              {[0.75, 0.9, 1].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setPreviewZoom(z)}
                  className={`px-2 py-0.5 rounded-md font-mono transition-colors ${
                    previewZoom === z ? 'bg-blue-600 text-white' : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start">
            <div
              className="w-full max-w-[794px] bg-white text-neutral-900 shadow-2xl rounded-sm text-left min-h-[1040px] origin-top transition-transform duration-200"
              style={{
                fontFamily: resume.fontFamily || 'Inter, sans-serif',
                transform: `scale(${previewZoom})`,
                marginBottom: `${(previewZoom - 1) * 1040}px`
              }}
            >
              {activeLayout === 'modern_sidebar' ? (
                <div className="grid grid-cols-12 min-h-[1040px]">
                  <div className="col-span-4 p-7 text-white space-y-6" style={{ backgroundColor: accent }}>
                    <div>
                      <h1 className="text-xl font-extrabold tracking-tight leading-tight">{info.name || 'Your Name'}</h1>
                      <div className="text-xs font-medium text-white/85 mt-1">{info.title}</div>
                    </div>
                    <div className="space-y-1.5 text-[11px] text-white/90 border-t border-white/20 pt-4">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-white/70 mb-2">Contact</div>
                      {info.email && <div className="break-all">{info.email}</div>}
                      {info.phone && <div>{info.phone}</div>}
                      {info.location && <div>{info.location}</div>}
                      {info.github && <div className="break-all">{info.github}</div>}
                      {info.linkedin && <div className="break-all">{info.linkedin}</div>}
                    </div>
                    {(resume.education || []).length > 0 && (
                      <div className="space-y-2 border-t border-white/20 pt-4 text-[11px]">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/70">Education</div>
                        {resume.education.map((ed, i) => (
                          <div key={i}>
                            <div className="font-bold">{ed.degree}</div>
                            <div className="text-white/85">{ed.institution}</div>
                            <div className="text-white/70 text-[10px]">{ed.gradYear} {ed.cgpa && `• ${ed.cgpa}`}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-2 border-t border-white/20 pt-4 text-[11px]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-white/70">Skills</div>
                      {resume.skills?.languages && <div><strong>Languages:</strong> {resume.skills.languages}</div>}
                      {resume.skills?.frameworks && <div><strong>Frameworks:</strong> {resume.skills.frameworks}</div>}
                      {resume.skills?.tools && <div><strong>Tools:</strong> {resume.skills.tools}</div>}
                      {resume.skills?.coreCS && <div><strong>Core CS:</strong> {resume.skills.coreCS}</div>}
                    </div>
                  </div>
                  <div className="col-span-8 p-8 space-y-5">
                    {resume.summary && (
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2" style={{ color: accent, borderColor: `${accent}40` }}>Profile</h2>
                        <p className="text-xs leading-relaxed text-neutral-700">{resume.summary}</p>
                      </div>
                    )}
                    {(resume.experience || []).length > 0 && (
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2" style={{ color: accent, borderColor: `${accent}40` }}>Experience</h2>
                        <div className="space-y-3">
                          {resume.experience.map((exp, i) => (
                            <div key={i}>
                              <div className="flex justify-between text-xs font-bold text-neutral-900">
                                <span>{exp.jobTitle} — {exp.company}</span>
                                <span className="text-neutral-500 font-normal">{exp.startDate} – {exp.endDate}</span>
                              </div>
                              <p className="text-[11px] text-neutral-700 whitespace-pre-line mt-1 leading-relaxed">{exp.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {(resume.projects || []).length > 0 && (
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2" style={{ color: accent, borderColor: `${accent}40` }}>Projects</h2>
                        <div className="space-y-2.5">
                          {resume.projects.map((p, i) => (
                            <div key={i}>
                              <div className="text-xs font-bold text-neutral-900">
                                {p.title} {p.techStack && <span className="font-normal text-neutral-500">| {p.techStack}</span>}
                              </div>
                              <p className="text-[11px] text-neutral-700 whitespace-pre-line mt-0.5 leading-relaxed">{p.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-8 sm:p-10 space-y-4">
                  <div
                    className={activeLayout === 'terminal_dev' ? 'p-5 rounded-md bg-slate-900 text-white' : 'border-b-2 pb-3'}
                    style={activeLayout === 'terminal_dev' ? {} : { borderColor: accent }}
                  >
                    <h1
                      className="text-2xl font-extrabold tracking-tight"
                      style={{ color: activeLayout === 'terminal_dev' ? '#00FFC2' : accent }}
                    >
                      {activeLayout === 'terminal_dev' ? `> ${info.name || 'Your Name'}` : info.name || 'Your Name'}
                    </h1>
                    <div className={`text-sm font-semibold ${activeLayout === 'terminal_dev' ? 'text-slate-300' : 'text-neutral-700'}`}>
                      {info.title}
                    </div>
                    <div className={`text-[11px] flex flex-wrap gap-x-3 gap-y-1 mt-1.5 ${activeLayout === 'terminal_dev' ? 'text-slate-400 font-mono' : 'text-neutral-600'}`}>
                      {info.email && <span>{info.email}</span>}
                      {info.phone && <span>• {info.phone}</span>}
                      {info.location && <span>• {info.location}</span>}
                      {info.github && <span>• {info.github}</span>}
                      {info.linkedin && <span>• {info.linkedin}</span>}
                    </div>
                  </div>

                  {resume.summary && (
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: accent }}>
                        {activeLayout === 'terminal_dev' ? '// Summary' : 'Summary'}
                      </h2>
                      <p className="text-xs leading-relaxed text-neutral-800">{resume.summary}</p>
                    </div>
                  )}

                  {(resume.experience || []).length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: accent }}>
                        {activeLayout === 'terminal_dev' ? '// Experience' : 'Experience'}
                      </h2>
                      <div className="space-y-2.5">
                        {resume.experience.map((exp, i) => (
                          <div key={i}>
                            <div className="flex justify-between text-xs font-bold">
                              <span>{exp.jobTitle} — {exp.company}</span>
                              <span className="text-neutral-500 font-normal">{exp.startDate} – {exp.endDate}</span>
                            </div>
                            <p className="text-[11px] text-neutral-700 whitespace-pre-line mt-0.5">{exp.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(resume.projects || []).length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: accent }}>
                        {activeLayout === 'terminal_dev' ? '// Projects' : 'Projects'}
                      </h2>
                      <div className="space-y-2">
                        {resume.projects.map((p, i) => (
                          <div key={i}>
                            <div className="text-xs font-bold">
                              {p.title} {p.techStack && <span className="font-normal text-neutral-500">| {p.techStack}</span>}
                            </div>
                            <p className="text-[11px] text-neutral-700 whitespace-pre-line">{p.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(resume.education || []).length > 0 && (
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: accent }}>
                        {activeLayout === 'terminal_dev' ? '// Education' : 'Education'}
                      </h2>
                      {resume.education.map((ed, i) => (
                        <div key={i} className="flex justify-between text-xs">
                          <span><strong>{ed.degree}</strong>, {ed.institution}</span>
                          <span className="text-neutral-600">{ed.gradYear} {ed.cgpa && `• ${ed.cgpa}`}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5" style={{ color: accent }}>
                      {activeLayout === 'terminal_dev' ? '// Technical Skills' : 'Technical Skills'}
                    </h2>
                    <div className="text-[11px] space-y-1 text-neutral-800">
                      {resume.skills?.languages && <div><strong>Languages:</strong> {resume.skills.languages}</div>}
                      {resume.skills?.frameworks && <div><strong>Frameworks:</strong> {resume.skills.frameworks}</div>}
                      {resume.skills?.tools && <div><strong>Tools:</strong> {resume.skills.tools}</div>}
                      {resume.skills?.coreCS && <div><strong>Core CS:</strong> {resume.skills.coreCS}</div>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Drafts Modal */}
      {showDraftsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/75 backdrop-blur-sm no-print">
          <div className="w-full max-w-md bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 text-left space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold">Saved Resume Drafts</h3>
              <button onClick={() => setShowDraftsModal(false)}><i className="fas fa-times" /></button>
            </div>
            {drafts.length === 0 ? (
              <p className="text-xs text-neutral-500">No saved drafts yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {drafts.map((d) => (
                  <div key={d._id} className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 flex justify-between items-center text-xs">
                    <button
                      onClick={() => {
                        setResume({ ...SAMPLE_RESUME, ...d, id: d._id });
                        setShowDraftsModal(false);
                      }}
                      className="font-semibold text-left hover:text-blue-500 flex-1"
                    >
                      {d.title || 'Untitled Resume'}
                    </button>
                    <button onClick={() => handleDeleteDraft(d._id)} className="text-rose-500 ml-2">
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ATS Modal */}
      {showAtsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/75 backdrop-blur-sm no-print">
          <div className="w-full max-w-lg bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 text-left space-y-4 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">ATS Compatibility Report</h3>
              <button onClick={() => setShowAtsModal(false)}><i className="fas fa-times" /></button>
            </div>
            {atsLoading ? (
              <div className="py-10 text-center text-neutral-500 space-y-2">
                <i className="fas fa-spinner fa-spin text-blue-500 text-lg" />
                <p>Scanning resume keywords...</p>
              </div>
            ) : atsResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-surface-secondary border border-neutral-200 dark:border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-neutral-500 uppercase tracking-wider text-[11px]">Overall ATS Match</span>
                    <span className="text-2xl font-extrabold font-mono text-blue-500">{atsResult.overallScore}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        atsResult.overallScore >= 75
                          ? 'bg-emerald-500'
                          : atsResult.overallScore >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, atsResult.overallScore || 0))}%` }}
                    />
                  </div>
                </div>

                <div>
                  <strong className="block mb-1.5 text-neutral-700 dark:text-neutral-200">Matched Keywords</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsResult.matchedKeywords || []).length > 0 ? (
                      atsResult.matchedKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                        >
                          <i className="fas fa-check text-[9px]" />
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-neutral-500">None</span>
                    )}
                  </div>
                </div>

                <div>
                  <strong className="block mb-1.5 text-neutral-700 dark:text-neutral-200">Missing Keywords</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsResult.missingKeywords || []).length > 0 ? (
                      atsResult.missingKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                        >
                          <i className="fas fa-plus text-[9px]" />
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-neutral-500">None</span>
                    )}
                  </div>
                </div>

                <div>
                  <strong className="block mb-1 text-neutral-700 dark:text-neutral-200">Recommendations</strong>
                  <ul className="list-disc list-inside text-neutral-500 space-y-1">
                    {(atsResult.recommendations || []).map((rec, i) => <li key={i}>{rec}</li>)}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
