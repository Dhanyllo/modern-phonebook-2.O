import axiosClient from "./axiosClient";

export async function bulkDeleteContacts(apiUrl, contactIds) {
  try {
    const res = await axiosClient.delete(`${apiUrl}/contacts/bulk-delete`, {
      data: { contactIds },
      withCredentials: true,
      timeout: 90000, // 90 seconds (1 minute 30 seconds)
    });

    return res.data;
  } catch (err) {
    // Request timed out
    if (err.code === "ETIMEDOUT" || err.code === "ECONNABORTED") {
      const error = new Error("The request took too long. Please try again.");

      error.code = "REQUEST_TIMEOUT";
      error.status = 408;
      throw error;
    }

    // Server returned an HTTP error
    if (err.response) {
      const status = err.response.status;

      if (status === 401) {
        const error = new Error("Not authenticated");
        error.status = 401;
        error.code = err.response.data?.code;
        throw error;
      }

      const error = new Error(
        err.response.data?.message || "Unable to delete selected contacts.",
      );

      error.status = status;
      error.code = err.response.data?.code;
      throw error;
    }

    // Network failure
    if (err.request) {
      const error = new Error(
        "Unable to reach the server. Please check your internet connection.",
      );

      error.code = "NETWORK_ERROR";
      throw error;
    }

    // Unexpected error
    const error = new Error("Unable to delete selected contacts.");
    error.code = "UNKNOWN_ERROR";
    throw error;
  }
}
