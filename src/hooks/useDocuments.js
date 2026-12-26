import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const documentKeys = {
  all: ['documents'],
  list: (filters) => ['documents', 'list', filters],
  detail: (docType, name, fy) => ['documents', 'detail', docType, name, fy || null],
  bulkAll: ['documents', 'bulk'],
  bulkJob: (jobId) => ['documents', 'bulk', jobId],
};

export function useDocuments(filters = {}) {
  return useQuery({
    queryKey: documentKeys.list(filters),
    queryFn: () => gstApi.listDocuments(filters),
    refetchInterval: (query) => {
      const items = query.state.data?.items || [];
      const hasQueued = items.some(
        (d) => d.einvoice_status === 'Queued' || d.e_waybill_status === 'Queued',
      );
      return hasQueued ? 1500 : false;
    },
  });
}

export function useCalculateDocument() {
  return useMutation({
    mutationFn: (payload) => gstApi.calculateDocument(payload),
  });
}

export function useSaveDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arg) => {
      if (arg && typeof arg === 'object' && 'payload' in arg) {
        return gstApi.saveDocument(arg.payload, { autoGenerate: arg.autoGenerate });
      }
      return gstApi.saveDocument(arg);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useCancelDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.cancelDocument(docType, name, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useEInvoicePayload() {
  return useMutation({
    mutationFn: ({ docType, name }) => gstApi.getEInvoicePayload(docType, name),
  });
}

export function useEInvoiceLog(doc) {
  return useQuery({
    queryKey: ['documents', 'einvoice-log', doc?.doc_type, doc?.name, doc?.irn],
    queryFn: () => gstApi.getEInvoiceLog(doc.doc_type, doc.name),
    enabled: Boolean(doc && doc.doc_type === 'sales_invoice' && doc.irn),
  });
}

export function useEInvoiceQrSvg(doc) {
  return useQuery({
    queryKey: ['documents', 'einvoice-qr', doc?.doc_type, doc?.name, doc?.irn],
    queryFn: () => gstApi.getEInvoiceQrSvg(doc.doc_type, doc.name),
    enabled: Boolean(doc && doc.doc_type === 'sales_invoice' && doc.irn),
  });
}

export function useSyncEInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name }) => gstApi.syncEInvoice(docType, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }),
  });
}

export function useGenerateEInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name }) => gstApi.generateEInvoice(docType, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useCancelEInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.cancelEInvoice(docType, name, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useGenerateEWaybill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name }) => gstApi.generateEWaybill(docType, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useCancelEWaybill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.cancelEWaybill(docType, name, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useUpdateEWaybillVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.updateEWaybillVehicle(docType, name, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useUpdateEWaybillTransporter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.updateEWaybillTransporter(docType, name, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useExtendEWaybill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.extendEWaybill(docType, name, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useBulkJobs(filters = {}, enabled = true) {
  return useQuery({
    queryKey: ['documents', 'bulk', 'list', filters],
    queryFn: () => gstApi.listBulkJobs(filters),
    enabled,
  });
}

export function useBulkJob(jobId) {
  return useQuery({
    queryKey: documentKeys.bulkJob(jobId),
    queryFn: () => gstApi.getBulkJob(jobId),
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'Queued' || status === 'Running' ? 2000 : false;
    },
  });
}

export function useStartBulkGeneration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.startBulkGeneration(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: documentKeys.all });
      qc.invalidateQueries({ queryKey: documentKeys.bulkAll });
    },
  });
}

export function useRetryBulkJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId) => gstApi.retryBulkJob(jobId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: documentKeys.all });
      qc.invalidateQueries({ queryKey: documentKeys.bulkAll });
    },
  });
}

export function useEwbValidity(filters = {}) {
  return useQuery({
    queryKey: ['documents', 'ewb-validity', filters],
    queryFn: () => gstApi.getEwbValidity(filters),
  });
}

export function useRunEwbExpiryWatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.runEwbExpiryWatch(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: documentKeys.all });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useEwbTracker(filters = {}) {
  return useQuery({
    queryKey: ['documents', 'ewb-tracker', filters],
    queryFn: () => gstApi.listEwbTracker(filters),
  });
}

export function useEwbHistory(ewbNo) {
  return useQuery({
    queryKey: ['documents', 'ewb-history', String(ewbNo || '')],
    queryFn: () => gstApi.getEwbHistory(ewbNo),
    enabled: Boolean(ewbNo),
  });
}

export function useSyncEWaybill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docType, name, ...payload }) => gstApi.syncEWaybill(docType, name, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: documentKeys.all });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useSyncEwbByDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.syncEwbByDate(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: documentKeys.all }),
  });
}

export function useRunEwbStatusSync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.runEwbStatusSync(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: documentKeys.all });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
