import axios from 'axios';
import { uploadDirectToCloudinary } from './cloudinaryDirectUpload';

const rawApiUrl = import.meta.env.VITE_API_URL;
const rawBaseUrl = import.meta.env.VITE_BASE_URL;
const BASE_URL = (rawBaseUrl || (rawApiUrl ? rawApiUrl.replace(/\/api\/?$/, '') : 'http://localhost:5000')).replace(/\/+$/, '');

const getAuthHeaders = () => {
  try {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
};

export const fetchAdminData = async (endpoint) => {
  const res = await axios.get(`${BASE_URL}${endpoint}`, {
    headers: getAuthHeaders(),
  });
  return res.data.data;
};

export const saveAdminData = async (endpoint, id, formData, fileKey) => {
  const isPageHero = endpoint.includes('page-heros');
  const method = (id && !isPageHero) ? 'put' : (isPageHero ? 'put' : 'post');
  const url = isPageHero
    ? `${BASE_URL}${endpoint}/${id}`
    : (id ? `${BASE_URL}${endpoint}/${id}` : `${BASE_URL}${endpoint}`);

  const fileKeys = Array.isArray(fileKey) ? fileKey : [fileKey];

  const updatedFormData = { ...formData };
  for (const key of fileKeys) {
    if (updatedFormData[key] instanceof File) {
      const folderName = `svasc${endpoint.replace('/api', '')}`;
      const cloudinaryUrl = await uploadDirectToCloudinary(updatedFormData[key], folderName);
      updatedFormData[key] = cloudinaryUrl;
    }
  }

  const data = new FormData();
  Object.keys(updatedFormData).forEach((key) => {
    if (fileKeys.includes(key)) {
      if (typeof updatedFormData[key] === 'string' && updatedFormData[key].trim() !== '') {
        data.append(key, updatedFormData[key]);
      }
    } else if (key !== '_id' && key !== 'createdAt' && key !== 'updatedAt' && key !== '__v') {
      if (Array.isArray(updatedFormData[key])) {
        data.append(key, JSON.stringify(updatedFormData[key]));
      } else if (updatedFormData[key] !== null && updatedFormData[key] !== undefined) {
        data.append(key, updatedFormData[key]);
      }
    }
  });

  const res = await axios({ method, url, data, headers: getAuthHeaders() });
  return res.data;
};

export const deleteAdminData = async (endpoint, id) => {
  const res = await axios.delete(`${BASE_URL}${endpoint}/${id}`, {
    headers: getAuthHeaders(),
  });
  return res.data;
};
