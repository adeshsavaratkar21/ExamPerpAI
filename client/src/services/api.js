import axios from 'axios';

// Base API URL: Uses import.meta.env.VITE_API_URL or defaults to http://localhost:8000
const rawBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000').trim().replace(/\/+$/, '');
const API_BASE_URL = rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`;

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically attach JWT / Clerk auth tokens
client.interceptors.request.use(async (config) => {
  try {
    let token = null;

    // 1. Check Clerk session on window if Clerk auth is active
    if (typeof window !== 'undefined' && window.Clerk?.session?.getToken) {
      try {
        token = await window.Clerk.session.getToken();
      } catch (e) {
        // Fall through to storage token
      }
    }

    // 2. Fall back to local storage tokens
    if (!token && typeof localStorage !== 'undefined') {
      token = localStorage.getItem('token') || 
              localStorage.getItem('clerk-db-jwt') || 
              localStorage.getItem('examprep_auth_token') ||
              localStorage.getItem('auth_token');
    }

    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('API auth interceptor notice:', err);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// In-memory cache & request deduplication for snappy subject switching
const _detailCache = new Map();
const _detailInflight = new Map();
const _questionsCache = new Map();
const _readinessCache = new Map();

export const invalidateSubjectCache = (subjectId) => {
  if (subjectId) {
    const key = Number(subjectId);
    _detailCache.delete(key);
    _questionsCache.delete(key);
    _readinessCache.delete(key);
  } else {
    _detailCache.clear();
    _questionsCache.clear();
    _readinessCache.clear();
  }
};

export const api = {
  // Authentication & Token Management
  setAuthToken: (token) => {
    if (token) {
      client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('examprep_auth_token', token);
    } else {
      delete client.defaults.headers.common['Authorization'];
      localStorage.removeItem('examprep_auth_token');
    }
  },
  // Health & Settings
  checkHealth: (config) => client.get('/health', config),
  getApiStatus: () => client.get('/settings/status'),
  updateApiKeys: (data) => client.post('/settings/keys', data),
  seedDatabase: () => client.post('/seed'),

  // Subjects
  getSubjects: () => client.get('/subjects'),
  getCachedSubjectDetail: (id) => _detailCache.get(Number(id)) || null,
  getSubjectDetail: (id, { force = false } = {}) => {
    const numId = Number(id);
    if (!force && _detailCache.has(numId)) {
      return Promise.resolve({ data: _detailCache.get(numId) });
    }
    if (!force && _detailInflight.has(numId)) {
      return _detailInflight.get(numId);
    }
    const req = client.get(`/subjects/${numId}`).then((res) => {
      if (res?.data) _detailCache.set(numId, res.data);
      _detailInflight.delete(numId);
      return res;
    }).catch((err) => {
      _detailInflight.delete(numId);
      throw err;
    });
    _detailInflight.set(numId, req);
    return req;
  },
  prefetchSubjects: async (subjectsList = []) => {
    const ids = subjectsList.map((s) => Number(s.id)).filter((id) => id && !_detailCache.has(id));
    for (let i = 0; i < ids.length; i += 2) {
      const batch = ids.slice(i, i + 2);
      await Promise.all(batch.map((id) => api.getSubjectDetail(id).catch(() => null)));
    }
  },
  invalidateSubjectCache,
  createSubject: (data) => client.post('/subjects', data),

  // PYQ Management
  uploadPYQ: (formData) =>
    client.post('/pyq/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => { invalidateSubjectCache(); return r; }),
  uploadPYQBatch: (formData) =>
    client.post('/pyq/upload-batch', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => { invalidateSubjectCache(); return r; }),
  extractPYQModuleWise: (data) => client.post('/pyq/extract-module-wise', data).then((r) => { invalidateSubjectCache(data?.subject_id); return r; }),
  addPYQByPath: (data) => client.post('/pyq/add-by-path', data),
  getPYQDocuments: (subjectId) =>
    client.get('/pyq/documents', { params: { subject_id: subjectId } }),
  getSubjectPapers: (codeOrId) => client.get(`/pyq/subject-papers/${codeOrId}`),
  getAllPapers: () => client.get('/pyq/all-papers'),
  getCachedQuestions: (subjectId) => _questionsCache.get(Number(subjectId)) || null,
  getQuestions: (params = {}) => {
    const isSimpleSubjectQuery =
      params?.subject_id && !params.chapter_id && !params.question_type && !params.difficulty && !params.search;
    const numId = Number(params?.subject_id);
    return client.get('/pyq/questions', { params }).then((res) => {
      if (isSimpleSubjectQuery && Array.isArray(res?.data)) {
        _questionsCache.set(numId, res.data);
      }
      return res;
    });
  },
  deletePYQDocument: (id) => client.delete(`/pyq/documents/${id}`).then((r) => { invalidateSubjectCache(); return r; }),
  reextractPYQDocument: (id, ocrText = '') => {
    const fd = new FormData();
    if (ocrText) fd.append('ocr_text', ocrText);
    return client.post(`/pyq/documents/${id}/reextract`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => { invalidateSubjectCache(); return r; });
  },

  // Chapter Practice Quizzes
  generateQuiz: (data) => client.post('/quiz/generate', data),
  getQuiz: (id) => client.get(`/quiz/${id}`),
  submitQuiz: (data) => client.post('/quiz/submit', data).then((r) => { invalidateSubjectCache(); return r; }),
  getQuizHistory: (chapterId) => client.get(`/quiz/history/${chapterId}`),

  // Mastery & Revision Notes (unified single-AI)
  getChapterNotes: (chapterId) => client.get(`/notes/chapter/${chapterId}`),
  generateMasteryNotes: (data) => client.post('/notes/generate', data, { timeout: 120000 }),
  generateDualNotes: (data) => client.post('/notes/generate', data, { timeout: 120000 }), // backward-compat alias
  markModuleComplete: (chapterId) => client.post(`/notes/chapter/${chapterId}/complete`).then((r) => { invalidateSubjectCache(); return r; }),
  getMarkdownExportUrl: (chapterId) => `${API_BASE_URL}/notes/export/markdown/${chapterId}`,
  getPdfExportUrl: (chapterId) => `${API_BASE_URL}/notes/export/pdf/${chapterId}`,

  // Strategic Exam Readiness Report
  getReadinessReport: (subjectId, { force = false } = {}) => {
    const numId = Number(subjectId);
    if (!force && _readinessCache.has(numId)) {
      return Promise.resolve({ data: _readinessCache.get(numId) });
    }
    return client.get(`/analytics/subject/${numId}`).then((res) => {
      if (res?.data) _readinessCache.set(numId, res.data);
      return res;
    });
  },
  toggleChapterComplete: (chapterId) => client.post(`/syllabus/chapter/${chapterId}/toggle-complete`).then((r) => { invalidateSubjectCache(); return r; }),
  getChapterYouTubeLectures: (chapterId) => client.get(`/syllabus/chapter/${chapterId}/youtube-lectures`),
  updateChapterProgress: (chapterId, data) => client.post(`/syllabus/chapter/${chapterId}/progress`, data).then((r) => { invalidateSubjectCache(); return r; }),
  updateChapterVideoProgress: (chapterId, data) => client.post(`/syllabus/chapter/${chapterId}/video-progress`, data).then((r) => { invalidateSubjectCache(); return r; }),
  uploadChapterReferenceMaterial: (chapterId, formData) =>
    client.post(`/syllabus/chapter/${chapterId}/reference-material`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  attachChapterReferenceMaterialByPath: (chapterId, data) =>
    client.post(`/syllabus/chapter/${chapterId}/reference-material-by-path`, data),
  getChapterReferenceMaterials: (chapterId) => client.get(`/syllabus/chapter/${chapterId}/reference-materials`),
  getChapterPYQOverview: (chapterId) => client.get(`/pyq/chapter/${chapterId}`),
  markChapterPYQPracticed: (chapterId) => client.post(`/pyq/chapter/${chapterId}/mark-practiced`).then((r) => { invalidateSubjectCache(); return r; }),

  // Reference Textbooks & College Prescribed Books
  getSubjectBooks: (identifier) => client.get(`/books/subject/${identifier}`),
  uploadBook: (formData) =>
    client.post('/books/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  addBookByPath: (data) => client.post('/books/add-by-path', data),
  deleteBook: (subjectCode, filename) =>
    client.delete('/books/delete', { params: { subject_code: subjectCode, filename } }),

  // User Authentication & Audit Logs
  login: (data, config) => client.post('/auth/login', data, config),
  register: (data, config) => client.post('/auth/register', data, config),
  getCurrentUser: () => client.get('/auth/me'),
  updateProfile: (data) => client.put('/auth/profile', data),
  getUserProgress: (email) => client.get('/auth/progress', { params: { email } }),
  saveUserProgress: (data) => client.put('/auth/progress', data),
  getLoginHistory: (limit = 50) => client.get('/auth/login-history', { params: { limit } }),
  clearLoginHistory: () => client.delete('/auth/login-history'),

  // DSA & Campus Placement Mode
  getLeetCodeProfile: (username) => client.get(`/placement/leetcode/${username}`),
  getLeetCodeAllProblems: (params) => client.get('/placement/leetcode/all-problems', { params }),
  getPlacementRoadmap: (params) => client.get('/placement/roadmap', { params }),
  getPlacementDriveStats: () => client.get('/placement/placement-drive-stats'),
};

export default api;
