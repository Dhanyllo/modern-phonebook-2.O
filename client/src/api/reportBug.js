import axiosClient from "./axiosClient";

export async function reportBug(apiUrl, formData) {
  try {
    const response = await axiosClient.post(`${apiUrl}/report-bug`, formData, {
      withCredentials: true,
    });

    return response.data;
  } catch (error) {
    if (error.code === "ETIMEDOUT" || error.code === "ECONNABORTED") {
      throw new Error("The request took too long. Please try again.");
    }

    throw error;
  }
}
