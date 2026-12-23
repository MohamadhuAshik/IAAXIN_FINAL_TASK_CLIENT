import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';
import { notificationKeys } from './useNotifications.js';

export const duplicateKeys = {
  all: ['duplicates'],
  list: (filters) => ['duplicates', 'list', filters],
};

export function useDuplicateScan(filters = {}) {
  return useQuery({
    queryKey: duplicateKeys.list(filters),
    queryFn: () => gstApi.listDuplicates(filters),
  });
}

export function useTriggerDuplicateScan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.scanDuplicates(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: duplicateKeys.all });
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useResolveDuplicate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.resolveDuplicate(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: duplicateKeys.all }),
  });
}
