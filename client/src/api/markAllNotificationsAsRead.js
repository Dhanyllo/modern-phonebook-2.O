import axiosClient from "../api/axiosClient";
import { handleNotificationApiError } from "./notificationApiError";

export async function markAllNotificationsAsRead() {
  try {
    const res = await axiosClient.patch("/api/notifications/read-all");

    return res.data;
  } catch (err) {
    handleNotificationApiError(err, "Unable to mark notifications as read.");
  }
}
