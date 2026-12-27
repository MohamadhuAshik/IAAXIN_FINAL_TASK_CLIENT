import axios from 'axios';
import { UNAUTHORIZED_EVENT, clearAuthSession, getAuthToken } from './authSession.js';

/**
 * Functional Axios client for @nde/gst-core Express API.
 * Uses Vite dev proxy (/gst/v1 -> http://localhost:3000/gst/v1) by default,
 * or VITE_API_BASE_URL when deployed separately.
 */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function createApiError(message, { status, code, field, details } = {}) {
  return Object.assign(new Error(message), {
    name: 'ApiError',
    status,
    code: code || 'API_ERROR',
    field: field || null,
    details: details || null,
  });
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const res = error?.response;
    const data = res?.data;
    const reqUrl = String(error?.config?.url || '');
    if (res?.status === 401 && !reqUrl.includes('/auth/login')) {
      clearAuthSession();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
      }
    }
    const message =
      data?.message ||
      error?.message ||
      (res ? `Request failed (${res.status})` : 'Network error');

    return Promise.reject(
      createApiError(message, {
        status: res?.status,
        code: data?.code,
        field: data?.field,
        details: data?.details,
      }),
    );
  },
);
