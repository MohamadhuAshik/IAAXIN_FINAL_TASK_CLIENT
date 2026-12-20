import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const calendarKeys = {
  all: ['calendar'],
  list: (filters) => ['calendar', 'list', filters],
};

export function useCalendar(filters) {
  return useQuery({
    queryKey: calendarKeys.list(filters),
    queryFn: () => gstApi.listCalendar(filters),
  });
}

export function useGenerateCalendar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.generateCalendar(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.all });
    },
  });
}

export function useExtendDueDate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, returnType, period, extended_due_date, reason }) =>
      gstApi.extendCalendarDueDate(gstin, returnType, period, {
        extended_due_date,
        reason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.all });
    },
  });
}

export function useUpdateCalendarStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ gstin, returnType, period, status, filed_on, ack_num }) =>
      gstApi.updateCalendarStatus(gstin, returnType, period, {
        status,
        filed_on,
        ack_num,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: calendarKeys.all });
    },
  });
}
