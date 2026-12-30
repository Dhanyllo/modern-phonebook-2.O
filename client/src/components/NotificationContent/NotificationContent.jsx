import { Bell, CheckCheck, Trash2, Clock, ArrowRight } from "lucide-react";

import styles from "./NotificationContent.module.css";

function NotificationContent({
  notifications = [],
  unreadCount = 0,
  isLoading = false,
  isError = false,
  hasMore = false,
  isFetchingNextPage = false,
  isMarkingAllAsRead = false,
  markAllAsReadError = null,
  onMarkAllAsRead,
  onDelete,
  isDeletingNotification = false,
  deletingNotificationId = null,
  deleteNotificationError = null,
  onNotificationClick,
  onRetry,
  isRetrying = false,
  onLoadMore,
  isMarkingAsRead = false,
  markingNotificationId = null,
  markAsReadError = null,
}) {
  const hasNotifications = notifications.length > 0;

  const formatNotificationDate = (date) => {
    if (!date) return "";

    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) return "";

    const now = new Date();
    const difference = now - notificationDate;

    const minutes = Math.floor(difference / 60000);
    const hours = Math.floor(difference / 3600000);
    const days = Math.floor(difference / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return notificationDate.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year:
        notificationDate.getFullYear() !== now.getFullYear()
          ? "numeric"
          : undefined,
    });
  };

  return (
    <div className={styles.notificationContent}>
      {/* Header */}
      <div className={styles.notificationHeader}>
        <div className={styles.headerTitle}>
          <h3>Notifications</h3>

          {unreadCount > 0 && (
            <span className={styles.unreadBadge}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            className={styles.markAllButton}
            onClick={onMarkAllAsRead}
            disabled={isMarkingAllAsRead}
          >
            {isMarkingAllAsRead ? (
              <>
                <span className={styles.buttonSpinner} />
                <span>Marking...</span>
              </>
            ) : (
              <>
                <CheckCheck size={16} />
                <span>Mark all as read</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Mark all as read error */}
      {markAllAsReadError && (
        <div className={styles.actionError} role="alert">
          {markAllAsReadError.message ||
            "Unable to mark all notifications as read. Please try again."}
        </div>
      )}

      {deleteNotificationError && (
        <div className={styles.actionError} role="alert">
          {deleteNotificationError.message ||
            "Unable to delete notification. Please try again."}
        </div>
      )}

      {markAsReadError && (
        <div className={styles.actionError} role="alert">
          {markAsReadError.message ||
            "Unable to mark notification as read. Please try again."}
        </div>
      )}

      {/* Notification body */}
      <div className={styles.notificationBody}>
        {isLoading ? (
          <div className={styles.statusContainer}>
            <div className={styles.loadingSpinner} />
            <p>Loading notifications...</p>
          </div>
        ) : isError ? (
          <div className={styles.statusContainer}>
            <div className={styles.statusIcon}>
              <Bell size={30} />
            </div>

            <h4>Unable to load notifications</h4>

            <p>
              Something went wrong while retrieving your notifications. Please
              try again.
            </p>

            <button
              type="button"
              className={styles.retryButton}
              onClick={onRetry}
              disabled={isRetrying}
            >
              {isRetrying ? (
                <>
                  <span className={styles.buttonSpinner} />
                  Retrying...
                </>
              ) : (
                "Try Again"
              )}
            </button>
          </div>
        ) : !hasNotifications ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <Bell size={34} strokeWidth={1.6} />
            </div>

            <h4>You're all caught up!</h4>

            <p>
              You don't have any notifications right now. We'll let you know
              when something important happens.
            </p>
          </div>
        ) : (
          <div className={styles.notificationList}>
            {notifications.map((notification) => {
              const isMarkingThisNotification =
                isMarkingAsRead &&
                String(markingNotificationId) === String(notification.id);

              return (
                <div
                  key={notification.id}
                  className={`${styles.notificationItem} ${
                    !notification.is_read ? styles.unread : ""
                  }`}
                >
                  <button
                    type="button"
                    className={styles.notificationMain}
                    onClick={() => onNotificationClick?.(notification)}
                    disabled={isMarkingThisNotification}
                  >
                    <div className={styles.notificationIcon}>
                      <Bell size={19} />
                    </div>

                    <div className={styles.notificationDetails}>
                      <div className={styles.notificationTitle}>
                        <h4>{notification.title}</h4>

                        {!notification.is_read && (
                          <span className={styles.unreadDot} />
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <span className={styles.notificationTime}>
                        <Clock size={13} />
                        {formatNotificationDate(notification.created_at)}

                        {isMarkingThisNotification && (
                          <span
                            className={styles.readSpinner}
                            aria-label="Marking notification as read"
                          />
                        )}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={styles.deleteButton}
                    aria-label="Delete notification"
                    title="Delete notification"
                    onClick={() => onDelete?.(notification.id)}
                    disabled={isDeletingNotification}
                  >
                    {isDeletingNotification &&
                    String(deletingNotificationId) ===
                      String(notification.id) ? (
                      <span className={styles.deleteSpinner} />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      {hasNotifications && !isLoading && !isError && (
        <div className={styles.notificationFooter}>
          <span>
            Showing {notifications.length}{" "}
            {notifications.length === 1 ? "notification" : "notifications"}
          </span>

          {hasMore && (
            <button
              type="button"
              className={styles.loadMoreButton}
              onClick={onLoadMore}
              disabled={isFetchingNextPage}
            >
              {isFetchingNextPage ? (
                <>
                  <span className={styles.loadingSpinner} />
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <span>Load more</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationContent;
