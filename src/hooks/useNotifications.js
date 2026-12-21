import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';

export const notificationKeys = {
  all: ['notifications'],
  list: (filters) => ['notifications', 'list', filters],
};

export function useNotifications(filters = {}) {
  return useQuery({
    queryKey: notificationKeys.list(filters),
    queryFn: () => gstApi.listNotifications(filters),
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ notificationId, read }) => gstApi.markNotificationRead(notificationId, read),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload = {}) => gstApi.markAllNotificationsRead(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useRunDueReminders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload = {}) => gstApi.runDueReminders(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}
