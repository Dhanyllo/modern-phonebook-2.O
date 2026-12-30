import { useQuery } from "@tanstack/react-query";
import { getUnreadNotificationCount } from "../../api/getUnreadNotificationCount";
import { notificationQueryKeys } from "./notificationQueryKeys";

export function useUnreadNotificationCount({ enabled = true } = {}) {
  return useQuery({
    queryKey: notificationQueryKeys.unreadCount(),

    queryFn: async () => {
      const response = await getUnreadNotificationCount();
      return response.unreadCount;
    },

    enabled,
    staleTime: 1000 * 30,
  });
}
