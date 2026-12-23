import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const challanKeys = {
  all: ['challans'],
  list: (filters) => ['challans', 'list', filters],
};

export function useChallans(filters = {}) {
  return useQuery({
    queryKey: challanKeys.list(filters),
    queryFn: () => gstApi.listChallans(filters),
  });
}

export function useCreateChallan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.createChallan(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: challanKeys.all }),
  });
}

export function usePayChallan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ challanId, ...payload }) => gstApi.payChallan(challanId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: challanKeys.all }),
  });
}

export function useUpdateChallan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ challanId, ...payload }) => gstApi.updateChallan(challanId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: challanKeys.all }),
  });
}

export function useDeleteChallan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (challanId) => gstApi.deleteChallan(challanId),
    onSuccess: () => qc.invalidateQueries({ queryKey: challanKeys.all }),
  });
}
