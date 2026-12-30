import axiosClient from "../api/axiosClient";
import { handleNotificationApiError } from "./notificationApiError";

export async function getNotifications({ limit = 10, offset = 0 } = {}) {
  try {
    const res = await axiosClient.get("/api/notifications", {
      params: {
        limit,
        offset,
      },
    });

    return res.data;
  } catch (err) {
    handleNotificationApiError(err, "Unable to retrieve notifications.");
  }
}
