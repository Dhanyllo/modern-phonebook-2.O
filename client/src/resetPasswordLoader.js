import { replace } from "react-router-dom";
import { createPasswordResetSession } from "./api/createPasswordResetSession";
import { checkPasswordResetSession } from "./api/checkPasswordResetSession";

export async function resetPasswordLoader({ request }) {
  const apiUrl = import.meta.env.VITE_API_URL;

  const url = new URL(request.url);
  const resetToken = url.searchParams.get("token");

  try {
    if (resetToken) {
      await createPasswordResetSession(apiUrl, resetToken);

      // Replace the URL containing the token in browser history.
      return replace("/resetPassword");
    }

    await checkPasswordResetSession(apiUrl);

    return null;
  } catch (error) {
    throw new Response(
      error.message || "Your password reset session is invalid or has expired.",
      {
        status: error.status || 500,
      },
    );
  }
}
