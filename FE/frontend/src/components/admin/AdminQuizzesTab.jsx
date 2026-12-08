import React, { useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

const EMPTY_QUIZ = {
  id: '',
  title: '',
  description: '',
  timeLimit: 15,
  passPercentage: 60,
  category: 'General',
  questions: [
    { questionType: 'mcq', text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
  ],
};

function parseAikenQuestions(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const parsed = [];
  let qText = null;
  let opts = [];
  let correct = -1;
  let exp = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ans = line.match(/^ANSWER:\s*([A-D0-3])/i);
    if (ans) {
      const ch = ans[1].toUpperCase();
      correct = 'ABCD'.includes(ch) ? ch.charCodeAt(0) - 65 : Number(ch);
      if (i + 1 < lines.length && lines[i + 1].toUpperCase().startsWith('EXPLANATION:')) {
        exp = lines[++i].slice('EXPLANATION:'.length).trim();
      }
      if (qText && opts.length >= 2 && correct >= 0) {
        while (opts.length < 4) opts.push('N/A');
        parsed.push({ questionType: 'mcq', text: qText, options: opts.slice(0, 4), correctIndex: correct, explanation: exp });
      }
      qText = null; opts = []; correct = -1; exp = '';
      continue;
    }
    const opt = line.match(/^([A-D])[.)]\s*(.+)/i);
    if (opt) {
      opts[opt[1].toUpperCase().charCodeAt(0) - 65] = opt[2].trim();
      continue;
    }
    qText = !qText ? line : opts.length === 0 ? `${qText}\n${line}` : (opts = [], correct = -1, exp = '', line);
  }
  return parsed;
}

export default function AdminQuizzesTab({ quizzes, setQuizzes, onSaved }) {
  const { showToast } = useToast();
  const [quizSearch, setQuizSearch] = useState('');
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [quizForm, setQuizForm] = useState(EMPTY_QUIZ);

  const filteredQuizzes = useMemo(() => {
    const q = quizSearch.trim().toLowerCase();
    return quizzes.filter(
      (item) => !q || item.title?.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q)
    );
  }, [quizzes, quizSearch]);

  const openQuizModal = (quiz = null) => {
    if (quiz) {
      setQuizForm({
        id: quiz.customId || quiz._id || quiz.id,
        title: quiz.title || '',
        description: quiz.description || '',
        timeLimit: quiz.timeLimit || 15,
        passPercentage: quiz.passPercentage || 60,
        category: quiz.category || 'General',
        questions: (quiz.questions || []).length
          ? quiz.questions.map((q) => ({
              questionType: q.questionType || 'mcq',
              text: q.text || '',
              options: q.options?.length ? [...q.options] : ['', '', '', ''],
              correctIndex: q.correctIndex ?? 0,
              explanation: q.explanation || '',
              language: q.language || 'javascript',
              boilerplateCode: q.boilerplateCode || '',
              testCases: q.testCases || [{ input: '', expectedOutput: '' }],
            }))
          : EMPTY_QUIZ.questions,
      });
    } else {
      setQuizForm({ ...EMPTY_QUIZ, questions: [{ ...EMPTY_QUIZ.questions[0], options: ['', '', '', ''] }] });
    }
    setQuizModalOpen(true);
  };

  const handleBulkQuizImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    try {
      let imported = [];
      if (['xlsx', 'xls', 'csv'].includes(ext)) {
        const XLSX = await import('xlsx');
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          if (!r?.[0] || !r[1] || !r[2]) continue;
          const ans = String(r[5] || 'A').trim().toUpperCase();
          const correctIndex = 'ABCD'.includes(ans) ? ans.charCodeAt(0) - 65 : 0;
          imported.push({
            questionType: 'mcq',
            text: String(r[0]).trim(),
            options: [String(r[1]).trim(), String(r[2]).trim(), String(r[3] || 'N/A').trim(), String(r[4] || 'N/A').trim()],
            correctIndex,
            explanation: String(r[6] || '').trim(),
          });
        }
      } else if (ext === 'docx') {
        const mammoth = await import('mammoth');
        const buf = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: buf });
        imported = parseAikenQuestions(result.value);
      } else if (ext === 'txt') {
        imported = parseAikenQuestions(await file.text());
      }
      if (imported.length) {
        setQuizForm((prev) => ({ ...prev, questions: [...prev.questions, ...imported] }));
        showToast(`Imported ${imported.length} questions`, 'success');
      } else {
        showToast('No valid questions found in file', 'warning');
      }
    } catch {
      showToast('Failed to parse import file', 'error');
    }
    e.target.value = '';
  };

  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    if (!quizForm.title.trim() || !quizForm.description.trim()) {
      showToast('Title and description are required', 'warning');
      return;
    }
    const payload = {
      ...quizForm,
      customId: quizForm.id || `quiz_${Date.now()}`,
      timeLimit: Number(quizForm.timeLimit) || 10,
      passPercentage: Number(quizForm.passPercentage) || 60,
    };
    const res = await TechPrepAPI.saveQuiz(payload);
    if (res.success) {
      showToast(quizForm.id ? 'Quiz updated' : 'Quiz created', 'success');
      setQuizModalOpen(false);
      onSaved();
    } else {
      showToast(res.message || 'Failed to save quiz', 'error');
    }
  };

  const handleDeleteQuiz = async (id) => {
    const res = await TechPrepAPI.deleteQuiz(id);
    if (res.success) {
      setQuizzes((prev) => prev.filter((q) => (q._id || q.customId || q.id) !== id));
      showToast('Quiz deleted', 'success');
    } else {
      showToast(res.message || 'Failed to delete quiz', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Quiz Management</h1>
          <p className="text-xs text-neutral-500 mt-1">Create, edit, bulk-import, and delete MCQ &amp; Coding quizzes.</p>
        </div>
        <button
          type="button"
          onClick={() => openQuizModal()}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md self-start"
        >
          + Create New Quiz
        </button>
      </div>

      <input
        type="text"
        value={quizSearch}
        onChange={(e) => setQuizSearch(e.target.value)}
        placeholder="Search quizzes by title or description..."
        className="w-full max-w-md p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredQuizzes.map((q) => {
          const qId = q._id || q.customId || q.id;
          return (
            <div key={qId} className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold">{q.title}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-500">
                    {q.questions?.length || 0} Qs
                  </span>
                </div>
                <p className="text-xs text-neutral-500 mt-1 line-clamp-2">{q.description}</p>
                <div className="flex gap-3 text-[11px] font-mono text-neutral-400 mt-3">
                  <span><i className="fas fa-clock mr-1" />{q.timeLimit}m</span>
                  <span><i className="fas fa-check mr-1" />Pass {q.passPercentage}%</span>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-xs">
                <button
                  type="button"
                  onClick={() => openQuizModal(q)}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteQuiz(qId)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {quizModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleSaveQuiz}
            className="w-full max-w-3xl bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
              <h3 className="text-base font-extrabold">{quizForm.id ? 'Edit Quiz' : 'Create New Quiz'}</h3>
              <button type="button" onClick={() => setQuizModalOpen(false)} className="text-neutral-500 p-1">
                <i className="fas fa-times" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label className="block font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={quizForm.title}
                  onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows="2"
                  required
                  value={quizForm.description}
                  onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Time Limit (mins)</label>
                <input
                  type="number"
                  min="1"
                  value={quizForm.timeLimit}
                  onChange={(e) => setQuizForm({ ...quizForm, timeLimit: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Pass %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={quizForm.passPercentage}
                  onChange={(e) => setQuizForm({ ...quizForm, passPercentage: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                />
              </div>
              <div className="flex items-end">
                <label className="w-full text-center px-3 py-2.5 rounded-lg border border-dashed border-blue-500/50 text-blue-500 cursor-pointer font-semibold">
                  Bulk Import (XLSX/DOCX/TXT)
                  <input type="file" accept=".xlsx,.xls,.csv,.docx,.txt" className="hidden" onChange={handleBulkQuizImport} />
                </label>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold uppercase text-neutral-400">Questions ({quizForm.questions.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuizForm((prev) => ({
                      ...prev,
                      questions: [...prev.questions, { questionType: 'mcq', text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' }],
                    }))
                  }
                  className="px-3 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-blue-500 font-semibold"
                >
                  + Add Question
                </button>
              </div>

              {quizForm.questions.map((q, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-surface-secondary space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold">Q{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuizForm((prev) => ({
                          ...prev,
                          questions: prev.questions.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-rose-500 text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Question text"
                    value={q.text}
                    onChange={(e) => {
                      const next = [...quizForm.questions];
                      next[idx] = { ...next[idx], text: e.target.value };
                      setQuizForm({ ...quizForm, questions: next });
                    }}
                    className="w-full p-2 rounded border border-neutral-300 dark:border-neutral-700 bg-surface-primary"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {(q.options || ['', '', '', '']).map((opt, oIdx) => (
                      <input
                        key={oIdx}
                        type="text"
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        value={opt}
                        onChange={(e) => {
                          const next = [...quizForm.questions];
                          const opts = [...(next[idx].options || ['', '', '', ''])];
                          opts[oIdx] = e.target.value;
                          next[idx] = { ...next[idx], options: opts };
                          setQuizForm({ ...quizForm, questions: next });
                        }}
                        className="p-2 rounded border border-neutral-300 dark:border-neutral-700 bg-surface-primary"
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-neutral-500">Correct:</label>
                    <select
                      value={q.correctIndex ?? 0}
                      onChange={(e) => {
                        const next = [...quizForm.questions];
                        next[idx] = { ...next[idx], correctIndex: Number(e.target.value) };
                        setQuizForm({ ...quizForm, questions: next });
                      }}
                      className="p-1.5 rounded border border-neutral-300 dark:border-neutral-700 bg-surface-primary"
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button type="button" onClick={() => setQuizModalOpen(false)} className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold">
                Save Quiz
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
