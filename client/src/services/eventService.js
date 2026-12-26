import apiClient from './apiClient';

/**
 * ==============================================================================
 * EVENTS API SERVICES
 * ==============================================================================
 */

const isFormData = (val) => typeof FormData !== 'undefined' && val instanceof FormData;

// 1. CANONICAL EVENTS GRID (Public & Admin)
export const getEventsGrid = async (params = {}) => {
  return await apiClient.get('/events/grid', { params });
};

export const getEventsGridAdmin = async () => {
  return await apiClient.get('/events/grid/admin/all', { params: { t: Date.now() } });
};

export const getEventGridById = async (id) => {
  return await apiClient.get(`/events/grid/${encodeURIComponent(id)}`);
};

export const createEventGrid = async (data) => {
  return await apiClient.post(
    '/events/grid',
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const updateEventGrid = async (id, data) => {
  return await apiClient.put(
    `/events/grid/${encodeURIComponent(id)}`,
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const toggleEventGridPublish = async (id, isPublished, publicationStatus = undefined) => {
  const payload = { isPublished: Boolean(isPublished) };
  if (publicationStatus) payload.publicationStatus = publicationStatus;
  return await apiClient.patch(`/events/grid/${encodeURIComponent(id)}/publish`, payload);
};

export const reorderEventsGrid = async (orderedIds) => {
  return await apiClient.patch('/events/grid/reorder', { orderedIds });
};

export const deleteEventGrid = async (id) => {
  return await apiClient.delete(`/events/grid/${encodeURIComponent(id)}`);
};

// 2. EVENTS MARQUEE / SLIDER
export const getEventsMarquee = async () => {
  return await apiClient.get('/events/marquee');
};

export const getEventMarqueeById = async (id) => {
  return await apiClient.get(`/events/marquee/${encodeURIComponent(id)}`);
};

export const createEventMarquee = async (data) => {
  return await apiClient.post(
    '/events/marquee',
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const updateEventMarquee = async (id, data) => {
  return await apiClient.put(
    `/events/marquee/${encodeURIComponent(id)}`,
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const deleteEventMarquee = async (id) => {
  return await apiClient.delete(`/events/marquee/${encodeURIComponent(id)}`);
};

// 3. EVENTS PAGE HERO
export const getEventsPageHero = async () => {
  return await apiClient.get('/page-heros/events');
};
