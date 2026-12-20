import { apiClient } from './client.js';

const GST_PREFIX = '/gst/v1';

export const gstApi = {
  getHealth: () => apiClient.get('/health'),

  // GST Settings (org-level or resolved with ?gstin=...)
  getSettings: (gstin) =>
    apiClient.get(`${GST_PREFIX}/settings`, {
      params: gstin ? { gstin } : undefined,
    }),
  saveSettings: (payload) => apiClient.put(`${GST_PREFIX}/settings`, payload),

  // GSTIN Registry & Business Profile
  listGstins: (active) =>
    apiClient.get(`${GST_PREFIX}/gstins`, {
      params: active === undefined ? undefined : { active: Boolean(active) },
    }),
  getGstin: (gstin) =>
    apiClient.get(`${GST_PREFIX}/gstins/${encodeURIComponent(gstin)}`),
  saveGstin: (gstin, payload) =>
    apiClient.put(`${GST_PREFIX}/gstins/${encodeURIComponent(gstin)}`, payload),
  refreshGstinFromPortal: (gstin) =>
    apiClient.post(`${GST_PREFIX}/gstins/${encodeURIComponent(gstin)}/refresh`),
  deleteGstin: (gstin) =>
    apiClient.delete(`${GST_PREFIX}/gstins/${encodeURIComponent(gstin)}`),

  // Compliance Calendar (Phase 1, Build Plan #9)
  listCalendar: (filters = {}) => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/calendar`, { params });
  },
  generateCalendar: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/calendar/generate`, payload),
  extendCalendarDueDate: (gstin, returnType, period, payload) =>
    apiClient.patch(
      `${GST_PREFIX}/calendar/${encodeURIComponent(gstin)}/${encodeURIComponent(returnType)}/${encodeURIComponent(period)}/extend`,
      payload,
    ),
  updateCalendarStatus: (gstin, returnType, period, payload) =>
    apiClient.patch(
      `${GST_PREFIX}/calendar/${encodeURIComponent(gstin)}/${encodeURIComponent(returnType)}/${encodeURIComponent(period)}/status`,
      payload,
    ),
};
