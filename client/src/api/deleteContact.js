import axiosClient from "./axiosClient";

export async function deleteContact(apiUrl, contactId) {
  try {
    const res = await axiosClient.delete(`${apiUrl}/contacts/${contactId}`, {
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
      const status = err.response.status;

      if (status === 401) {
        const error = new Error("Not authenticated");
        error.status = 401;
        error.code = err.response.data?.code;
        throw error;
      }

      if (status === 404) {
        const error = new Error(
          err.response.data?.message || "Contact not found",
        );

        error.status = 404;
        error.code = err.response.data?.code;
        throw error;
      }

      const error = new Error(
        err.response.data?.message || "Failed to delete contact",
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
    const error = new Error("Failed to delete contact");
    error.code = "UNKNOWN_ERROR";
    throw error;
  }
}
