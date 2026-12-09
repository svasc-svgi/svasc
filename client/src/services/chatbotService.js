import apiClient from './apiClient';

export const initChatSession = async ({ sessionId, visitorId } = {}) => {
  return await apiClient.post('/chat/session', { sessionId, visitorId });
};

export const restoreChatSession = async (sessionId, visitorId) => {
  return await apiClient.get(`/chat/session/${encodeURIComponent(sessionId)}`, {
    params: { visitorId }
  });
};

export const verifyChatMobile = async ({ sessionId, visitorId, mobile, consent }) => {
  return await apiClient.post('/chat/verify-mobile', {
    sessionId,
    visitorId,
    mobile,
    consent
  });
};

export const skipChatMobile = async ({ sessionId, visitorId }) => {
  return await apiClient.post('/chat/skip-mobile', { sessionId, visitorId });
};

export const sendChatMessage = async ({ sessionId, visitorId, message, quickAction }) => {
  return await apiClient.post('/chat/message', {
    sessionId,
    visitorId,
    message,
    quickAction
  });
};

export const getVerifiedChatPrograms = async () => {
  return await apiClient.get('/chat/programs');
};

export const submitChatbotEnquiry = async (payload) => {
  return await apiClient.post('/admissions/enquiry', payload);
};

// Admin Auth & Chatbot Management
export const adminLogin = async (password) => {
  return await apiClient.post('/admin/auth/login', { password });
};

export const getKnowledgeStatus = async () => {
  return await apiClient.get('/admin/knowledge/status');
};

export const reindexKnowledgeBase = async (force = false) => {
  return await apiClient.post('/admin/knowledge/reindex', { force });
};

export const getAiStatus = async () => {
  return await apiClient.get('/admin/ai/status');
};

export const updateAiConfig = async (config) => {
  return await apiClient.put('/admin/ai/config', config);
};

export const downloadAdmissionsCsv = async (filters = {}) => {
  const response = await apiClient.get('/admin/admissions/export', {
    params: filters,
    responseType: 'blob'
  });
  return response;
};
