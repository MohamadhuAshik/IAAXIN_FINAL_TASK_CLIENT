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
};
