import axiosClient from "./axiosClient";

export const contactSupport = async (apiUrl, payload) => {
  try {
    const response = await axiosClient.post(
      `${apiUrl}/api/support/contact`,
      payload,
      {
        withCredentials: true,
      },
    );

    return response.data;
  } catch (error) {
    if (error.code === "ETIMEDOUT" || error.code === "ECONNABORTED") {
      throw new Error("The request took too long. Please try again.");
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      "Unable to submit your support request.";

    const apiError = new Error(message);

    apiError.status = error.response?.status;

    throw apiError;
  }
};
