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
  getSubjectDetail: (id) => client.get(`/subjects/${id}`),
  createSubject: (data) => client.post('/subjects', data),

  // PYQ Management
  uploadPYQ: (formData) =>
    client.post('/pyq/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  uploadPYQBatch: (formData) =>
    client.post('/pyq/upload-batch', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  extractPYQModuleWise: (data) => client.post('/pyq/extract-module-wise', data),
  addPYQByPath: (data) => client.post('/pyq/add-by-path', data),
  getPYQDocuments: (subjectId) =>
    client.get('/pyq/documents', { params: { subject_id: subjectId } }),
  getSubjectPapers: (codeOrId) => client.get(`/pyq/subject-papers/${codeOrId}`),
  getAllPapers: () => client.get('/pyq/all-papers'),
  getQuestions: (params) => client.get('/pyq/questions', { params }),
  deletePYQDocument: (id) => client.delete(`/pyq/documents/${id}`),

  // Chapter Practice Quizzes
  generateQuiz: (data) => client.post('/quiz/generate', data),
  getQuiz: (id) => client.get(`/quiz/${id}`),
  submitQuiz: (data) => client.post('/quiz/submit', data),
  getQuizHistory: (chapterId) => client.get(`/quiz/history/${chapterId}`),

  // Mastery & Revision Notes (unified single-AI)
  getChapterNotes: (chapterId) => client.get(`/notes/chapter/${chapterId}`),
  generateMasteryNotes: (data) => client.post('/notes/generate', data, { timeout: 120000 }),
  generateDualNotes: (data) => client.post('/notes/generate', data, { timeout: 120000 }), // backward-compat alias
  markModuleComplete: (chapterId) => client.post(`/notes/chapter/${chapterId}/complete`),
  getMarkdownExportUrl: (chapterId) => `${API_BASE_URL}/notes/export/markdown/${chapterId}`,
  getPdfExportUrl: (chapterId) => `${API_BASE_URL}/notes/export/pdf/${chapterId}`,

  // Strategic Exam Readiness Tracker & Activity Log
  getReadinessReport: (subjectId) => client.get(`/analytics/subject/${subjectId}`),
  updateWeightage: (data) => client.post('/analytics/weightage', data),
  getActivityLogs: (subjectId = null) =>
    client.get('/analytics/activity-log', { params: subjectId ? { subject_id: subjectId } : {} }),
  createActivityLog: (data) => client.post('/analytics/activity-log', data),
  deleteActivityLog: (id) => client.delete(`/analytics/activity-log/${id}`),
  toggleChapterComplete: (chapterId) => client.post(`/syllabus/chapter/${chapterId}/toggle-complete`),
  getChapterYouTubeLectures: (chapterId) => client.get(`/syllabus/chapter/${chapterId}/youtube-lectures`),
  updateChapterProgress: (chapterId, data) => client.post(`/syllabus/chapter/${chapterId}/progress`, data),
  updateChapterVideoProgress: (chapterId, data) => client.post(`/syllabus/chapter/${chapterId}/video-progress`, data),
  uploadChapterReferenceMaterial: (chapterId, formData) =>
    client.post(`/syllabus/chapter/${chapterId}/reference-material`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  attachChapterReferenceMaterialByPath: (chapterId, data) =>
    client.post(`/syllabus/chapter/${chapterId}/reference-material-by-path`, data),
  getChapterReferenceMaterials: (chapterId) => client.get(`/syllabus/chapter/${chapterId}/reference-materials`),
  getChapterPYQOverview: (chapterId) => client.get(`/pyq/chapter/${chapterId}`),
  markChapterPYQPracticed: (chapterId) => client.post(`/pyq/chapter/${chapterId}/mark-practiced`),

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
