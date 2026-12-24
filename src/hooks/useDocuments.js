import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const documentKeys = {
  all: ['documents'],
  list: (filters) => ['documents', 'list', filters],
  detail: (docType, name, fy) => ['documents', 'detail', docType, name, fy || null],
};

export function useDocuments(filters = {}) {
  return useQuery({
    queryKey: documentKeys.list(filters),
    queryFn: () => gstApi.listDocuments(filters),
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
    mutationFn: (payload) => gstApi.saveDocument(payload),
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
