import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const settingsKeys = {
  all: ['gst-settings'],
  byGstin: (gstin) => ['gst-settings', gstin || 'org'],
};

export function useBackendHealth() {
  return useQuery({
    queryKey: ['backend-health'],
    queryFn: gstApi.getHealth,
    retry: 1,
    refetchInterval: 30_000,
  });
}

export function useGstSettings(gstin) {
  return useQuery({
    queryKey: settingsKeys.byGstin(gstin),
    queryFn: () => gstApi.getSettings(gstin),
  });
}

export function useSaveOrgSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.saveSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.all });
      queryClient.invalidateQueries({ queryKey: ['gstins'] });
    },
  });
}
