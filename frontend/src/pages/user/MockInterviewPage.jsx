import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import UserSidebar from '../../components/layout/UserSidebar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

function formatTimer(seconds = 0) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatDurationReadable(seconds = 0) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
}

function difficultyBadgeClass(diff) {
  if (diff === 'Easy') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
  if (diff === 'Hard') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
  return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
}

export default function MockInterviewPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [view, setView] = useState('browse'); // 'browse' | 'session' | 'summary'
  const [browseTab, setBrowseTab] = useState('available'); // 'available' | 'history'

  const [interviews, setInterviews] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loadingInterviews, setLoadingInterviews] = useState(true);
  const [loadingAttempts, setLoadingAttempts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Active interview session state
  const [activeInterview, setActiveInterview] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastSummary, setLastSummary] = useState(null);

  // Past attempt detail modal
  const [viewingAttempt, setViewingAttempt] = useState(null);

  // Voice-to-text (Web Speech API)
  const SpeechRecognition =
    typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const speechSupported = Boolean(SpeechRecognition);
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef(null);
  const submittedRef = useRef(false);
  const startTimeRef = useRef(null);
  const endTimeRef = useRef(null);
  const qIdxRef = useRef(0);

  useEffect(() => {
    qIdxRef.current = qIdx;
  }, [qIdx]);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  const fetchInterviews = useCallback(async () => {
    setLoadingInterviews(true);
    const res = await TechPrepAPI.getInterviews(true);
    if (res?.success && Array.isArray(res.interviews)) {
      setInterviews(res.interviews);
    }
    setLoadingInterviews(false);
  }, []);

  const fetchUserAttempts = useCallback(async () => {
    if (!user?.email) return;
    setLoadingAttempts(true);
    const res = await TechPrepAPI.getUserInterviewAttempts(user.email);
    if (res?.success && Array.isArray(res.attempts)) {
      setAttempts(res.attempts);
    }
    setLoadingAttempts(false);
  }, [user?.email]);

  useEffect(() => {
    if (!user?.email) return;
    fetchInterviews();
    fetchUserAttempts();
  }, [user?.email, fetchInterviews, fetchUserAttempts]);

  const stopSpeechRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // fail silently
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeechRecognition();
    };
  }, [stopSpeechRecognition]);

  const submitInterview = useCallback(
    async (isAutoExpire = false) => {
      if (submittedRef.current || !activeInterview || !user) return;
      submittedRef.current = true;
      setSubmitting(true);
      stopSpeechRecognition();

      const questions = activeInterview.questions || [];
      const formattedAnswers = questions.map((q, idx) => ({
        questionText: q.questionText,
        userAnswer: String(answersMap[idx] || '').trim()
      }));

      const answeredCount = formattedAnswers.filter((a) => a.userAnswer.length > 0).length;
      const timeTakenSeconds = startTimeRef.current
        ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
        : (activeInterview.durationMinutes || 15) * 60;

      const payload = {
        interviewId: activeInterview._id,
        interviewTitle: activeInterview.title,
        category: activeInterview.category || 'General',
        studentName: user.name || 'Student',
        studentEmail: user.email,
        answers: formattedAnswers,
        answeredCount,
        totalQuestions: questions.length,
        timeTakenSeconds,
        status: 'Completed'
      };

      const res = await TechPrepAPI.submitInterviewAttempt(payload);
      setSubmitting(false);

      if (res?.success && res.attempt) {
        setLastSummary(res.attempt);
        setAttempts((prev) => [res.attempt, ...prev]);
        setView('summary');
        showToast(
          isAutoExpire
            ? 'Time expired — interview submitted & saved to MongoDB Atlas'
            : 'Interview submitted & saved to MongoDB Atlas',
          'success'
        );
      } else {
        submittedRef.current = false;
        showToast(res?.message || 'Failed to submit interview attempt. Please try again.', 'error');
      }
    },
    [activeInterview, answersMap, showToast, stopSpeechRecognition, user]
  );

  // Wall-clock accurate countdown timer during active session
  useEffect(() => {
    if (view !== 'session') return;
    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + (Number(activeInterview?.durationMinutes) || 15) * 60 * 1000;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        submitInterview(true);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [view, activeInterview?.durationMinutes, submitInterview]);

  const startInterviewSession = (interview) => {
    if (!interview?.questions?.length) {
      showToast('This interview has no questions configured yet.', 'warning');
      return;
    }
    stopSpeechRecognition();
    submittedRef.current = false;
    setActiveInterview(interview);
    setQIdx(0);
    setAnswersMap({});
    const durationSec = (Number(interview.durationMinutes) || 15) * 60;
    setTimeLeft(durationSec);
    startTimeRef.current = Date.now();
    endTimeRef.current = startTimeRef.current + durationSec * 1000;
    setView('session');
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening) {
      stopSpeechRecognition();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let spoken = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            spoken += event.results[i][0].transcript + ' ';
          }
        }
        const cleaned = spoken.trim();
        if (cleaned) {
          const targetIdx = qIdxRef.current;
          setAnswersMap((prev) => {
            const existing = prev[targetIdx] || '';
            const sep = existing && !existing.endsWith(' ') ? ' ' : '';
            return { ...prev, [targetIdx]: `${existing}${sep}${cleaned}` };
          });
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleQuestionSwitch = (nextIdx) => {
    stopSpeechRecognition();
    setQIdx(nextIdx);
  };

  const categories = useMemo(() => {
    const set = new Set(['All']);
    interviews.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set);
  }, [interviews]);

  const filteredInterviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return interviews.filter((item) => {
      const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
      const matchesQuery =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [interviews, searchQuery, categoryFilter]);

  if (!user) return null;

  const questions = activeInterview?.questions || [];
  const currentQuestion = questions[qIdx];
  const answeredSoFar = questions.filter((_, idx) => String(answersMap[idx] || '').trim().length > 0).length;

  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex antialiased bg-grid-pattern">
      <UserSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-h-screen max-w-full overflow-x-hidden">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-surface-primary/85 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800/80 w-full">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                aria-label="Open menu"
              >
                <i className="fas fa-bars" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20 flex items-center justify-center shrink-0">
                  <i className="fas fa-microphone-lines text-xs" />
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 leading-none">Student Portal</div>
                  <div className="text-sm font-bold text-neutral-900 dark:text-white truncate max-w-[200px] sm:max-w-none mt-0.5">
                    {view === 'session' ? `Active Interview • ${activeInterview?.title}` : 'Mock Interview Studio'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {view === 'session' && (
                <>
                  <div
                    className={`px-3 py-1 rounded-full border font-mono text-xs font-bold flex items-center gap-1.5 ${
                      timeLeft < 60
                        ? 'bg-rose-500/15 text-rose-500 border-rose-500/40 animate-pulse'
                        : timeLeft < 180
                        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                        : 'bg-blue-500/10 text-blue-500 border-blue-500/25'
                    }`}
                  >
                    <i className="far fa-clock text-[11px]" />
                    <span>{formatTimer(timeLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeechRecognition();
                      setView('browse');
                      setActiveInterview(null);
                    }}
                    className="px-3 py-1 rounded-full text-xs font-semibold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    Exit Session
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs"
                aria-label="Toggle theme"
              >
                <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
              </button>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1 w-full max-w-6xl mx-auto space-y-6">
          {/* BROWSE VIEW: AVAILABLE INTERVIEWS + MY ATTEMPTS */}
          {view === 'browse' && (
            <div className="space-y-6 text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Mock Interviews</h1>
                  <p className="text-xs text-neutral-500 mt-1">
                    Practice real technical &amp; HR interview questions under timed conditions and track feedback.
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated p-1 self-start">
                  <button
                    type="button"
                    onClick={() => setBrowseTab('available')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                      browseTab === 'available'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    <i className="fas fa-microphone-lines" />
                    Available Interviews ({interviews.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrowseTab('history')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                      browseTab === 'history'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    <i className="fas fa-clock-rotate-left" />
                    My Interview Attempts ({attempts.length})
                  </button>
                </div>
              </div>

              {/* SUB-VIEW 1: AVAILABLE INTERVIEWS */}
              {browseTab === 'available' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {categories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            categoryFilter === cat
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-neutral-600 dark:text-neutral-400 hover:border-blue-500/40'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search interviews..."
                        className="w-full sm:w-60 p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={fetchInterviews}
                        className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        title="Refresh"
                      >
                        <i className={`fas fa-sync-alt ${loadingInterviews ? 'fa-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {loadingInterviews ? (
                    <div className="p-10 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-center text-xs text-neutral-500 font-mono">
                      Loading active mock interviews...
                    </div>
                  ) : filteredInterviews.length === 0 ? (
                    <div className="p-12 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-surface-elevated text-center space-y-2">
                      <i className="fas fa-microphone-slash text-3xl text-neutral-400" />
                      <h3 className="text-sm font-bold">No mock interviews available yet</h3>
                      <p className="text-xs text-neutral-500 max-w-md mx-auto">
                        Check back soon — interviews added by your admin team appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredInterviews.map((item) => (
                        <div
                          key={item._id}
                          className="group p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-blue-500/40 transition-all flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold">
                                  {item.category || 'General'}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full border font-bold ${difficultyBadgeClass(
                                    item.difficulty
                                  )}`}
                                >
                                  {item.difficulty || 'Medium'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-neutral-500">
                                <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                                  <i className="far fa-clock mr-1" />
                                  {item.durationMinutes || 15}m
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 font-semibold">
                                  {item.questions?.length || 0} Qs
                                </span>
                              </div>
                            </div>

                            <h3 className="text-sm font-bold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {item.title}
                            </h3>
                            <p className="text-xs text-neutral-500 line-clamp-2">
                              {item.description || 'Structured mock interview session with timed response tracking.'}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => startInterviewSession(item)}
                            className="w-full py-2.5 text-xs font-semibold rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                          >
                            Start Interview
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-VIEW 2: MY INTERVIEW ATTEMPTS */}
              {browseTab === 'history' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-mono">
                      Past Interview Attempts ({attempts.length})
                    </h2>
                    <button
                      type="button"
                      onClick={fetchUserAttempts}
                      className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      <i className={`fas fa-sync-alt mr-1.5 ${loadingAttempts ? 'fa-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {loadingAttempts ? (
                    <div className="p-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-center text-xs text-neutral-500 font-mono">
                      Loading your attempt history...
                    </div>
                  ) : attempts.length === 0 ? (
                    <div className="p-12 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-surface-elevated text-center space-y-2">
                      <i className="fas fa-clipboard-list text-3xl text-neutral-400" />
                      <h3 className="text-sm font-bold">No attempts yet</h3>
                      <p className="text-xs text-neutral-500">
                        Start a mock interview from the Available Interviews tab to build your history.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-surface-secondary text-neutral-500 font-mono border-b border-neutral-200 dark:border-neutral-800">
                          <tr>
                            <th className="py-3 px-4">Interview Title</th>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4">Answered</th>
                            <th className="py-3 px-4">Time Taken</th>
                            <th className="py-3 px-4">Review &amp; Score</th>
                            <th className="py-3 px-4 text-right">Transcript</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                          {attempts.map((a) => {
                            const hasScore = a.adminScore !== null && a.adminScore !== undefined;
                            const hasFeedback = Boolean(a.adminFeedback && a.adminFeedback.trim());
                            return (
                              <tr key={a._id} className="hover:bg-surface-secondary/50 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="font-bold">{a.interviewTitle || 'Mock Interview'}</div>
                                  {a.category && (
                                    <span className="text-[10px] font-mono text-blue-500">{a.category}</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-[11px] font-mono text-neutral-500">
                                  {a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}
                                </td>
                                <td className="py-3 px-4 font-mono">
                                  {a.answeredCount ?? 0} / {a.totalQuestions ?? a.answers?.length ?? 0}
                                </td>
                                <td className="py-3 px-4 font-mono">{formatDurationReadable(a.timeTakenSeconds)}</td>
                                <td className="py-3 px-4">
                                  {hasScore || hasFeedback ? (
                                    <div className="space-y-0.5">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                        {hasScore ? `Score: ${a.adminScore}/100` : 'Reviewed'}
                                      </span>
                                      {hasFeedback && (
                                        <p className="text-[11px] text-neutral-500 line-clamp-1 max-w-xs">
                                          {a.adminFeedback}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                                      {a.status || 'Completed'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setViewingAttempt(a)}
                                    className="px-3 py-1.5 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-semibold transition-colors"
                                  >
                                    View My Answers
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* INTERACTIVE INTERVIEW SESSION VIEW */}
          {view === 'session' && activeInterview && currentQuestion && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
              <div className="lg:col-span-8 bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                      Question {qIdx + 1} of {questions.length}
                    </span>
                    {currentQuestion.topic && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-purple-500/10 text-purple-500 border border-purple-500/20">
                        {currentQuestion.topic}
                      </span>
                    )}
                  </div>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                        isListening
                          ? 'bg-rose-500/15 text-rose-500 border-rose-500/35 animate-pulse'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-blue-500/40'
                      }`}
                    >
                      <i className={`fas ${isListening ? 'fa-microphone-slash' : 'fa-microphone'}`} />
                      {isListening ? 'Stop Dictation' : 'Voice Answer'}
                    </button>
                  )}
                </div>

                {/* Progress bar */}
                <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-1.5">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${Math.round(((qIdx + 1) / questions.length) * 100)}%` }}
                  />
                </div>

                <div className="text-sm sm:text-base font-bold leading-relaxed">
                  {currentQuestion.questionText}
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] font-mono uppercase text-neutral-500 font-bold">
                    Your Answer
                  </label>
                  <textarea
                    rows={8}
                    value={answersMap[qIdx] || ''}
                    onChange={(e) =>
                      setAnswersMap((prev) => ({
                        ...prev,
                        [qIdx]: e.target.value
                      }))
                    }
                    placeholder="Type your structured answer here (or use Voice Answer if supported by your browser)..."
                    className="w-full p-3.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => handleQuestionSwitch(Math.max(0, qIdx - 1))}
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold disabled:opacity-40 hover:bg-surface-secondary transition-colors"
                  >
                    Previous
                  </button>

                  {qIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => handleQuestionSwitch(Math.min(questions.length - 1, qIdx + 1))}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitInterview(false)}
                      className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                    >
                      {submitting ? 'Saving to Atlas...' : 'Submit Interview'}
                    </button>
                  )}
                </div>
              </div>

              {/* Right Sidebar: Question Navigator & Submit */}
              <div className="lg:col-span-4 bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-4 h-fit">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase font-mono text-neutral-500">Question Navigator</h3>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {answeredSoFar}/{questions.length} answered
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {questions.map((_, i) => {
                    const answered = Boolean(answersMap[i] && answersMap[i].trim());
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleQuestionSwitch(i)}
                        className={`h-9 rounded-xl font-mono text-xs font-bold border transition-all ${
                          i === qIdx
                            ? 'border-blue-500 bg-blue-600 text-white shadow-sm ring-2 ring-blue-500/25'
                            : answered
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                            : 'border-neutral-200 dark:border-neutral-800 bg-surface-secondary/50 hover:border-neutral-400'
                        }`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-3 pt-1 text-[10px] font-mono text-neutral-500">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-600" /> Current
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Answered
                  </span>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitInterview(false)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Interview'}
                </button>
              </div>
            </div>
          )}

          {/* COMPLETION SUMMARY VIEW */}
          {view === 'summary' && lastSummary && (
            <div className="max-w-lg mx-auto bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 shadow-2xl text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                <i className="fas fa-circle-check" />
                Saved to MongoDB Atlas
              </div>

              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">{lastSummary.interviewTitle}</h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Your responses have been recorded and are available for admin review.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-surface-secondary/70 border border-neutral-200 dark:border-neutral-800">
                  <div className="text-[10px] font-mono uppercase text-neutral-400">Answered</div>
                  <div className="font-bold font-mono mt-0.5">
                    {lastSummary.answeredCount}/{lastSummary.totalQuestions}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary/70 border border-neutral-200 dark:border-neutral-800">
                  <div className="text-[10px] font-mono uppercase text-neutral-400">Time Taken</div>
                  <div className="font-bold font-mono mt-0.5">
                    {formatDurationReadable(lastSummary.timeTakenSeconds)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary/70 border border-neutral-200 dark:border-neutral-800">
                  <div className="text-[10px] font-mono uppercase text-neutral-400">Status</div>
                  <div className="font-bold font-mono mt-0.5 text-blue-500">{lastSummary.status}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setView('browse');
                    setBrowseTab('available');
                    setActiveInterview(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-surface-secondary transition-colors"
                >
                  All Interviews
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('browse');
                    setBrowseTab('history');
                    setActiveInterview(null);
                    fetchUserAttempts();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                >
                  View My Attempts
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* VIEW MY ANSWERS MODAL */}
      {viewingAttempt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto text-xs text-left animate-modal-scale-in">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <div>
                <h3 className="text-base font-extrabold">{viewingAttempt.interviewTitle}</h3>
                <p className="text-[11px] text-neutral-500 font-mono mt-1">
                  {viewingAttempt.createdAt ? new Date(viewingAttempt.createdAt).toLocaleString() : ''} •{' '}
                  {viewingAttempt.answeredCount ?? 0}/{viewingAttempt.totalQuestions ?? 0} answered •{' '}
                  {formatDurationReadable(viewingAttempt.timeTakenSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingAttempt(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <i className="fas fa-times" />
              </button>
            </div>

            {(viewingAttempt.adminScore !== null && viewingAttempt.adminScore !== undefined) ||
            (viewingAttempt.adminFeedback && viewingAttempt.adminFeedback.trim()) ? (
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold uppercase text-emerald-500">Admin Review</span>
                  {viewingAttempt.adminScore !== null && viewingAttempt.adminScore !== undefined && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-mono font-bold">
                      Score: {viewingAttempt.adminScore}/100
                    </span>
                  )}
                </div>
                {viewingAttempt.adminFeedback && (
                  <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap">
                    {viewingAttempt.adminFeedback}
                  </p>
                )}
              </div>
            ) : null}

            <div className="space-y-3">
              <h4 className="font-mono font-bold uppercase text-neutral-400">Your Responses</h4>
              {(viewingAttempt.answers || []).map((ans, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-2"
                >
                  <div className="font-bold">
                    <span className="font-mono text-blue-500 mr-1.5">Q{idx + 1}.</span>
                    {ans.questionText}
                  </div>
                  <div className="p-3 rounded-lg bg-surface-primary border border-neutral-200 dark:border-neutral-800 whitespace-pre-wrap leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {ans.userAnswer && ans.userAnswer.trim() ? (
                      ans.userAnswer
                    ) : (
                      <span className="italic text-neutral-400">No answer submitted.</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setViewingAttempt(null)}
                className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
