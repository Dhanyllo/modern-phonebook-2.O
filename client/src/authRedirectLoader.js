import { redirect } from "react-router-dom";
import { checkAuthStatus } from "./api/checkAuthStatus.js";

export async function authRedirectLoader({ request }) {
  try {
    const url = new URL(request.url);

    const fromPasswordReset = url.searchParams.get("from") === "password-reset";

    const apiUrl = import.meta.env.VITE_API_URL;
    const authData = await checkAuthStatus(apiUrl);

    if (authData.authenticated && !fromPasswordReset) {
      return redirect("/", { replace: true });
    }

    return null;
  } catch (error) {
    if (error.response?.status === 401) {
      return null;
    }

    throw error;
  }
}
