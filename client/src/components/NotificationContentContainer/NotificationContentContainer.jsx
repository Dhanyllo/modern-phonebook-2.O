import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../hooks/notifications/useNotifications";
import { useUnreadNotificationCount } from "../../hooks/notifications/useUnreadNotificationCount";
import { useNotificationMutations } from "../../hooks/notifications/useNotificationMutations.js";

import NotificationContent from "../NotificationContent/NotificationContent";

function NotificationContentContainer({ isOpen = true, onNotificationClick }) {
  const navigate = useNavigate();
  const [isRetrying, setIsRetrying] = useState(false);

  // Notification list and pagination
  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useNotifications({ enabled: isOpen });

  // Unread notification count
  const { data: unreadCount = 0, refetch: refetchUnreadCount } =
    useUnreadNotificationCount({ enabled: isOpen });

  // Notification mutations
  const {
    markAsRead,
    markAsReadAsync,
    markAllAsRead,
    removeNotification,
    isMarkingAsRead,
    markingNotificationId,
    markAsReadError,
    markAllAsReadError,
    isMarkingAllAsRead,
    isDeletingNotification,
    deletingNotificationId,
    deleteNotificationError,
  } = useNotificationMutations();

  // Flatten paginated notification results
  const notifications = data?.pages.flatMap((page) => page.notifications) ?? [];

  // Handle notification clicks
  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await markAsReadAsync(notification.id);
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }

    const link = notification.link?.trim();

    if (link && link.startsWith("/") && !link.startsWith("//")) {
      navigate(link);
      onNotificationClick?.(notification);
    }
  };

  // Retry loading notifications and unread count

  const handleRetry = async () => {
    setIsRetrying(true);

    try {
      await refetch();
      await refetchUnreadCount();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <NotificationContent
      notifications={notifications}
      unreadCount={unreadCount}
      isLoading={isLoading}
      isError={isError}
      hasMore={hasNextPage ?? false}
      isFetchingNextPage={isFetchingNextPage}
      isMarkingAllAsRead={isMarkingAllAsRead}
      markAllAsReadError={markAllAsReadError}
      isDeletingNotification={isDeletingNotification}
      deletingNotificationId={deletingNotificationId}
      deleteNotificationError={deleteNotificationError}
      onMarkAsRead={markAsRead}
      onMarkAllAsRead={markAllAsRead}
      onDelete={removeNotification}
      onNotificationClick={handleNotificationClick}
      onRetry={handleRetry}
      isRetrying={isRetrying}
      onLoadMore={fetchNextPage}
      isMarkingAsRead={isMarkingAsRead}
      markingNotificationId={markingNotificationId}
      markAsReadError={markAsReadError}
    />
  );
}

export default NotificationContentContainer;
