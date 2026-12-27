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

  // GST Notices Register (Phase 1, Build Plan #10)
  listNotices: (filters = {}) => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/notices`, { params });
  },
  createNotice: (payload) => apiClient.post(`${GST_PREFIX}/notices`, payload),
  updateNotice: (noticeId, payload) =>
    apiClient.patch(`${GST_PREFIX}/notices/${encodeURIComponent(noticeId)}`, payload),
  deleteNotice: (noticeId) =>
    apiClient.delete(`${GST_PREFIX}/notices/${encodeURIComponent(noticeId)}`),

  // Alerts & Notifications (Phase 1, Build Plan #11)
  listNotifications: (filters = {}) => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/notifications`, { params });
  },
  markNotificationRead: (notificationId, read = true) =>
    apiClient.patch(`${GST_PREFIX}/notifications/${encodeURIComponent(notificationId)}/read`, { read }),
  markAllNotificationsRead: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/notifications/read-all`, payload),
  runDueReminders: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/notifications/run-reminders`, payload),

  // Return History & Exports (Phase 3, Build Plan #19)
  listReturnHistory: (filters = {}) => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/returns`, { params });
  },
  getReturnHistoryDetail: (returnType, gstin, period) =>
    apiClient.get(
      `${GST_PREFIX}/returns/${encodeURIComponent(returnType)}/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}`,
    ),
  generateGstr1Draft: (gstin, period) =>
    apiClient.get(`${GST_PREFIX}/returns/gstr1`, { params: { gstin, period } }),
  generateGstr3bDraft: (gstin, period) =>
    apiClient.get(`${GST_PREFIX}/returns/gstr3b`, { params: { gstin, period } }),
  downloadReturnExcel: ({ returnType, gstin, period, format }) => {
    if (returnType === 'GSTR1' || returnType === 'GSTR1A') {
      return apiClient.get(`${GST_PREFIX}/exports/gstr1`, {
        params: {
          gstin,
          period,
          type: format || 'gov',
          ...(returnType === 'GSTR1A' ? { return_type: 'GSTR1A' } : {}),
        },
        responseType: 'blob',
      });
    }
    const route = returnType === 'GSTR2A' ? 'gstr2a' : 'gstr2b';
    return apiClient.get(`${GST_PREFIX}/exports/${route}`, {
      params: { gstin, periods: period },
      responseType: 'blob',
    });
  },
  downloadReturnAckPdf: (returnType, gstin, period) =>
    apiClient.get(
      `${GST_PREFIX}/returns/${encodeURIComponent(returnType)}/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}/ack-pdf`,
      { responseType: 'blob' },
    ),

  // GSTR-1 vs GSTR-3B Reconciliation (Phase 3, Build Plan #21)
  reconcileGstr1Vs3b: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/reconciliation/gstr1-vs-3b`, { params: clean });
  },

  // Month-End GST Filing Workflow & Approvals (Phase 5, Gap #33)
  listMonthEndRuns: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/month-end`, { params: clean });
  },

  getMonthEndRun: (gstin, period) =>
    apiClient.get(`${GST_PREFIX}/month-end/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}`),

  startMonthEnd: (payload) => apiClient.post(`${GST_PREFIX}/month-end/start`, payload),

  approveMonthEnd: (gstin, period, payload = {}) =>
    apiClient.post(`${GST_PREFIX}/month-end/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}/approve`, payload),

  rejectMonthEnd: (gstin, period, payload = {}) =>
    apiClient.post(`${GST_PREFIX}/month-end/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}/reject`, payload),

  submitMonthEndOtp: (gstin, period, payload = {}) =>
    apiClient.post(`${GST_PREFIX}/month-end/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}/otp`, payload),

  submitMonthEndEvc: (gstin, period, payload = {}) =>
    apiClient.post(`${GST_PREFIX}/month-end/${encodeURIComponent(gstin)}/${encodeURIComponent(period)}/evc`, payload),

  // GST PMT-06 Challans (Build Plan #37 / UI #17)
  listChallans: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/challans`, { params: clean });
  },

  createChallan: (payload) => apiClient.post(`${GST_PREFIX}/challans`, payload),

  payChallan: (challanId, payload) =>
    apiClient.post(`${GST_PREFIX}/challans/${encodeURIComponent(challanId)}/pay`, payload),

  updateChallan: (challanId, payload) =>
    apiClient.patch(`${GST_PREFIX}/challans/${encodeURIComponent(challanId)}`, payload),

  deleteChallan: (challanId) =>
    apiClient.delete(`${GST_PREFIX}/challans/${encodeURIComponent(challanId)}`),

  // Duplicate Purchase Invoice Detection (Gap #38 / Build Plan #23)
  listDuplicates: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/reconciliation/duplicates`, { params: clean });
  },

  scanDuplicates: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/reconciliation/duplicates/scan`, payload),

  resolveDuplicate: (payload) =>
    apiClient.post(`${GST_PREFIX}/reconciliation/duplicates/resolve`, payload),

  // GST Reports & Roll-Ups (Gap #75 & #78 / Build Plan #38 / UI #26)
  getReport: (name, params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/reports/${encodeURIComponent(name)}`, { params: clean });
  },

  // GST Transactions / Documents, e-Invoice & e-Waybill Workbench
  listDocuments: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/documents`, { params: clean });
  },

  getDocument: (docType, name, fy) =>
    apiClient.get(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}`,
      { params: fy ? { fy } : undefined },
    ),

  calculateDocument: (payload) => apiClient.post(`${GST_PREFIX}/calculate`, payload),

  saveDocument: (payload, { autoGenerate } = {}) =>
    apiClient.post(`${GST_PREFIX}/documents`, payload, {
      params: autoGenerate !== undefined ? { auto_generate: autoGenerate } : undefined,
    }),

  cancelDocument: (docType, name, payload = {}) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/cancel`,
      payload,
    ),

  getEInvoicePayload: (docType, name) =>
    apiClient.get(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice/payload`,
    ),

  getEInvoiceLog: (docType, name) =>
    apiClient.get(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice`,
    ),

  getEInvoiceQrSvg: (docType, name) =>
    apiClient.get(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice/qr`,
      { responseType: 'text' },
    ),

  syncEInvoice: (docType, name) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice/sync`,
    ),

  downloadEInvoiceArchive: (docType, name, format = 'json') =>
    apiClient.get(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice/download`,
      { params: { format }, responseType: 'blob' },
    ),

  downloadDocumentPdf: (docType, name) =>
    apiClient.get(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/pdf`,
      { responseType: 'blob' },
    ),

  generateEInvoice: (docType, name) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice`,
    ),

  cancelEInvoice: (docType, name, payload) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-invoice/cancel`,
      payload,
    ),

  generateEWaybill: (docType, name) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-waybill`,
    ),

  cancelEWaybill: (docType, name, payload) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-waybill/cancel`,
      payload,
    ),

  updateEWaybillVehicle: (docType, name, payload) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-waybill/vehicle`,
      payload,
    ),

  updateEWaybillTransporter: (docType, name, payload) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-waybill/transporter`,
      payload,
    ),

  extendEWaybill: (docType, name, payload) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-waybill/extend`,
      payload,
    ),

  listBulkJobs: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/e-invoice/bulk`, { params: clean });
  },

  getBulkJob: (jobId) =>
    apiClient.get(`${GST_PREFIX}/e-invoice/bulk/${encodeURIComponent(jobId)}`),

  startBulkGeneration: (payload) =>
    apiClient.post(`${GST_PREFIX}/e-invoice/bulk`, payload),

  retryBulkJob: (jobId) =>
    apiClient.post(`${GST_PREFIX}/e-invoice/bulk/${encodeURIComponent(jobId)}/retry`),

  // Transporters Master & NIC Lookup
  listTransporters: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/transporters`, { params: clean });
  },

  lookupTransporter: (trnNo, { save = false } = {}) =>
    apiClient.get(`${GST_PREFIX}/transporters/lookup`, {
      params: { trn_no: trnNo, ...(save ? { save: 'true' } : {}) },
    }),

  saveTransporter: (payload) =>
    payload?.transporter_id
      ? apiClient.put(`${GST_PREFIX}/transporters/${encodeURIComponent(payload.transporter_id)}`, payload)
      : apiClient.post(`${GST_PREFIX}/transporters`, payload),

  deleteTransporter: (transporterId) =>
    apiClient.delete(`${GST_PREFIX}/transporters/${encodeURIComponent(transporterId)}`),

  // e-Waybill Validity Tracking & Expiry Watch (Gap #58)
  getEwbValidity: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/e-waybills/validity`, { params: clean });
  },

  runEwbExpiryWatch: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/e-waybills/expiry-watch`, payload),

  // e-Waybill Status Monitoring & History (Gap #59)
  listEwbTracker: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/e-waybills`, { params: clean });
  },

  getEwbHistory: (ewbNo) =>
    apiClient.get(`${GST_PREFIX}/e-waybills/${encodeURIComponent(ewbNo)}/history`),

  syncEWaybill: (docType, name, payload = {}) =>
    apiClient.post(
      `${GST_PREFIX}/documents/${encodeURIComponent(docType)}/${encodeURIComponent(name)}/e-waybill/sync`,
      payload,
    ),

  syncEwbByDate: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/e-waybills/sync-by-date`, payload),

  runEwbStatusSync: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/e-waybills/status-sync`, payload),

  // Section 4: GSTR-2B Retrieval & Reconciliation, GSTR-3B Computation & Filing, Books Check
  importGstr2b: (payload) =>
    apiClient.post(`${GST_PREFIX}/returns/gstr2b/import`, payload),

  listInwardSupplies: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/inward-supplies`, { params: clean });
  },

  listReconciliation: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/reconciliation`, { params: clean });
  },

  runReconciliation: (payload) =>
    apiClient.post(`${GST_PREFIX}/reconciliation/run`, payload),

  applyReconciliationAction: (payload) =>
    apiClient.post(`${GST_PREFIX}/reconciliation/action`, payload),

  linkReconciliation: (payload) =>
    apiClient.post(`${GST_PREFIX}/reconciliation/link`, payload),

  unlinkReconciliation: (payload) =>
    apiClient.post(`${GST_PREFIX}/reconciliation/unlink`, payload),

  downloadPurchaseReconExcel: (params = {}) =>
    apiClient.get(`${GST_PREFIX}/exports/purchase-reconciliation`, {
      params,
      responseType: 'blob',
    }),

  computeGstr3b: ({ gstin, period, filter_by, strict, advances_received, advances_adjusted }) =>
    apiClient.post(
      `${GST_PREFIX}/returns/gstr3b`,
      {
        ...(advances_received ? { advances_received } : {}),
        ...(advances_adjusted ? { advances_adjusted } : {}),
      },
      {
        params: {
          gstin,
          period,
          ...(filter_by ? { filter_by } : {}),
          ...(strict ? { strict: 'true' } : {}),
        },
      },
    ),

  setGstr3bFilingStatus: (payload) =>
    apiClient.post(`${GST_PREFIX}/returns/gstr3b/filing-status`, payload),

  runBooksCheck: (payload) =>
    apiClient.post(`${GST_PREFIX}/books-check`, payload),

  portalRequestOtp: (gstin) =>
    apiClient.post(`${GST_PREFIX}/portal/otp/request`, { gstin }),

  portalVerifyOtp: (gstin, otp) =>
    apiClient.post(`${GST_PREFIX}/portal/otp/verify`, { gstin, otp }),

  portalDownloadGstr2b: ({ gstin, period }) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr2b/download`, { gstin, period }),

  portalRegenerateGstr2b: ({ gstin, period }) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr2b/regenerate`, { gstin, period }),

  portalGstr3bSave: ({ gstin, period, filter_by }) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr3b/save`, { gstin, period, filter_by }),

  portalGstr3bView: ({ gstin, period }) =>
    apiClient.get(`${GST_PREFIX}/portal/gstr3b/view`, { params: { gstin, period } }),

  portalGstr3bSubmit: ({ gstin, period }) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr3b/submit`, { gstin, period }),

  portalGstr3bOffset: ({ gstin, period, offset }) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr3b/offset`, { gstin, period, offset }),

  portalGstr3bFile: ({ gstin, period, pan, evc_otp }) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr3b/file`, { gstin, period, pan, evc_otp }),

  prepareGstr1a: (payload) =>
    apiClient.post(`${GST_PREFIX}/returns/gstr1a`, payload),

  fileGstr1a: (payload) =>
    apiClient.post(`${GST_PREFIX}/portal/gstr1a/file`, payload),

  // Section 5: ITC Set-Off (#41), ITC Ledger (#42), Vendor ITC Follow-ups (#43), Adjustments (#40)
  getItcSetOff: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/itc/set-off`, { params: clean });
  },

  getItcLedger: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/itc/ledger`, { params: clean });
  },

  getVendorItcSummary: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    );
    return apiClient.get(`${GST_PREFIX}/itc/vendor-summary`, { params: clean });
  },

  saveVendorFollowup: (payload) =>
    apiClient.post(`${GST_PREFIX}/itc/vendor-followups`, payload),

  createItcAdjustment: (payload) =>
    apiClient.post(`${GST_PREFIX}/adjustments`, payload),

  // Demo JWT Auth (single login endpoint)
  login: (payload) =>
    apiClient.post(`${GST_PREFIX}/auth/login`, payload),

  sendTestEmail: (payload = {}) =>
    apiClient.post(`${GST_PREFIX}/notifications/test-email`, payload),
};
