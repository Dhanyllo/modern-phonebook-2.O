import { useMutation, useQueryClient } from "@tanstack/react-query";

import { markNotificationAsRead } from "../../api/markNotificationAsRead";
import { markAllNotificationsAsRead } from "../../api/markAllNotificationsAsRead";
import { deleteNotification } from "../../api/deleteNotification";

import { notificationQueryKeys } from "./notificationQueryKeys";

export function useNotificationMutations() {
  const queryClient = useQueryClient();

  // Invalidate notification-related queries
  const invalidateNotificationQueries = () => {
    queryClient.invalidateQueries({
      queryKey: notificationQueryKeys.list(),
    });

    queryClient.invalidateQueries({
      queryKey: notificationQueryKeys.unreadCount(),
    });
  };

  // Mark an individual notification as read
  const markAsReadMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: invalidateNotificationQueries,
  });

  // Mark all notifications as read
  const markAllAsReadMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: invalidateNotificationQueries,
  });

  // Delete an individual notification
  const deleteNotificationMutation = useMutation({
    mutationFn: deleteNotification,
    onSuccess: invalidateNotificationQueries,
  });

  return {
    markAsRead: markAsReadMutation.mutate,
    markAsReadAsync: markAsReadMutation.mutateAsync,

    markAllAsRead: markAllAsReadMutation.mutate,
    markAllAsReadAsync: markAllAsReadMutation.mutateAsync,

    removeNotification: deleteNotificationMutation.mutate,

    isMarkingAsRead: markAsReadMutation.isPending,
    markingNotificationId: markAsReadMutation.variables ?? null,
    markAsReadError: markAsReadMutation.error,
    isMarkingAllAsRead: markAllAsReadMutation.isPending,
    isDeletingNotification: deleteNotificationMutation.isPending,

    deletingNotificationId: deleteNotificationMutation.variables ?? null,

    markAsReadError: markAsReadMutation.error,
    markAllAsReadError: markAllAsReadMutation.error,
    deleteNotificationError: deleteNotificationMutation.error,
  };
}
