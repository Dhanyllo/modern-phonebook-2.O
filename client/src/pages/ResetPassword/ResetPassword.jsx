import { useEffect } from "react";
import {
  Form,
  useActionData,
  useNavigation,
  useNavigate,
} from "react-router-dom";
import { useDarkMode } from "../../hooks/useDarkmode";
import { Loader2 } from "lucide-react";
import { resetPassword } from "../../api/resetPassword";
import styles from "./ResetPassword.module.css";

export async function action({ request }) {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();

  const newPassword = formData.get("newPassword");
  const confirmPassword = formData.get("confirmPassword");

  if (!newPassword || !confirmPassword) {
    return {
      error: "Please fill in all password fields.",
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      error: "Your passwords do not match.",
    };
  }

  if (newPassword.length < 8) {
    return {
      error: "Password must be at least 8 characters long.",
    };
  }

  if (new TextEncoder().encode(newPassword).length > 72) {
    return {
      error: "Your password exceeds the maximum supported length.",
    };
  }

  try {
    const result = await resetPassword(apiUrl, {
      newPassword,
    });

    if (!result?.success) {
      return {
        error: result?.message || "Unable to reset your password.",
      };
    }

    return {
      success: true,
      message: result.message,
    };
  } catch (error) {
    return {
      error: error.message || "Unable to reset your password.",
      status: error.status,
    };
  }
}

const ResetPassword = () => {
  const { darkMode } = useDarkMode();

  const navigate = useNavigate();
  const actionData = useActionData();
  const navigation = useNavigation();

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (actionData?.success) {
      const timer = setTimeout(() => {
        navigate("/login?from=password-reset", { replace: true });
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [actionData?.success, navigate]);

  return (
    <div data-darkmode={darkMode} className={styles.pageWrapper}>
      <div className={styles.changePasswordContainer}>
        {actionData?.success && (
          <div role="status" className={styles.successMessage}>
            {actionData.message} <span>✅</span>
          </div>
        )}

        <div className={styles.title}>Change your password</div>

        <Form method="post" className={styles.form}>
          <div className={styles.passwordInputNest}>
            <div className={styles.desc}>Enter your new password below.</div>

            <div className={styles.changePasswordInput1}>
              <label htmlFor="New">New Password</label>

              <input
                type="password"
                placeholder="New Password"
                name="newPassword"
                id="New"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            <div className={styles.changePasswordInput2}>
              <label htmlFor="Confirm">Confirm new password</label>

              <input
                type="password"
                placeholder="Confirm new password"
                name="confirmPassword"
                id="Confirm"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            {actionData?.error && (
              <div role="alert" className={styles.errorMessage}>
                {actionData.error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || actionData?.success}
            >
              {isSubmitting ? (
                <span className={styles.buttonContent}>
                  <Loader2 className={styles.loadingSpinner} size={18} />
                  <div>Changing Password...</div>
                </span>
              ) : (
                "Change Password"
              )}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default ResetPassword;
