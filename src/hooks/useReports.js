import { useQuery } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const reportKeys = {
  all: ['reports'],
  byName: (name, params) => ['reports', name, params],
};

export function useGstReport(name, params = {}, enabled = true) {
  return useQuery({
    queryKey: reportKeys.byName(name, params),
    queryFn: () => gstApi.getReport(name, params),
    enabled,
  });
}
