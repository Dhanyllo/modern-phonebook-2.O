import { createContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import { checkAuthStatus } from "../api/checkAuthStatus";
import { connectNotificationStream } from "../api/notificationStream";
import { notificationQueryKeys } from "../hooks/notifications/notificationQueryKeys";

const API_URL = import.meta.env.VITE_API_URL;

export const NotificationStreamContext = createContext(null);

const NotificationStreamProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const location = useLocation();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const authCheckVersion = useRef(0);

  // Verify authentication when the application loads
  // and when the user navigates to another route.
  useEffect(() => {
    let isActive = true;
    const currentVersion = authCheckVersion.current;

    const verifySession = async () => {
      const result = await checkAuthStatus(API_URL);

      if (!isActive || currentVersion !== authCheckVersion.current) {
        return;
      }

      if (result?.redirectToLogin) {
        setIsAuthenticated(false);
        return;
      }

      if (result?.authenticated) {
        setIsAuthenticated(true);
      }

      // For temporary errors, preserve the existing
      // authentication state rather than treating them
      // as proof that the session has ended.
    };

    verifySession();

    return () => {
      isActive = false;
    };
  }, [location.pathname]);

  // Immediately close the stream after successful logout.
  useEffect(() => {
    const handleLogout = () => {
      authCheckVersion.current += 1;

      setIsAuthenticated(false);
      setIsConnected(false);
    };

    window.addEventListener("auth:logout", handleLogout);

    return () => {
      window.removeEventListener("auth:logout", handleLogout);
    };
  }, []);

  // Establish and maintain the notification stream.
  useEffect(() => {
    if (!isAuthenticated) return;

    const stream = connectNotificationStream({
      onConnected: () => {
        setIsConnected(true);
      },

      onNotification: (notification) => {
        console.log("New notification received:", notification);

        queryClient.invalidateQueries({
          queryKey: notificationQueryKeys.list(),
        });

        queryClient.invalidateQueries({
          queryKey: notificationQueryKeys.unreadCount(),
        });
      },

      onError: ({ readyState }) => {
        setIsConnected(false);

        if (readyState === EventSource.CONNECTING) {
          console.warn("Notification stream interrupted. Reconnecting...");
        } else if (readyState === EventSource.CLOSED) {
          console.warn("Notification stream closed.");
        }
      },
    });

    return () => {
      stream.close();
      setIsConnected(false);
    };
  }, [isAuthenticated, queryClient]);

  return (
    <NotificationStreamContext.Provider value={{ isConnected }}>
      {children}
    </NotificationStreamContext.Provider>
  );
};

export default NotificationStreamProvider;
