import axiosClient from "./axiosClient";

export const checkAuthStatus = async (apiUrl) => {
  try {
    const res = await axiosClient.get(`${apiUrl}/auth/check`, {
      withCredentials: true,
    });

    const data = res.data;

    if (!data.authenticated) {
      return { redirectToLogin: true };
    }

    return data;
  } catch (err) {
    console.error("Auth check failed:", err);

    // Request timed out
    if (err.code === "ETIMEDOUT" || err.code === "ECONNABORTED") {
      return {
        error: true,
        code: "REQUEST_TIMEOUT",
        message: "Authentication check timed out. Please try again.",
      };
    }

    // Server returned an HTTP error
    if (err.response) {
      if (err.response.status === 401) {
        return { redirectToLogin: true };
      }

      return {
        error: true,
        code: err.response.data?.code || "AUTH_CHECK_FAILED",
        message:
          err.response.data?.message ||
          "Unable to verify your authentication status.",
      };
    }

    // Network failure
    if (err.request) {
      return {
        error: true,
        code: "NETWORK_ERROR",
        message: "Unable to reach the server. Check your internet connection.",
      };
    }

    return {
      error: true,
      code: "UNKNOWN_ERROR",
      message: "An unexpected error occurred while checking authentication.",
    };
  }
};
