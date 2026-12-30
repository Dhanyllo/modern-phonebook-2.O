import { useInfiniteQuery } from "@tanstack/react-query";
import { getNotifications } from "../../api/getNotifications";
import { notificationQueryKeys } from "./notificationQueryKeys";

export function useNotifications({ enabled = true } = {}) {
  return useInfiniteQuery({
    queryKey: notificationQueryKeys.list(),

    queryFn: ({ pageParam }) =>
      getNotifications({
        limit: 10,
        offset: pageParam,
      }),

    initialPageParam: 0,

    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.nextOffset : undefined,

    enabled,
    staleTime: 1000 * 30,
  });
}
