import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
});

export const ingestText = (text, source, userId) =>
    api.post('/ingest_text', { text, source, user_id: userId });

export const ingestPdf = (formData) =>
    api.post('/ingest_pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });

export const askQuestion = (question, username, topK = 4, level = "intermediate") =>
    api.post('/ask', { question, username, top_k: topK, level });

export const generateQuiz = (username, topic, numQuestions = 5, level = "intermediate") =>
    api.post('/generate_quiz', { username, topic, num_questions: numQuestions, level });

export const submitQuiz = (username, quizItems, answersMap) =>
    api.post('/submit_quiz', { username, quiz_items: quizItems, answers_map: answersMap });

export const getProgress = (username) =>
    api.get(`/progress?username=${username}`);

export const getDocuments = (username) =>
    api.get(`/documents?username=${username}`);

export const deleteDocument = (docId) =>
    api.delete(`/documents/${docId}`);

export const getStudentData = (email) =>
    api.get(`/planner/student/${email}`);

export const deleteQuizReport = (quizId) =>
    api.delete(`/planner/quiz/${quizId}`);

export const deleteQuizResult = (quizId) =>
    api.delete(`/quiz/${quizId}`);

export const summarizePdf = (formData) =>
    api.post('/summaries/pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });

export default api;
