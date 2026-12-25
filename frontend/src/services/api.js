import axios from 'axios';

export const DEMO_USER = 'rohan@genai.tutor';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
});

function readSession() {
    try { return JSON.parse(localStorage.getItem('vidyora.auth.session') || 'null'); }
    catch { localStorage.removeItem('vidyora.auth.session'); return null; }
}

async function getFreshSession() {
    let session = readSession();
    const expiresAt = session?.expires_at || (session?.expires_in ? Math.floor(Date.now() / 1000) + session.expires_in : 0);
    if (!session?.refresh_token || !expiresAt || expiresAt > Math.floor(Date.now() / 1000) + 60) return session;
    const projectUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
    const publishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!projectUrl || !publishableKey) return session;
    try {
        const response = await fetch(`${projectUrl}/auth/v1/token?grant_type=refresh_token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: publishableKey },
            body: JSON.stringify({ refresh_token: session.refresh_token }),
        });
        if (response.ok) {
            const refreshed = await response.json();
            session = { ...session, ...refreshed };
            localStorage.setItem('vidyora.auth.session', JSON.stringify(session));
            window.dispatchEvent(new Event('vidyora-auth-updated'));
        }
    } catch {
        // The API will return 401 if the old access token has expired.
    }
    return session;
}

export async function signOut() {
    const session = readSession();
    if (session?.user?.id) localStorage.removeItem(`vidyora.library.${session.user.id}`);
    const projectUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
    const publishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (session?.access_token && projectUrl && publishableKey) {
        try {
            await fetch(`${projectUrl}/auth/v1/logout`, {
                method: 'POST',
                headers: { apikey: publishableKey, Authorization: `Bearer ${session.access_token}` },
            });
        } catch { /* Clear the local session even if Supabase is temporarily unreachable. */ }
    }
    localStorage.removeItem('vidyora.auth.session');
    window.dispatchEvent(new Event('vidyora-auth-updated'));
}

api.interceptors.request.use(async (config) => {
    if (typeof window !== 'undefined') {
        const session = await getFreshSession();
        if (session?.access_token) config.headers.Authorization = `Bearer ${session.access_token}`;
    }
    return config;
});

export const ingestText = (text, source, userId) =>
    api.post('/ingest_text', { text, source, user_id: userId });

export const ingestPdf = (formData) =>
    api.post('/ingest_pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });

export const askQuestion = (question, username, topK = 4, level = "intermediate", history = []) =>
    api.post('/ask', { question, username, top_k: topK, level, history }, { timeout: 85000 });

export const generateQuiz = (username, topic, numQuestions = 5, level = "intermediate") =>
    api.post('/generate_quiz', { username, topic, num_questions: numQuestions, level });

export const submitQuiz = (username, quizItems, answersMap) =>
    api.post('/submit_quiz', { username, quiz_items: quizItems, answers_map: answersMap });

export const getProgress = (username) =>
    api.get(`/progress?username=${username}`);

function libraryCacheKey() {
    const userId = readSession()?.user?.id;
    return userId ? `vidyora.library.${userId}` : null;
}

export function getCachedDocuments() {
    const key = libraryCacheKey();
    if (!key) return null;
    try {
        const cached = localStorage.getItem(key);
        const parsed = cached ? JSON.parse(cached) : null;
        return Array.isArray(parsed) ? parsed : null;
    } catch { return null; }
}

export function setCachedDocuments(documents) {
    const key = libraryCacheKey();
    if (!key || !Array.isArray(documents)) return;
    try { localStorage.setItem(key, JSON.stringify(documents)); } catch { /* Cache is optional when storage is full or unavailable. */ }
}

export const getDocuments = async (username) => {
    const response = await api.get(`/documents?username=${username}`);
    setCachedDocuments(response.data?.documents || []);
    return response;
};

export const getStorageUsage = (username) =>
    api.get(`/storage/usage?username=${encodeURIComponent(username)}`);

export const getStudyConversations = () => api.get('/conversations');

export const findStudyVisuals = (question, sources) =>
    api.post('/study/visuals', { question, sources }, { timeout: 240000 });

export const getStudyVisualPage = (documentId, page) =>
    api.get(`/study/visuals/${documentId}/${page}`, { responseType: 'blob' });

export const deleteStudyConversation = id => api.delete(`/conversations/${id}`);

export const saveStudyConversation = (conversation) =>
    api.put(`/conversations/${conversation.id}`, {
        title: conversation.title,
        messages: conversation.messages,
    });

export const deleteDocument = (docId) =>
    api.delete(`/documents/${docId}`);

export const getDocumentFile = (docId) =>
    api.get(`/documents/${docId}/file`, { responseType: 'blob' });

export const getDocumentContent = (docId) =>
    api.get(`/documents/${docId}/content`);

export const updateDocumentContent = (docId, content) =>
    api.put(`/documents/${docId}/content`, { content });

export const getStudentData = (email) =>
    api.get(`/planner/student/${email}`);

export const getPlannerOverview = () => api.get('/planner/overview');

export const getLearnerProfile = () => api.get('/planner/profile');
export const updateLearnerProfile = profile => api.put('/planner/profile', profile);

export const deleteQuizResult = (quizId) =>
    api.delete(`/quiz/${quizId}`);

export const summarizePdf = (formData) =>
    api.post('/summaries/pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });

export const summarizeLibraryDocument = (documentId, level = 'intermediate', useAi = true) => {
    const formData = new FormData();
    formData.append('level', level);
    formData.append('use_ai', String(useAi));
    return api.post(`/summaries/document/${documentId}`, formData);
};

export default api;
