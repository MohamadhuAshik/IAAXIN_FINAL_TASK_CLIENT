import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const gstinKeys = {
  all: ['gstins'],
  list: (active) => ['gstins', 'list', active ?? 'all'],
  detail: (gstin) => ['gstins', 'detail', gstin],
};

export function useGstins(active) {
  return useQuery({
    queryKey: gstinKeys.list(active),
    queryFn: () => gstApi.listGstins(active),
  });
}

export function useSaveGstin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, payload }) => gstApi.saveGstin(gstin, payload),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: gstinKeys.all });
      queryClient.invalidateQueries({ queryKey: ['gst-settings'] });
      if (saved?.gstin) {
        queryClient.setQueryData(gstinKeys.detail(saved.gstin), saved);
      }
    },
  });
}

export function useRefreshGstin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (gstin) => gstApi.refreshGstinFromPortal(gstin),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: gstinKeys.all });
      if (updated?.gstin) {
        queryClient.setQueryData(gstinKeys.detail(updated.gstin), updated);
      }
    },
  });
}

export function useDeleteGstin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (gstin) => gstApi.deleteGstin(gstin),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: gstinKeys.all });
      queryClient.invalidateQueries({ queryKey: ['gst-settings'] });
    },
  });
}
