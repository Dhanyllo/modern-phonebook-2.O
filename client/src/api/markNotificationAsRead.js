import axiosClient from "../api/axiosClient";
import { handleNotificationApiError } from "./notificationApiError";

export async function markNotificationAsRead(notificationId) {
  try {
    const res = await axiosClient.patch(
      `/api/notifications/${notificationId}/read`,
    );

    return res.data;
  } catch (err) {
    handleNotificationApiError(err, "Unable to mark notification as read.");
  }
}
