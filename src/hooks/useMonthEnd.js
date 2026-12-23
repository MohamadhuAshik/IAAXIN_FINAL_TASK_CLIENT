import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';
import { calendarKeys } from './useComplianceCalendar.js';
import { notificationKeys } from './useNotifications.js';
import { returnHistoryKeys } from './useReturnHistory.js';

export const monthEndKeys = {
  all: ['month-end'],
  list: (filters) => ['month-end', 'list', filters],
  detail: (gstin, period) => ['month-end', 'detail', gstin, period],
};

function invalidateAll(qc) {
  qc.invalidateQueries({ queryKey: monthEndKeys.all });
  qc.invalidateQueries({ queryKey: calendarKeys.all });
  qc.invalidateQueries({ queryKey: notificationKeys.all });
  qc.invalidateQueries({ queryKey: returnHistoryKeys.all });
}

export function useMonthEndRuns(filters = {}) {
  return useQuery({
    queryKey: monthEndKeys.list(filters),
    queryFn: () => gstApi.listMonthEndRuns(filters),
  });
}

export function useMonthEndRun(gstin, period) {
  return useQuery({
    queryKey: monthEndKeys.detail(gstin, period),
    queryFn: () => gstApi.getMonthEndRun(gstin, period),
    enabled: Boolean(gstin && /^(0[1-9]|1[0-2])\d{4}$/.test(period || '')),
    retry: false,
  });
}

export function useStartMonthEnd() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.startMonthEnd(payload),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useApproveMonthEnd() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, period, ...payload }) => gstApi.approveMonthEnd(gstin, period, payload),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRejectMonthEnd() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, period, ...payload }) => gstApi.rejectMonthEnd(gstin, period, payload),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSubmitMonthEndOtp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, period, ...payload }) => gstApi.submitMonthEndOtp(gstin, period, payload),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSubmitMonthEndEvc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, period, ...payload }) => gstApi.submitMonthEndEvc(gstin, period, payload),
    onSuccess: () => invalidateAll(qc),
  });
}
