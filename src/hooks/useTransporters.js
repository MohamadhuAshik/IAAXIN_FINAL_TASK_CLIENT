import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const transporterKeys = {
  all: ['transporters'],
  list: (filters) => ['transporters', 'list', filters],
};

export function useTransporters(filters = {}) {
  return useQuery({
    queryKey: transporterKeys.list(filters),
    queryFn: () => gstApi.listTransporters(filters),
  });
}

export function useLookupTransporter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ trnNo, save = false }) => gstApi.lookupTransporter(trnNo, { save }),
    onSuccess: (res) => {
      if (res?.saved) qc.invalidateQueries({ queryKey: transporterKeys.all });
    },
  });
}

export function useSaveTransporter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.saveTransporter(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: transporterKeys.all }),
  });
}

export function useDeleteTransporter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (transporterId) => gstApi.deleteTransporter(transporterId),
    onSuccess: () => qc.invalidateQueries({ queryKey: transporterKeys.all }),
  });
}
