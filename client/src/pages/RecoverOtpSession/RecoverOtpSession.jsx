import { useState, useEffect } from "react";
import {
  Form,
  useActionData,
  useNavigation,
  useNavigate,
  NavLink,
  useLocation,
} from "react-router-dom";

import { MdOutlineKeyboardArrowLeft } from "react-icons/md";
import { AiOutlineMail } from "react-icons/ai";
import { Loader2, ShieldCheck, MailCheck } from "lucide-react";

import { useDarkMode } from "../../hooks/useDarkmode";
import { recoverOtpSession } from "../../api/recoverOtpSession";

import styles from "./RecoverOtpSession.module.css";

export const action = async ({ request }) => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();

  const email = formData.get("email");

  if (!email || !email.trim()) {
    return {
      error: "Please enter your registered email address.",
    };
  }

  const payload = {
    email: email.trim().toLowerCase(),
  };

  try {
    const result = await recoverOtpSession(apiUrl, payload);

    if (!result?.success) {
      return {
        error:
          result?.message ||
          "Unable to recover your verification session. Please try again.",
      };
    }

    return {
      success: true,
      message:
        result.message ||
        "If your account is eligible, a new verification code will be sent to your email.",
    };
  } catch (error) {
    return {
      error:
        error.response?.data?.message ||
        "We couldn't process your request right now. Please try again shortly.",
    };
  }
};

const RecoverOtpSession = () => {
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || "");

  const { darkMode } = useDarkMode();

  const actionData = useActionData();
  const navigation = useNavigation();
  const navigate = useNavigate();

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (actionData?.success) {
      const timer = setTimeout(() => {
        navigate("/verify-otp", { replace: true });
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [actionData?.success, navigate]);

  return (
    <div data-darkmode={darkMode} className={styles.page}>
      <div className={styles.card}>
        <div className={styles.iconWrapper}>
          <ShieldCheck size={30} strokeWidth={1.8} />
        </div>

        <h2 className={styles.title}>Recover Verification</h2>

        <p className={styles.subtitle}>
          Your verification session is missing or has expired. Don't worry, you
          can request a new verification code to continue setting up your
          account.
        </p>

        {actionData?.error ? (
          <div role="alert" className={styles.errorMessage}>
            {actionData.error}
          </div>
        ) : actionData?.success ? (
          <div role="status" className={styles.successMessage}>
            <MailCheck size={19} />
            <span>{actionData.message}</span>
          </div>
        ) : null}

        <Form method="post" className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="recoveryEmail">Email Address</label>

            <div className={styles.inputWrapper}>
              <AiOutlineMail className={styles.inputIcon} size={20} />

              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                id="recoveryEmail"
                placeholder="Enter your registered email"
                autoComplete="email"
                required
                disabled={isSubmitting || actionData?.success}
              />
            </div>
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting || actionData?.success}
          >
            {isSubmitting ? (
              <span className={styles.buttonContent}>
                <Loader2 size={18} className={styles.spinner} />
                Requesting...
              </span>
            ) : actionData?.success ? (
              "Request Sent"
            ) : (
              "Request New Verification Code"
            )}
          </button>
        </Form>

        <div className={styles.footer}>
          <NavLink to="/register" className={styles.backLink}>
            <MdOutlineKeyboardArrowLeft size={20} />
            Back to registration
          </NavLink>
        </div>
      </div>
    </div>
  );
};

export default RecoverOtpSession;
