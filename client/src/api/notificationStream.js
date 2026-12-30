const API_URL = import.meta.env.VITE_API_URL;

/**
 * Opens a Server-Sent Events connection for notifications.
 *
 * @param {object} callbacks
 * @param {Function} callbacks.onNotification
 * @param {Function} callbacks.onConnected
 * @param {Function} callbacks.onError
 * @returns {{ close: Function }}
 */
export const connectNotificationStream = ({
  onNotification,
  onConnected,
  onError,
} = {}) => {
  if (!API_URL) {
    throw new Error("API URL is not configured.");
  }

  const eventSource = new EventSource(`${API_URL}/api/notifications/stream`, {
    withCredentials: true,
  });

  // The backend sends this event when the connection is established.
  eventSource.addEventListener("connected", (event) => {
    try {
      const data = JSON.parse(event.data);

      onConnected?.(data);
    } catch (error) {
      console.error("Failed to parse notification connection event:", error);
    }
  });

  // The backend sends this event whenever a notification is created.
  eventSource.addEventListener("notification", (event) => {
    try {
      const notification = JSON.parse(event.data);

      onNotification?.(notification);
    } catch (error) {
      console.error("Failed to parse notification event:", error);
    }
  });

  eventSource.onerror = (error) => {
    onError?.({
      error,
      readyState: eventSource.readyState,
    });
  };

  return {
    close: () => {
      eventSource.close();
    },
  };
};
