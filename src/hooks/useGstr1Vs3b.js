import { useQuery } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const gstr1Vs3bKeys = {
  all: ['gstr1-vs-3b'],
  query: (params) => ['gstr1-vs-3b', params],
};

export function useGstr1Vs3b(params) {
  return useQuery({
    queryKey: gstr1Vs3bKeys.query(params),
    queryFn: () => gstApi.reconcileGstr1Vs3b(params),
    enabled: Boolean(params?.gstin && (/^(0[1-9]|1[0-2])\d{4}$/.test(params.from_period || '') || /^(0[1-9]|1[0-2])\d{4}$/.test(params.period || ''))),
  });
}
