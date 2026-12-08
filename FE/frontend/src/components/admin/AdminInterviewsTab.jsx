import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const CATEGORIES = ['Frontend', 'Backend', 'MERN', 'DSA', 'System Design', 'HR', 'Full Stack', 'Behavioral'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const EMPTY_QUESTION = () => ({ questionText: '', sampleAnswer: '', topic: '' });

const EMPTY_FORM = () => ({
  id: '',
  title: '',
  category: 'Frontend',
  difficulty: 'Medium',
  durationMinutes: 15,
  description: '',
  isActive: true,
  questions: [EMPTY_QUESTION()]
});

function formatDuration(seconds = 0) {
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

export default function AdminInterviewsTab() {
  const { showToast } = useToast();
  const formRef = useRef(null);

  const [subTab, setSubTab] = useState('manage'); // 'manage' | 'attempts'
  const [interviews, setInterviews] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loadingInterviews, setLoadingInterviews] = useState(true);
  const [loadingAttempts, setLoadingAttempts] = useState(true);

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [attemptSearch, setAttemptSearch] = useState('');
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [feedbackScore, setFeedbackScore] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);

  const loadInterviews = useCallback(async () => {
    setLoadingInterviews(true);
    const res = await TechPrepAPI.getInterviews(false);
    if (res?.success && Array.isArray(res.interviews)) {
      setInterviews(res.interviews);
    } else if (!res?.success) {
      showToast(res?.message || 'Failed to load interviews', 'error');
    }
    setLoadingInterviews(false);
  }, [showToast]);

  const loadAttempts = useCallback(async () => {
    setLoadingAttempts(true);
    const res = await TechPrepAPI.getAllInterviewAttempts();
    if (res?.success && Array.isArray(res.attempts)) {
      setAttempts(res.attempts);
    } else if (!res?.success) {
      showToast(res?.message || 'Failed to load interview attempts', 'error');
    }
    setLoadingAttempts(false);
  }, [showToast]);

  useEffect(() => {
    loadInterviews();
    loadAttempts();
  }, [loadInterviews, loadAttempts]);

  const filteredInterviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return interviews.filter(
      (item) =>
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.difficulty?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
    );
  }, [interviews, searchQuery]);

  const filteredAttempts = useMemo(() => {
    const q = attemptSearch.trim().toLowerCase();
    return attempts.filter(
      (a) =>
        !q ||
        a.studentName?.toLowerCase().includes(q) ||
        a.studentEmail?.toLowerCase().includes(q) ||
        a.interviewTitle?.toLowerCase().includes(q) ||
        a.category?.toLowerCase().includes(q)
    );
  }, [attempts, attemptSearch]);

  const handleAddQuestion = () => {
    setForm((prev) => ({
      ...prev,
      questions: [...prev.questions, EMPTY_QUESTION()]
    }));
  };

  const handleRemoveQuestion = (idx) => {
    setForm((prev) => {
      if (prev.questions.length <= 1) return prev;
      return {
        ...prev,
        questions: prev.questions.filter((_, i) => i !== idx)
      };
    });
  };

  const handleQuestionChange = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.questions];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, questions: next };
    });
  };

  const handleEditInterview = (interview) => {
    setForm({
      id: interview._id,
      title: interview.title || '',
      category: interview.category || 'Frontend',
      difficulty: interview.difficulty || 'Medium',
      durationMinutes: interview.durationMinutes || 15,
      description: interview.description || '',
      isActive: interview.isActive !== false,
      questions:
        Array.isArray(interview.questions) && interview.questions.length > 0
          ? interview.questions.map((q) => ({
              questionText: q.questionText || '',
              sampleAnswer: q.sampleAnswer || '',
              topic: q.topic || ''
            }))
          : [EMPTY_QUESTION()]
    });
    setSubTab('manage');
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleCancelEdit = () => {
    setForm(EMPTY_FORM());
  };

  const handleSubmitInterview = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Interview title is required', 'warning');
      return;
    }

    const validQuestions = form.questions
      .filter((q) => q.questionText.trim().length > 0)
      .map((q) => ({
        questionText: q.questionText.trim(),
        sampleAnswer: q.sampleAnswer.trim(),
        topic: q.topic.trim()
      }));

    if (validQuestions.length === 0) {
      showToast('Please add at least one interview question', 'warning');
      return;
    }

    setSaving(true);
    const payload = {
      title: form.title.trim(),
      category: form.category,
      difficulty: form.difficulty,
      durationMinutes: Math.max(1, Number(form.durationMinutes) || 15),
      description: form.description.trim(),
      isActive: Boolean(form.isActive),
      questions: validQuestions
    };

    const res = form.id
      ? await TechPrepAPI.updateInterview(form.id, payload)
      : await TechPrepAPI.createInterview(payload);

    setSaving(false);

    if (res?.success) {
      showToast(form.id ? 'Interview updated in MongoDB Atlas' : 'Interview created & saved to MongoDB Atlas', 'success');
      setForm(EMPTY_FORM());
      await loadInterviews();
    } else {
      showToast(res?.message || 'Failed to save interview', 'error');
    }
  };

  const handleDeleteInterview = async (id) => {
    const res = await TechPrepAPI.deleteInterview(id);
    setConfirmDeleteId(null);
    if (res?.success) {
      setInterviews((prev) => prev.filter((item) => item._id !== id));
      if (form.id === id) setForm(EMPTY_FORM());
      showToast('Interview deleted', 'success');
    } else {
      showToast(res?.message || 'Failed to delete interview', 'error');
    }
  };

  const openTranscriptModal = (attempt) => {
    setSelectedAttempt(attempt);
    setFeedbackScore(
      attempt.adminScore !== null && attempt.adminScore !== undefined ? String(attempt.adminScore) : ''
    );
    setFeedbackText(attempt.adminFeedback || '');
  };

  const handleSaveFeedback = async (e) => {
    e.preventDefault();
    if (!selectedAttempt) return;

    const trimmedScore = feedbackScore.trim();
    let parsedScore = null;
    if (trimmedScore !== '') {
      parsedScore = Number(trimmedScore);
      if (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 100) {
        showToast('Score must be a number between 0 and 100', 'warning');
        return;
      }
    }

    setSavingFeedback(true);
    const res = await TechPrepAPI.updateInterviewAttemptFeedback(selectedAttempt._id, {
      adminScore: parsedScore,
      adminFeedback: feedbackText.trim()
    });
    setSavingFeedback(false);

    if (res?.success && res.attempt) {
      setAttempts((prev) => prev.map((a) => (a._id === res.attempt._id ? res.attempt : a)));
      setSelectedAttempt(res.attempt);
      showToast('Score & feedback saved to MongoDB Atlas', 'success');
    } else {
      showToast(res?.message || 'Failed to save feedback', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Mock Interviews</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Create structured technical/HR interviews and review student transcripts &amp; scores.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('manage')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              subTab === 'manage'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <i className="fas fa-pen-to-square" />
            Create / Manage ({interviews.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('attempts')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              subTab === 'attempts'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <i className="fas fa-users-viewfinder" />
            User Attempts &amp; Data ({attempts.length})
          </button>
        </div>
      </div>

      {/* TAB 1: CREATE / MANAGE INTERVIEWS */}
      {subTab === 'manage' && (
        <div className="space-y-8">
          <form
            ref={formRef}
            onSubmit={handleSubmitInterview}
            className="p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm space-y-5 text-xs"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-500 flex items-center justify-center">
                  <i className={`fas ${form.id ? 'fa-edit' : 'fa-plus'}`} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">
                    {form.id ? 'Edit Mock Interview' : 'Create New Mock Interview'}
                  </h2>
                  <p className="text-[11px] text-neutral-500">
                    Saved interviews become immediately available on the student portal when active.
                  </p>
                </div>
              </div>
              {form.id && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1.5">Interview Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Senior React & Frontend Architecture"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Duration (minutes)</label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <label className="block font-semibold mb-1.5">Description</label>
                <input
                  type="text"
                  placeholder="Brief overview of focus areas and expectations..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-surface-secondary focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2.5 cursor-pointer select-none px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary w-full">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-semibold">Active (Visible to Students)</span>
                </label>
              </div>
            </div>

            {/* Dynamic Question Builder */}
            <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold uppercase text-neutral-500">
                  Question Builder ({form.questions.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-600/20 font-semibold transition-colors"
                >
                  + Add Question
                </button>
              </div>

              <div className="space-y-3">
                {form.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-blue-500">Question {idx + 1}</span>
                      {form.questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(idx)}
                          className="text-rose-500 hover:text-rose-400 text-[11px] font-semibold"
                        >
                          <i className="fas fa-trash-alt mr-1" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-neutral-500 font-semibold mb-1">
                          Question Text *
                        </label>
                        <textarea
                          rows={2}
                          required
                          placeholder="Enter the interview question prompt..."
                          value={q.questionText}
                          onChange={(e) => handleQuestionChange(idx, 'questionText', e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-neutral-500 font-semibold mb-1">
                          Topic (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Event Loop, REST, Indexing"
                          value={q.topic}
                          onChange={(e) => handleQuestionChange(idx, 'topic', e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-neutral-500 font-semibold mb-1">
                        Expected Key Points / Sample Answer (Optional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Key concepts or ideal points reviewers should look for..."
                        value={q.sampleAnswer}
                        onChange={(e) => handleQuestionChange(idx, 'sampleAnswer', e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              {form.id && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 font-semibold"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold shadow-md transition-colors"
              >
                {saving ? 'Saving...' : form.id ? 'Update Interview' : 'Save Interview'}
              </button>
            </div>
          </form>

          {/* Saved Interviews List */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500 font-mono">
                Saved Interviews ({filteredInterviews.length})
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search interviews..."
                  className="w-full sm:w-64 p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={loadInterviews}
                  className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title="Refresh interviews"
                >
                  <i className={`fas fa-sync-alt ${loadingInterviews ? 'fa-spin' : ''}`} />
                </button>
              </div>
            </div>

            {loadingInterviews ? (
              <div className="p-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-center text-xs text-neutral-500 font-mono">
                Loading interviews from MongoDB Atlas...
              </div>
            ) : filteredInterviews.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-surface-elevated text-center space-y-2">
                <i className="fas fa-microphone-slash text-2xl text-neutral-400" />
                <p className="text-sm font-bold">No mock interviews found</p>
                <p className="text-xs text-neutral-500">Use the form above to create your first mock interview.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredInterviews.map((item) => (
                  <div
                    key={item._id}
                    className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold">
                            {item.category || 'General'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full border font-bold ${difficultyBadgeClass(item.difficulty)}`}>
                            {item.difficulty || 'Medium'}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full border font-bold ${
                            item.isActive !== false
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              : 'bg-neutral-500/10 text-neutral-500 border-neutral-500/20'
                          }`}
                        >
                          {item.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <h3 className="text-sm font-extrabold leading-snug">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-neutral-500 line-clamp-2">{item.description}</p>
                      )}

                      <div className="flex items-center gap-3 text-[11px] font-mono text-neutral-400 pt-1">
                        <span>
                          <i className="fas fa-list-ol mr-1" />
                          {item.questions?.length || 0} Qs
                        </span>
                        <span>
                          <i className="far fa-clock mr-1" />
                          {item.durationMinutes || 15} mins
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-xs">
                      <button
                        type="button"
                        onClick={() => handleEditInterview(item)}
                        className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold"
                      >
                        <i className="fas fa-pen mr-1 text-[10px]" />
                        Edit
                      </button>

                      {confirmDeleteId === item._id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteInterview(item._id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item._id)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                        >
                          <i className="fas fa-trash-alt mr-1 text-[10px]" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: USER ATTEMPTS & DATA */}
      {subTab === 'attempts' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="text"
              value={attemptSearch}
              onChange={(e) => setAttemptSearch(e.target.value)}
              placeholder="Filter by student name, email, or interview title..."
              className="w-full max-w-md p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={loadAttempts}
              className="px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800 self-start"
            >
              <i className={`fas fa-sync-alt mr-1.5 ${loadingAttempts ? 'fa-spin' : ''}`} />
              Refresh Attempts
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-secondary text-neutral-500 font-mono border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Interview Title</th>
                  <th className="py-3 px-4">Answered</th>
                  <th className="py-3 px-4">Time Taken</th>
                  <th className="py-3 px-4">Date / Time</th>
                  <th className="py-3 px-4">Score / Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {loadingAttempts ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-neutral-500 font-mono">
                      Loading student attempts...
                    </td>
                  </tr>
                ) : filteredAttempts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-neutral-500 font-mono">
                      No mock interview attempts recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredAttempts.map((a) => (
                    <tr key={a._id} className="hover:bg-surface-secondary/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold">{a.studentName || 'Student'}</div>
                        <div className="text-[11px] text-neutral-500 font-mono">{a.studentEmail}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{a.interviewTitle || 'Mock Interview'}</div>
                        {a.category && (
                          <span className="text-[10px] font-mono text-blue-500">{a.category}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {a.answeredCount ?? 0} / {a.totalQuestions ?? a.answers?.length ?? 0}
                      </td>
                      <td className="py-3 px-4 font-mono">{formatDuration(a.timeTakenSeconds)}</td>
                      <td className="py-3 px-4 text-[11px] text-neutral-500 font-mono">
                        {a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                              a.status === 'Reviewed' || (a.adminScore !== null && a.adminScore !== undefined)
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                            }`}
                          >
                            {a.adminScore !== null && a.adminScore !== undefined
                              ? `${a.adminScore}/100`
                              : a.status || 'Completed'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openTranscriptModal(a)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-semibold transition-colors"
                        >
                          View Transcript
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRANSCRIPT & REVIEW MODAL */}
      {selectedAttempt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto text-xs animate-modal-scale-in">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
              <div>
                <h3 className="text-base font-extrabold">{selectedAttempt.interviewTitle}</h3>
                <p className="text-[11px] text-neutral-500 font-mono mt-1">
                  {selectedAttempt.studentName} ({selectedAttempt.studentEmail}) •{' '}
                  {selectedAttempt.answeredCount ?? 0}/{selectedAttempt.totalQuestions ?? 0} answered •{' '}
                  {formatDuration(selectedAttempt.timeTakenSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <i className="fas fa-times" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="font-mono font-bold uppercase text-neutral-400">Submitted Transcript</h4>
              {(selectedAttempt.answers || []).length === 0 ? (
                <p className="text-neutral-500 italic">No answers recorded for this attempt.</p>
              ) : (
                selectedAttempt.answers.map((ans, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-2"
                  >
                    <div className="font-bold text-neutral-900 dark:text-neutral-100">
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
                ))
              )}
            </div>

            {/* Admin Score & Feedback Form */}
            <form
              onSubmit={handleSaveFeedback}
              className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 space-y-3"
            >
              <h4 className="font-mono font-bold uppercase text-blue-500">Admin Evaluation (Optional)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Score (0 - 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="e.g., 85"
                    value={feedbackScore}
                    onChange={(e) => setFeedbackScore(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold mb-1">Feedback</label>
                  <textarea
                    rows={2}
                    placeholder="Strengths, gaps, and actionable suggestions for the student..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedAttempt(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingFeedback}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold"
                >
                  {savingFeedback ? 'Saving...' : 'Save Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
