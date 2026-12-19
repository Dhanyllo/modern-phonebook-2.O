import { useEffect, useRef, useState } from "react";
import {
  Form,
  redirect,
  useActionData,
  useNavigation,
  useNavigate,
} from "react-router-dom";

import { KeyRound, ArrowLeft } from "lucide-react";
import { changePassword } from "../../api/changePassword";
import { useDarkMode } from "../../hooks/useDarkmode";
import styles from "./ChangePassword.module.css";

// --------------------------------------------------
// Action
// --------------------------------------------------

export const action = async ({ request }) => {
  const formData = await request.formData();
  const apiUrl = import.meta.env.VITE_API_URL;

  const currentPassword = formData.get("currentPassword");
  const newPassword = formData.get("newPassword");
  const confirmPassword = formData.get("confirmPassword");

  // Validate password confirmation.
  if (newPassword !== confirmPassword) {
    return {
      error: "New passwords do not match.",
    };
  }

  // Prevent users from submitting their existing password.
  if (currentPassword === newPassword) {
    return {
      error: "Your new password must be different from your current password.",
    };
  }

  try {
    const data = await changePassword(apiUrl, {
      oldPassword: currentPassword,
      newPassword,
    });

    return {
      success: true,
      message: data.message || "Password updated successfully.",
    };
  } catch (error) {
    if (error.status === 401) {
      return redirect("/login");
    }

    return {
      error:
        error.message || "Unable to update your password. Please try again.",
    };
  }
};

// --------------------------------------------------
// Component
// --------------------------------------------------

const ChangePassword = () => {
  const { darkMode } = useDarkMode();

  const actionData = useActionData();
  const navigation = useNavigation();
  const navigate = useNavigate();
  const isSubmitting = navigation.state === "submitting";
  const [showSuccess, setShowSuccess] = useState(false);
  const formRef = useRef(null);

  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  };

  // Display success message temporarily.
  useEffect(() => {
    if (navigation.state === "submitting") {
      setShowSuccess(false);
      return;
    }

    if (actionData?.success) {
      setShowSuccess(true);

      // Clear the password fields after successful submission.
      formRef.current?.reset();

      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [actionData, navigation.state]);

  return (
    <div data-darkmode={darkMode} className={styles.page}>
      <div className={styles.card}>
        <button
          type="button"
          className={styles.backButton}
          onClick={handleBack}
        >
          <ArrowLeft size={18} />
          <span>Back</span>
        </button>
        <div className={styles.iconWrapper}>
          <KeyRound size={30} strokeWidth={1.8} />
        </div>

        <h2 className={styles.title}>Change Password</h2>

        <p className={styles.description}>
          Update your password to keep your account secure.
        </p>

        <Form method="post" className={styles.form} ref={formRef}>
          {/* Current Password */}
          <div className={styles.formGroup}>
            <label htmlFor="currentPassword">Current Password</label>

            <input
              type="password"
              id="currentPassword"
              name="currentPassword"
              autoComplete="current-password"
              required
            />
          </div>

          {/* New Password */}
          <div className={styles.formGroup}>
            <label htmlFor="newPassword">New Password</label>

            <input
              type="password"
              id="newPassword"
              name="newPassword"
              autoComplete="new-password"
              required
              minLength={6}
            />
          </div>

          {/* Confirm New Password */}
          <div className={styles.formGroup}>
            <label htmlFor="confirmPassword">Confirm New Password</label>

            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              required
              minLength={6}
            />
          </div>

          {/* Error Message */}
          {actionData?.error && (
            <div
              className={styles.errorMessage}
              role="alert"
              aria-live="polite"
            >
              {actionData.error}
            </div>
          )}

          {/* Success Message */}
          {showSuccess && actionData?.success && (
            <div
              className={styles.successMessage}
              role="status"
              aria-live="polite"
            >
              {actionData.message}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Updating Password..." : "Update Password"}
          </button>
        </Form>
      </div>
    </div>
  );
};

export default ChangePassword;
