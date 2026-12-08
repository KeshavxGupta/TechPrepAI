import React, { useCallback, useEffect, useRef, useState } from 'react';
import UserSidebar from '../../components/layout/UserSidebar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link, useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const MAX_WARNINGS = 3;

export default function QuizUserPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { search, navigate } = useRouter();
  const { showToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [view, setView] = useState('selector'); // selector | instructions | exam | result
  const [quizzes, setQuizzes] = useState([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [history, setHistory] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);

  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState({});
  const [warnings, setWarnings] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [resultSummary, setResultSummary] = useState(null);
  const [codeOutput, setCodeOutput] = useState(null);
  const [runningCode, setRunningCode] = useState(false);

  const submittedRef = useRef(false);
  const lastWarnRef = useRef(0);
  const startTimeRef = useRef(null);
  const endTimeRef = useRef(null);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!user?.email) return;
    let cancelled = false;
    const quizIdParam = new URLSearchParams(search).get('quizId');

    setLoadingQuizzes(true);
    TechPrepAPI.getQuizzes()
      .then((res) => {
        if (!cancelled && res?.success && Array.isArray(res.quizzes)) {
          setQuizzes(res.quizzes.map((q) => ({ ...q, id: q.customId || q._id || q.id })));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingQuizzes(false);
      });

    TechPrepAPI.getStudentQuizResults(user.email).then((res) => {
      if (!cancelled && res?.success && Array.isArray(res.results)) {
        setHistory(res.results);
      }
    });

    if (quizIdParam) {
      TechPrepAPI.getQuizById(quizIdParam).then((res) => {
        if (!cancelled && res?.success && res.quiz) {
          const q = { ...res.quiz, id: res.quiz.customId || res.quiz._id || res.quiz.id };
          setActiveQuiz(q);
          setView('instructions');
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [user?.email, search]);

  const finishExam = useCallback(
    async (reason = 'Normal Submission', forcedFail = false, overrideWarnings = warnings) => {
      if (submittedRef.current || !activeQuiz || !user) return;
      submittedRef.current = true;

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      const questions = activeQuiz.questions || [];
      const total = questions.length || 1;
      let score = 0;

      if (!forcedFail) {
        questions.forEach((q, idx) => {
          if ((q.questionType || q.type) === 'coding') {
            if (answers[idx]?.passed) score++;
          } else if (Number(answers[idx]) === Number(q.correctIndex ?? q.correctOption ?? q.answer)) {
            score++;
          }
        });
      }

      const percentage = forcedFail ? 0 : Math.round((score / total) * 100);
      const passed = !forcedFail && percentage >= (activeQuiz.passPercentage || 70);
      const timeSpentSeconds = startTimeRef.current
        ? Math.round((Date.now() - startTimeRef.current) / 1000)
        : 0;

      const payload = {
        studentEmail: user.email,
        studentName: user.name || 'Student',
        quizId: activeQuiz.id,
        customId: activeQuiz.customId || activeQuiz.id,
        quizTitle: activeQuiz.title,
        score,
        totalQuestions: total,
        percentage,
        passed,
        status: passed ? 'PASSED' : 'FAILED',
        timeSpentSeconds,
        violations: overrideWarnings,
        submissionReason: reason,
        userAnswers: Object.entries(answers).map(([k, v]) => ({ questionIdx: Number(k), answer: v }))
      };

      await TechPrepAPI.submitQuizResult(payload);
      setResultSummary(payload);
      setHistory((prev) => [payload, ...prev]);
      setView('result');
    },
    [activeQuiz, answers, user, warnings]
  );

  // Wall-clock accurate countdown timer
  useEffect(() => {
    if (view !== 'exam') return;
    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + (activeQuiz?.timeLimit || 10) * 60 * 1000;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        finishExam('Time Expired');
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [view, activeQuiz?.timeLimit, finishExam]);

  // Proctoring: tab switch / blur / visibilitychange
  useEffect(() => {
    if (view !== 'exam') return;

    const triggerStrike = (msg) => {
      const now = Date.now();
      if (now - lastWarnRef.current < 2000 || submittedRef.current) return;
      lastWarnRef.current = now;
      setWarnings((prev) => {
        const next = prev + 1;
        if (next >= MAX_WARNINGS) {
          showToast(`Strike ${next}/${MAX_WARNINGS}: Exam terminated!`, 'error');
          finishExam(`Terminated: ${msg} (${MAX_WARNINGS} Strikes)`, true, next);
        } else {
          showToast(`Proctor Warning (${next}/${MAX_WARNINGS}): ${msg}`, 'warning');
        }
        return next;
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') triggerStrike('Tab switched away');
    };
    const onBlur = () => triggerStrike('Window focus lost');

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, [view, finishExam, showToast]);

  if (!user) return null;

  const startExam = () => {
    if (!activeQuiz) return;
    submittedRef.current = false;
    setQIdx(0);
    setAnswers({});
    setFlags({});
    setWarnings(0);
    setCodeOutput(null);
    const limitSec = (activeQuiz.timeLimit || 10) * 60;
    setTimeLeft(limitSec);
    startTimeRef.current = Date.now();
    endTimeRef.current = startTimeRef.current + limitSec * 1000;
    document.documentElement.requestFullscreen?.().catch(() => {});
    setView('exam');
  };

  const handleRunQuizCode = async (question) => {
    const selectedLang = answers[qIdx]?.language || question.language || 'javascript';
    const fallbackCode = question.templates?.[selectedLang] ?? question.boilerplateCode ?? '';
    const code = answers[qIdx]?.code ?? fallbackCode;
    setRunningCode(true);
    try {
      const res = await TechPrepAPI.runDsaCode({
        problemId: question.slug || question.problemSlug || question.problemId || 'two-sum',
        problemTitle: question.title || 'Quiz Coding',
        studentEmail: user.email,
        language: selectedLang,
        code,
        source: 'quiz',
        testCases: question.testCases || []
      });
      const result = res?.result || res;
      setCodeOutput(result);
      const passed = result?.status === 'Accepted';
      setAnswers((prev) => ({
        ...prev,
        [qIdx]: { ...(prev[qIdx] || {}), language: selectedLang, code, passed }
      }));
    } finally {
      setRunningCode(false);
    }
  };

  const questions = activeQuiz?.questions || [];
  const currentQ = questions[qIdx];
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');

  return (
    <div className="bg-surface-primary text-neutral-900 dark:text-neutral-100 min-h-screen flex antialiased bg-grid-pattern">
      <UserSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-h-screen max-w-full overflow-x-hidden">
        <header className="sticky top-0 z-20 bg-surface-primary/85 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800/80 w-full">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors" aria-label="Open menu">
                <i className="fas fa-bars" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20 flex items-center justify-center shrink-0">
                  <i className="fas fa-clipboard-question text-xs" />
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 leading-none">Student Portal</div>
                  <div className="text-sm font-bold text-neutral-900 dark:text-white truncate mt-0.5">
                    {view === 'exam' ? `Proctored Exam • ${activeQuiz?.title}` : 'Tech Hub Quiz Zone'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {view === 'exam' && (
                <>
                  <div
                    className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold border flex items-center gap-1.5 ${
                      warnings === 0
                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                        : warnings >= MAX_WARNINGS - 1
                        ? 'bg-rose-500/15 text-rose-500 border-rose-500/35 animate-pulse'
                        : 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        warnings === 0 ? 'bg-emerald-500' : warnings >= MAX_WARNINGS - 1 ? 'bg-rose-500' : 'bg-amber-500'
                      }`}
                    />
                    PROCTOR • {warnings}/{MAX_WARNINGS} Strikes
                  </div>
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
                    <span>
                      {mins}:{secs}
                    </span>
                  </div>
                  <button
                    onClick={() => finishExam('Early Exit by Student', true)}
                    className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 transition-colors"
                  >
                    Exit &amp; Fail
                  </button>
                </>
              )}
              <button onClick={toggleTheme} className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs">
                <i className={`fas ${isDark ? 'fa-sun text-amber-400' : 'fa-moon text-slate-700'}`} />
              </button>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 flex-1 w-full max-w-6xl mx-auto">
          {view === 'selector' && (
            <div className="space-y-8 text-left">
              <div>
                <h1 className="text-2xl font-extrabold">Tech Hub Quiz Zone</h1>
                <p className="text-xs text-neutral-500 mt-1">Select an assessment to start a timed, proctored session.</p>
              </div>
              {loadingQuizzes ? (
                <div className="p-10 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-center text-xs text-neutral-500 font-mono">
                  Loading available quizzes...
                </div>
              ) : quizzes.length === 0 ? (
                <div className="p-12 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-surface-elevated text-center space-y-2">
                  <i className="fas fa-clipboard-question text-3xl text-neutral-400" />
                  <h3 className="text-sm font-bold">No assessments available yet</h3>
                  <p className="text-xs text-neutral-500">Quizzes published by your admin team will appear here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.map((q) => (
                  <div
                    key={q.id}
                    className="group p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm hover:-translate-y-0.5 hover:shadow-md hover:border-blue-500/40 transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold">
                            {q.questions?.length || 0} Qs
                          </span>
                          {(q.category || q.topic) && (
                            <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 font-semibold">
                              {q.category || q.topic}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-neutral-500">
                          <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                            <i className="far fa-clock mr-1" />
                            {q.timeLimit}m
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                            Pass {q.passPercentage || 70}%
                          </span>
                        </div>
                      </div>
                      <h3 className="text-sm font-bold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {q.title}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-1.5 line-clamp-2">{q.description}</p>
                    </div>
                    <button
                      onClick={() => {
                        setActiveQuiz(q);
                        setView('instructions');
                      }}
                      className="w-full py-2.5 text-xs font-semibold rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                    >
                      Start Assessment
                    </button>
                  </div>
                ))}
                </div>
              )}

              {history.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-mono">Recent Attempts</h2>
                  <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface-secondary text-neutral-500 font-mono border-b border-neutral-200 dark:border-neutral-800">
                        <tr>
                          <th className="py-2.5 px-4">Quiz</th>
                          <th className="py-2.5 px-4">Score</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4">Strikes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {history.slice(0, 10).map((h, i) => (
                          <tr key={h._id || i}>
                            <td className="py-2.5 px-4 font-semibold">{h.quizTitle}</td>
                            <td className="py-2.5 px-4 font-mono">{h.score}/{h.totalQuestions} ({h.percentage}%)</td>
                            <td className="py-2.5 px-4">
                              <span className={`font-bold ${h.passed ? 'text-emerald-500' : 'text-rose-500'}`}>{h.status}</span>
                            </td>
                            <td className="py-2.5 px-4 font-mono">{h.violations || 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {view === 'instructions' && activeQuiz && (
            <div className="max-w-2xl mx-auto bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 sm:p-8 shadow-2xl space-y-6 text-left">
              <div className="border-b border-neutral-200 dark:border-neutral-800 pb-4">
                <h1 className="text-xl font-extrabold">{activeQuiz.title}</h1>
                <p className="text-xs text-neutral-500 mt-1">{activeQuiz.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800">
                  <div className="font-bold">Time Limit</div>
                  <div className="text-neutral-500 mt-1">{activeQuiz.timeLimit} minutes (auto-submits)</div>
                </div>
                <div className="p-4 rounded-lg bg-surface-secondary border border-neutral-200 dark:border-neutral-800">
                  <div className="font-bold">Pass Criteria</div>
                  <div className="text-neutral-500 mt-1">Minimum {activeQuiz.passPercentage}% required</div>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 text-xs space-y-1.5">
                <div className="font-bold text-rose-500">Strict Proctoring Rules</div>
                <ul className="list-disc list-inside text-[11px] text-neutral-500 space-y-1">
                  <li>Switching tabs or losing window focus logs a security strike.</li>
                  <li>3 strikes automatically terminate and fail the assessment.</li>
                </ul>
              </div>
              <div className="flex justify-between pt-2">
                <button onClick={() => setView('selector')} className="px-4 py-2 text-xs font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700">
                  Cancel
                </button>
                <button onClick={startExam} className="px-6 py-2.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white">
                  Enter Proctored Session
                </button>
              </div>
            </div>
          )}

          {view === 'exam' && currentQ && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
              <div className="lg:col-span-8 bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3.5">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                    Question {qIdx + 1} of {questions.length}
                  </span>
                  <button
                    onClick={() => setFlags((f) => ({ ...f, [qIdx]: !f[qIdx] }))}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      flags[qIdx]
                        ? 'border-amber-500/40 text-amber-500 bg-amber-500/10'
                        : 'border-neutral-300 dark:border-neutral-700 text-neutral-500 hover:border-amber-500/40'
                    }`}
                  >
                    <i className="fas fa-flag mr-1" /> {flags[qIdx] ? 'Flagged' : 'Flag'}
                  </button>
                </div>

                <div className="text-sm sm:text-base font-semibold leading-relaxed">
                  {currentQ.text || currentQ.question || currentQ.title || currentQ.prompt}
                </div>

                {(currentQ.questionType || currentQ.type) === 'coding' ? (
                  <div className="space-y-3">
                    {currentQ.templates && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-neutral-500">Language</span>
                        <select
                          value={answers[qIdx]?.language || currentQ.language || 'javascript'}
                          onChange={(e) => {
                            const nextLang = e.target.value;
                            const nextCode = currentQ.templates?.[nextLang] ?? currentQ.boilerplateCode ?? '';
                            setAnswers((prev) => ({
                              ...prev,
                              [qIdx]: { ...(prev[qIdx] || {}), language: nextLang, code: nextCode, passed: false }
                            }));
                          }}
                          className="px-2.5 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary text-xs font-mono"
                        >
                          {Object.keys(currentQ.templates).map((langKey) => (
                            <option key={langKey} value={langKey}>
                              {langKey.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <textarea
                      rows={10}
                      value={
                        answers[qIdx]?.code ??
                        currentQ.templates?.[answers[qIdx]?.language || currentQ.language || 'javascript'] ??
                        currentQ.boilerplateCode ??
                        ''
                      }
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [qIdx]: {
                            ...(prev[qIdx] || {}),
                            language: prev[qIdx]?.language || currentQ.language || 'javascript',
                            code: e.target.value
                          }
                        }))
                      }
                      className="w-full p-3.5 rounded-xl bg-neutral-950 text-neutral-100 font-mono text-xs border border-neutral-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRunQuizCode(currentQ)}
                      disabled={runningCode}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                    >
                      {runningCode ? 'Evaluating...' : 'Run & Verify Code'}
                    </button>
                    {codeOutput && (
                      <div className="p-3 rounded-xl bg-surface-secondary border border-neutral-200 dark:border-neutral-800 text-xs font-mono space-y-1">
                        <div>
                          Status:{' '}
                          <strong className={codeOutput.status === 'Accepted' ? 'text-emerald-500' : 'text-rose-500'}>
                            {codeOutput.status}
                          </strong>
                          {codeOutput.totalCases ? ` (${codeOutput.passedCases || 0}/${codeOutput.totalCases} passed)` : ''}
                        </div>
                        {codeOutput.error && <div className="text-rose-400 text-[11px] whitespace-pre-wrap">{codeOutput.error}</div>}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {(currentQ.options || []).map((opt, oIdx) => {
                      const selected = answers[qIdx] === oIdx;
                      return (
                        <button
                          key={oIdx}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`group w-full text-left p-3.5 rounded-xl border text-xs transition-all flex items-center gap-3 ${
                            selected
                              ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold ring-1 ring-blue-500/30 shadow-sm'
                              : 'border-neutral-200 dark:border-neutral-800 bg-surface-primary/40 hover:border-blue-500/40 hover:bg-surface-secondary/70'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center font-mono text-[11px] font-bold shrink-0 transition-colors ${
                              selected
                                ? 'border-blue-500 bg-blue-600 text-white'
                                : 'border-neutral-300 dark:border-neutral-700 text-neutral-500 group-hover:border-blue-500/40'
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span className="flex-1 leading-relaxed">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-between pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    disabled={qIdx === 0}
                    onClick={() => setQIdx((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold disabled:opacity-40 hover:bg-surface-secondary transition-colors"
                  >
                    Previous
                  </button>
                  {qIdx < questions.length - 1 ? (
                    <button
                      onClick={() => setQIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      onClick={() => finishExam('Normal Submission')}
                      className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                    >
                      Submit Assessment
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-4 bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-4 h-fit">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase font-mono text-neutral-500">Question Navigator</h3>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {Object.keys(answers).length}/{questions.length} done
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {questions.map((_, i) => {
                    const answered = answers[i] !== undefined;
                    return (
                      <button
                        key={i}
                        onClick={() => setQIdx(i)}
                        className={`h-9 rounded-xl font-mono text-xs font-bold border transition-all ${
                          i === qIdx
                            ? 'border-blue-500 bg-blue-600 text-white shadow-sm ring-2 ring-blue-500/25'
                            : flags[i]
                            ? 'border-amber-500/50 bg-amber-500/10 text-amber-500'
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
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Flagged
                  </span>
                </div>
                <button
                  onClick={() => finishExam('Normal Submission')}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                >
                  Finish &amp; Submit
                </button>
              </div>
            </div>
          )}

          {view === 'result' && resultSummary && (
            <div className="max-w-lg mx-auto bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 shadow-2xl text-center space-y-6">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                  resultSummary.passed
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                    : 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${resultSummary.passed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                {resultSummary.status}
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">{resultSummary.quizTitle}</h2>
              <div
                className={`w-28 h-28 mx-auto rounded-full border-4 flex flex-col items-center justify-center ${
                  resultSummary.passed
                    ? 'border-emerald-500/60 bg-emerald-500/5 text-emerald-500'
                    : 'border-rose-500/60 bg-rose-500/5 text-rose-500'
                }`}
              >
                <span className="text-3xl font-extrabold font-mono">{resultSummary.percentage}%</span>
                <span className="text-[10px] font-mono uppercase text-neutral-400">Score</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-surface-secondary/70 border border-neutral-200 dark:border-neutral-800">
                  <div className="text-[10px] font-mono uppercase text-neutral-400">Correct</div>
                  <div className="font-bold font-mono mt-0.5">
                    {resultSummary.score}/{resultSummary.totalQuestions}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary/70 border border-neutral-200 dark:border-neutral-800">
                  <div className="text-[10px] font-mono uppercase text-neutral-400">Strikes</div>
                  <div className="font-bold font-mono mt-0.5">{resultSummary.violations}</div>
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary/70 border border-neutral-200 dark:border-neutral-800">
                  <div className="text-[10px] font-mono uppercase text-neutral-400">Time</div>
                  <div className="font-bold font-mono mt-0.5">{resultSummary.timeSpentSeconds || 0}s</div>
                </div>
              </div>
              <p className="text-xs text-neutral-400">{resultSummary.submissionReason}</p>
              <div className="flex gap-3 justify-center pt-1">
                <button
                  onClick={() => setView('selector')}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-surface-secondary transition-colors"
                >
                  All Quizzes
                </button>
                <Link
                  to="/dashboard?tab=history"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                >
                  View History
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
