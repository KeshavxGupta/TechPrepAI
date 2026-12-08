/**
 * TechPrep AI - Centralized Backend API Client (ES Module)
 */

const CURRENT_USER_KEY = 'techprep_current_user';

export function getApiBase() {
  if (typeof window !== 'undefined' && window.location) {
    const { hostname, port } = window.location;
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && port !== '5000' && port !== '') {
      // Vite dev server proxies /api -> http://localhost:5000, so relative /api works too,
      // but direct fallback ensures it works on any local port.
      return '/api';
    }
    return '/api';
  }
  return '/api';
}

export function getSessionUser() {
  try {
    if (typeof window === 'undefined') return null;
    const raw = sessionStorage.getItem(CURRENT_USER_KEY);
    if (raw) return JSON.parse(raw);
    const match = document.cookie.match(/(?:^|; )techprep_current_user=([^;]*)/);
    if (match && match[1]) {
      const parsed = JSON.parse(decodeURIComponent(match[1]));
      sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(parsed));
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setSessionUser(user) {
  if (!user) {
    try {
      sessionStorage.removeItem(CURRENT_USER_KEY);
      document.cookie = `${CURRENT_USER_KEY}=; path=/; max-age=0; SameSite=Lax`;
    } catch {}
    return;
  }
  try {
    const str = JSON.stringify(user);
    sessionStorage.setItem(CURRENT_USER_KEY, str);
    document.cookie = `${CURRENT_USER_KEY}=${encodeURIComponent(str)}; path=/; max-age=2592000; SameSite=Lax`;
  } catch {}
}

function getAuthToken() {
  const user = getSessionUser();
  return user?.token || null;
}

function getCurrentUserEmail() {
  const user = getSessionUser();
  return user?.email || '';
}

async function request(endpoint, options = {}) {
  const url = `${getApiBase()}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    'x-user-email': getCurrentUserEmail(),
    ...(options.headers || {})
  };

  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || 12000);

  try {
    const res = await fetch(url, {
      ...options,
      signal: options.signal || controller.signal,
      headers
    });
    clearTimeout(timeoutId);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        message: data.message || 'Request failed',
        ...data
      };
    }
    return data;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(`[TechPrep API] Network/Offline request to ${endpoint}:`, err.message);
    return {
      success: false,
      isNetworkError: true,
      message: err.message
    };
  }
}

export const TechPrepAPI = {
  // Auth
  register: (userData) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getMe: (email) => request(`/auth/me?email=${encodeURIComponent(email || getCurrentUserEmail())}`),
  updateProfile: (profileData) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(profileData) }),
  getAllUsers: () => request('/auth/users'),
  toggleSuspendUser: (userId) => request(`/auth/users/${encodeURIComponent(userId)}/toggle-suspend`, { method: 'PUT' }),
  resetUserPassword: (userId, newPassword) =>
    request(`/auth/users/${encodeURIComponent(userId)}/reset-password`, {
      method: 'PUT',
      body: JSON.stringify({ newPassword })
    }),

  // Quizzes
  getQuizzes: () => request('/quizzes'),
  getQuizById: (id) => request(`/quizzes/${id}`),
  saveQuiz: (quizData) => request('/quizzes', { method: 'POST', body: JSON.stringify(quizData) }),
  deleteQuiz: (id) => request(`/quizzes/${id}`, { method: 'DELETE' }),
  submitQuizResult: (resultData) => request('/quizzes/results', { method: 'POST', body: JSON.stringify(resultData) }),
  getStudentQuizResults: (email) =>
    request(`/quizzes/results/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  getUserQuizResults: (email) =>
    request(`/quizzes/results/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  getAllQuizResults: () => request('/quizzes/results'),

  // Placements
  getPlacements: (email) => request(`/placements${email ? `?email=${encodeURIComponent(email)}` : ''}`),
  getUserPlacements: (email) =>
    request(`/placements/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  createPlacement: (placementData) =>
    request('/placements', { method: 'POST', body: JSON.stringify(placementData) }),
  updatePlacement: (id, updateData) =>
    request(`/placements/${id}`, { method: 'PUT', body: JSON.stringify(updateData) }),
  updatePlacementStatus: (id, status, studentEmail) =>
    request(`/placements/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, studentEmail: studentEmail || getCurrentUserEmail() })
    }),
  deletePlacement: (id) => request(`/placements/${id}`, { method: 'DELETE' }),
  syncUserPlacements: (email, placements) =>
    request('/placements/sync', {
      method: 'POST',
      body: JSON.stringify({ email: email || getCurrentUserEmail(), placements })
    }),

  // Resumes & ATS
  getResumeTemplates: () => request('/resumes/templates'),
  saveResumeTemplate: (tmplData) => request('/resumes/templates', { method: 'POST', body: JSON.stringify(tmplData) }),
  deleteResumeTemplate: (id) => request(`/resumes/templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getUserResumes: (email) =>
    request(`/resumes/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  saveResume: (resumeData) => request('/resumes', { method: 'POST', body: JSON.stringify(resumeData) }),
  scanAts: (scanPayload) => request('/resumes/scan-ats', { method: 'POST', body: JSON.stringify(scanPayload) }),
  deleteResume: (id) => request(`/resumes/${id}`, { method: 'DELETE' }),

  // DSA
  getDsaProblems: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/dsa/problems${q}`);
  },
  getDsaProblemById: (problemId, options = {}) =>
    request(`/dsa/problems/${encodeURIComponent(problemId)}${options.includeHidden ? '?includeHidden=true' : ''}`),
  createDsaProblem: (problemData) => request('/dsa/problems', { method: 'POST', body: JSON.stringify(problemData) }),
  deleteDsaProblem: (problemId) => request(`/dsa/problems/${encodeURIComponent(problemId)}`, { method: 'DELETE' }),
  getDsaDraft: (problemId, language, email) => {
    const qs = new URLSearchParams({
      studentEmail: email || getCurrentUserEmail() || 'guest@techprepai.com',
      problemId,
      language,
    });
    return request(`/dsa/draft?${qs.toString()}`);
  },
  saveDsaDraft: (problemId, language, code, email) =>
    request('/dsa/draft', {
      method: 'PUT',
      body: JSON.stringify({
        studentEmail: email || getCurrentUserEmail() || 'guest@techprepai.com',
        problemId,
        language,
        code,
      }),
    }),
  runDsaCode: (codePayload) =>
    request('/dsa/run', {
      method: 'POST',
      body: JSON.stringify({ studentEmail: getCurrentUserEmail() || 'guest@techprepai.com', ...codePayload })
    }),
  submitDsaSolution: (submissionPayload) =>
    request('/dsa/submit', {
      method: 'POST',
      body: JSON.stringify({ studentEmail: getCurrentUserEmail() || 'guest@techprepai.com', ...submissionPayload })
    }),
  getUserDsaSubmissions: (email, options = {}) => {
    const activeEmail = email || getCurrentUserEmail() || 'guest@techprepai.com';
    const params = new URLSearchParams();
    if (options.problemId) params.append('problemId', options.problemId);
    if (options.source) params.append('source', options.source);
    if (options.actionType) params.append('actionType', options.actionType);
    if (options.quizId) params.append('quizId', options.quizId);
    if (options.questionIdx !== undefined && options.questionIdx !== '') {
      params.append('questionIdx', options.questionIdx);
    }
    const q = params.toString() ? `?${params.toString()}` : '';
    return request(`/dsa/submissions/user/${encodeURIComponent(activeEmail)}${q}`);
  },

  // Planner & Notes
  getUserPlannerTasks: (email) =>
    request(`/planner/tasks/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  createPlannerTask: (taskData) =>
    request('/planner/tasks', { method: 'POST', body: JSON.stringify(taskData) }),
  togglePlannerTask: (taskId) => request(`/planner/tasks/${taskId}/toggle`, { method: 'PATCH' }),
  deletePlannerTask: (taskId) => request(`/planner/tasks/${taskId}`, { method: 'DELETE' }),

  getUserNotes: (email) =>
    request(`/planner/notes/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  createNote: (noteData) => request('/planner/notes', { method: 'POST', body: JSON.stringify(noteData) }),
  updateNote: (id, noteData) => request(`/planner/notes/${id}`, { method: 'PUT', body: JSON.stringify(noteData) }),
  togglePinNote: (id) => request(`/planner/notes/${id}/pin`, { method: 'PATCH' }),
  deleteNote: (id) => request(`/planner/notes/${id}`, { method: 'DELETE' }),

  // Mock Interviews
  getInterviews: (activeOnly = false) =>
    request(`/interviews${activeOnly ? '?activeOnly=true' : ''}`),
  createInterview: (interviewData) =>
    request('/interviews', { method: 'POST', body: JSON.stringify(interviewData) }),
  updateInterview: (id, interviewData) =>
    request(`/interviews/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(interviewData) }),
  deleteInterview: (id) =>
    request(`/interviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  submitInterviewAttempt: (attemptData) =>
    request('/interviews/attempts', { method: 'POST', body: JSON.stringify(attemptData) }),
  getAllInterviewAttempts: () =>
    request('/interviews/attempts'),
  getUserInterviewAttempts: (email) =>
    request(`/interviews/attempts/user/${encodeURIComponent(email || getCurrentUserEmail())}`),
  updateInterviewAttemptFeedback: (id, feedbackData) =>
    request(`/interviews/attempts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(feedbackData)
    }),

  // Admin & Health
  getAdminTelemetry: () => request('/admin/telemetry'),
  pingKeepAlive: () => request('/keepalive'),
  checkHealth: () => request('/health')
};

export default TechPrepAPI;
