import apiClient from './apiClient';

/**
 * ==============================================================================
 * ACTIVITIES, CLUBS, CELLS & COMMITTEES SERVICE
 * ==============================================================================
 */

const isFormData = (val) => typeof FormData !== 'undefined' && val instanceof FormData;

// 1. PUBLIC: GET ALL PUBLISHED ACTIVITIES / CATEGORIES
export const getActivities = async (params = {}) => {
  return await apiClient.get('/activities', { params });
};

// 2. ADMIN: GET ALL ACTIVITIES INCLUDING DRAFT CARDS
export const getActivitiesAdmin = async () => {
  return await apiClient.get('/activities/admin/all', { params: { t: Date.now() } });
};

// 3. GET SINGLE ACTIVITY / CLUB BY ID OR SLUG (preview=true sends admin token & bypasses cache)
export const getActivityById = async (idOrSlug, options = {}) => {
  const params = {};
  if (options.preview) {
    params.preview = '1';
    params.t = Date.now();
  }
  return await apiClient.get(`/activities/${encodeURIComponent(idOrSlug)}`, { params });
};

// 4. CATEGORY CRUD (Admin)
export const createActivity = async (data) => {
  return await apiClient.post(
    '/activities',
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const updateActivity = async (id, data) => {
  return await apiClient.put(
    `/activities/${encodeURIComponent(id)}`,
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const deleteActivity = async (id) => {
  return await apiClient.delete(`/activities/${encodeURIComponent(id)}`);
};

// 5. CARD-LEVEL CRUD (Admin)
export const createActivityCard = async (categoryId, data) => {
  return await apiClient.post(
    `/activities/${encodeURIComponent(categoryId)}/cards`,
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const updateActivityCard = async (categoryId, cardIdOrSlug, data) => {
  return await apiClient.put(
    `/activities/${encodeURIComponent(categoryId)}/cards/${encodeURIComponent(cardIdOrSlug)}`,
    data,
    isFormData(data) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
};

export const toggleActivityCardPublish = async (categoryId, cardIdOrSlug, isPublished) => {
  return await apiClient.patch(
    `/activities/${encodeURIComponent(categoryId)}/cards/${encodeURIComponent(cardIdOrSlug)}/publish`,
    { isPublished: Boolean(isPublished) }
  );
};

export const reorderActivityCards = async (categoryId, orderedIds) => {
  return await apiClient.patch(
    `/activities/${encodeURIComponent(categoryId)}/cards/reorder`,
    { orderedIds }
  );
};

export const deleteActivityCard = async (categoryId, cardIdOrSlug) => {
  return await apiClient.delete(
    `/activities/${encodeURIComponent(categoryId)}/cards/${encodeURIComponent(cardIdOrSlug)}`
  );
};
