import axiosClient from "./axiosClient";

export async function createPasswordResetSession(apiUrl, resetToken) {
  try {
    const res = await axiosClient.post(
      `${apiUrl}/auth/password-reset/session`,
      { resetToken },
      {
        withCredentials: true,
        headers: {
          "X-Requested-With": "XMLHttpRequest",
        },
      },
    );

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
        err.response.data?.message ||
          "Unable to verify your password reset link.",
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
    const error = new Error("Unable to verify your password reset link.");

    error.code = "UNKNOWN_ERROR";
    throw error;
  }
}
