import { redirect } from "react-router-dom";
import { checkAuthStatus } from "./api/checkAuthStatus.js";

export const requireAuthLoader = async () => {
  const apiUrl = import.meta.env.VITE_API_URL;

  const data = await checkAuthStatus(apiUrl);

  // Unauthenticated user
  if (data.redirectToLogin || !data.authenticated) {
    return redirect("/login");
  }

  // Timeout, network failure, or server error
  if (data.error) {
    throw new Error(data.message);
  }

  return null;
};
