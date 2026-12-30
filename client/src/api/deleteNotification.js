import axiosClient from "../api/axiosClient";
import { handleNotificationApiError } from "./notificationApiError";

export async function deleteNotification(notificationId) {
  try {
    const res = await axiosClient.delete(
      `/api/notifications/${notificationId}`,
    );

    return res.data;
  } catch (err) {
    handleNotificationApiError(err, "Unable to delete notification.");
  }
}
