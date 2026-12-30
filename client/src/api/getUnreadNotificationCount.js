import axiosClient from "../api/axiosClient";
import { handleNotificationApiError } from "./notificationApiError";

export async function getUnreadNotificationCount() {
  try {
    const res = await axiosClient.get("/api/notifications/unread-count");

    return res.data;
  } catch (err) {
    handleNotificationApiError(
      err,
      "Unable to retrieve unread notification count.",
    );
  }
}
