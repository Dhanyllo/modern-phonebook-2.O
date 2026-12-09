import axiosClient from "./axiosClient";

export async function updateContact(apiUrl, formData, id) {
  try {
    const res = await axiosClient.put(`${apiUrl}/contacts/${id}`, formData, {
      withCredentials: true,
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
      const error = new Error(
        err.response.status === 401
          ? "Not authenticated"
          : err.response.data?.message || "Failed to update contact",
      );

      error.status = err.response.status;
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
    const error = new Error("Failed to update contact");
    error.code = "UNKNOWN_ERROR";
    throw error;
  }
}
