import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';
import { calendarKeys } from './useComplianceCalendar.js';

export const returnHistoryKeys = {
  all: ['return-history'],
  list: (filters) => ['return-history', 'list', filters],
  detail: (target) => ['return-history', 'detail', target?.return_type, target?.gstin, target?.period],
};

export function useReturnHistory(filters = {}) {
  return useQuery({
    queryKey: returnHistoryKeys.list(filters),
    queryFn: () => gstApi.listReturnHistory(filters),
  });
}

export function useReturnHistoryDetail(target) {
  return useQuery({
    queryKey: returnHistoryKeys.detail(target),
    queryFn: () => gstApi.getReturnHistoryDetail(target.return_type, target.gstin, target.period),
    enabled: Boolean(target?.return_type && target?.gstin && target?.period),
  });
}

export function useGenerateReturnDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ returnType, gstin, period }) =>
      returnType === 'GSTR3B'
        ? gstApi.generateGstr3bDraft(gstin, period)
        : gstApi.generateGstr1Draft(gstin, period),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: returnHistoryKeys.all });
      queryClient.invalidateQueries({ queryKey: calendarKeys.all });
    },
  });
}
