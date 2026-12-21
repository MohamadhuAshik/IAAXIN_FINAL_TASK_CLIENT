import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gstApi } from '../api/gstApi.js';
import { notificationKeys } from './useNotifications.js';

export const noticeKeys = {
  all: ['notices'],
  list: (filters) => ['notices', 'list', filters],
};

export function useNotices(filters) {
  return useQuery({
    queryKey: noticeKeys.list(filters),
    queryFn: () => gstApi.listNotices(filters),
  });
}

export function useCreateNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => gstApi.createNotice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useUpdateNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ noticeId, payload }) => gstApi.updateNotice(noticeId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useDeleteNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noticeId) => gstApi.deleteNotice(noticeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    },
  });
}
