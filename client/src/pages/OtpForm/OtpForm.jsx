import { useState, useEffect } from "react";
import {
  Form,
  Link,
  useActionData,
  useNavigation,
  useNavigate,
  useLocation,
  redirect,
} from "react-router-dom";

import { ArrowUpRight } from "lucide-react";
import OtpInput from "../../components/OtpInput/OtpInput";

import { useDarkMode } from "../../hooks/useDarkmode";

import { verifyOtp } from "../../api/verifyOtp";
import { resendOtp } from "../../api/resendOtp";

import { verifyPendingEmail } from "../../api/verifyPendingEmail";
import { resendPendingEmailOtp } from "../../api/resendPendingEmailOtp";

import { queryClient as globalQueryClient } from "../../queryClient";

import styles from "./OtpForm.module.css";

// --------------------------------------------------
// Signup OTP Action
// --------------------------------------------------

export const action = async ({ request }) => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();
  const otp = formData.get("otp");

  if (!otp || !/^\d{6}$/.test(otp)) {
    return {
      error: "Please enter a valid 6-digit OTP.",
    };
  }

  try {
    const result = await verifyOtp(apiUrl, { otp });

    if (result.flow === "signup_recovery") {
      return {
        signupRecoveryComplete: true,
        message: result.message,
      };
    }

    return {
      success: true,
      flow: result.flow,
      message: result.message,
    };
  } catch (error) {
    if (error.code === "OTP_SESSION_EXPIRED") {
      return {
        sessionExpired: true,
        error: error.message,
      };
    }

    return {
      error: error.message || "OTP verification failed.",
    };
  }
};

// --------------------------------------------------
// Pending Email Verification Action
// --------------------------------------------------

export const pendingEmailAction = async ({ request }) => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();
  const otp = formData.get("otp");

  if (!otp || !/^\d{6}$/.test(otp)) {
    return {
      error: "Please enter a valid 6-digit OTP.",
    };
  }

  try {
    const result = await verifyPendingEmail(apiUrl, { otp });

    // Update the cached profile after successful verification.
    if (result.user) {
      globalQueryClient.setQueryData(["myProfile"], (oldProfile) => ({
        ...oldProfile,
        user: result.user,
      }));
    } else {
      await globalQueryClient.invalidateQueries({
        queryKey: ["myProfile"],
      });
    }

    return {
      success: true,
      flow: "pending_email",
      message: result.message || "Your email address has been verified.",
    };
  } catch (error) {
    const errorStatus = error.response?.status ?? error.status;

    if (errorStatus === 401 || errorStatus === 403) {
      return redirect("/login");
    }

    return {
      error: error.message || "Email verification failed.",
    };
  }
};

// --------------------------------------------------
// Constants
// --------------------------------------------------

const RESEND_DELAY = 120;

// --------------------------------------------------
// Component
// --------------------------------------------------

const OtpForm = () => {
  const actionData = useActionData();
  const navigation = useNavigation();
  const navigate = useNavigate();
  const location = useLocation();

  const [returnTo] = useState(() => location.state?.from || "/");
  const isPending = navigation.state === "submitting";

  // Determine the verification flow from the current route.
  const isPendingEmailVerification = location.pathname === "/verify-email";

  const [otpValue, setOtpValue] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [otpInputKey, setOtpInputKey] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [activeError, setActiveError] = useState("");
  const [resendSessionExpired, setResendSessionExpired] = useState(false);
  const [resendSuccess, setResendSuccess] = useState("");
  const [notificationSource, setNotificationSource] = useState("");

  const { darkMode } = useDarkMode();

  const apiUrl = import.meta.env.VITE_API_URL;

  // --------------------------------------------------
  // Verification State
  // --------------------------------------------------

  const sessionExpired = Boolean(
    actionData?.sessionExpired || resendSessionExpired,
  );

  const signupRecoveryComplete = Boolean(actionData?.signupRecoveryComplete);

  const verificationComplete = Boolean(actionData?.success);

  const displayedError = isPending
    ? ""
    : notificationSource === "resend"
      ? activeError
      : actionData?.error || "";

  // --------------------------------------------------
  // OTP Input Handler
  // --------------------------------------------------

  const handleOtpChange = (value) => {
    setOtpValue(value);
  };

  // --------------------------------------------------
  // Successful Verification Navigation
  // --------------------------------------------------

  useEffect(() => {
    if (signupRecoveryComplete) {
      const timer = setTimeout(() => {
        navigate("/login", { replace: true });
      }, 3000);

      return () => clearTimeout(timer);
    }

    if (actionData?.success) {
      const destination = isPendingEmailVerification ? "/profile" : "/";

      const timer = setTimeout(() => {
        navigate(destination, {
          replace: true,
          ...(destination === "/profile" && {
            state: {
              from: returnTo,
            },
          }),
        });
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [
    actionData?.success,
    signupRecoveryComplete,
    isPendingEmailVerification,
    navigate,
  ]);

  // --------------------------------------------------
  // OTP Resend Countdown
  // --------------------------------------------------

  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft]);

  // --------------------------------------------------
  // Clear Resend Success Notification
  // --------------------------------------------------

  useEffect(() => {
    if (!resendSuccess) return;

    const timer = setTimeout(() => {
      setResendSuccess("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [resendSuccess]);

  // --------------------------------------------------
  // Track Notification Source
  // --------------------------------------------------

  useEffect(() => {
    if (navigation.state === "submitting") {
      setNotificationSource("verification");
    }
  }, [navigation.state]);

  // --------------------------------------------------
  // Resend OTP Handler
  // --------------------------------------------------

  const handleResend = async () => {
    if (isResending || timeLeft > 0 || sessionExpired || verificationComplete) {
      return;
    }

    setNotificationSource("resend");
    setIsResending(true);
    setActiveError("");
    setResendSuccess("");

    try {
      // Select the appropriate resend API.
      const result = isPendingEmailVerification
        ? await resendPendingEmailOtp(apiUrl)
        : await resendOtp(apiUrl);

      setOtpValue("");
      setOtpInputKey((prev) => prev + 1);
      setTimeLeft(RESEND_DELAY);

      setResendSuccess(
        result.message || "A new OTP has been sent to your email.",
      );
    } catch (error) {
      // Only signup verification uses the recovery-session mechanism.
      if (error.code === "OTP_SESSION_EXPIRED" && !isPendingEmailVerification) {
        setResendSessionExpired(true);
      }

      setActiveError(
        error.message || "Unable to resend OTP. Please try again.",
      );
    } finally {
      setIsResending(false);
    }
  };

  // --------------------------------------------------
  // Page Content
  // --------------------------------------------------

  const pageTitle = isPendingEmailVerification
    ? "Verify New Email"
    : "Verify OTP";

  const pageSubtitle = isPendingEmailVerification
    ? "Enter the 6-digit code we sent to your new email address."
    : "Enter the 6-digit code we sent to your email.";

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div data-darkmode={darkMode} className={styles.page}>
      <div className={styles.card}>
        <h2 className={styles.title}>{pageTitle}</h2>

        <p className={styles.subtitle}>{pageSubtitle}</p>

        {sessionExpired && !isPendingEmailVerification ? (
          <div className={styles.sessionExpiredMessage}>
            <div className={styles.errorMessage}>
              {displayedError || "Your verification session has expired."}
            </div>

            <Link
              to="/recover-verification"
              replace
              className={styles.recoveryLink}
            >
              Recover verification session
              <ArrowUpRight size={16} strokeWidth={2} />
            </Link>
          </div>
        ) : signupRecoveryComplete ? (
          <div className={styles.successMessage}>
            {actionData.message}

            <p>You will be redirected to the login page shortly...</p>
          </div>
        ) : (
          <>
            {actionData?.success && (
              <div className={styles.successMessage}>
                {actionData.message} <span>✅</span>
                <p>
                  {isPendingEmailVerification
                    ? "Redirecting you to your profile..."
                    : "Verification completed successfully."}
                </p>
              </div>
            )}

            {resendSuccess && (
              <div className={styles.successMessage}>{resendSuccess}</div>
            )}

            {displayedError && (
              <div className={styles.errorMessage}>{displayedError}</div>
            )}

            <Form method="post" id="otp-form" className={styles.form}>
              <input type="hidden" name="otp" value={otpValue} />

              <OtpInput
                key={otpInputKey}
                length={6}
                onChange={handleOtpChange}
              />

              <button
                type="submit"
                className={styles.verifyButton}
                disabled={
                  isPending ||
                  isResending ||
                  verificationComplete ||
                  otpValue.length !== 6
                }
              >
                {isPending ? "Verifying..." : "Verify"}
              </button>
            </Form>

            <p className={styles.resendText}>
              Didn't receive the code?{" "}
              {timeLeft > 0 ? (
                <span className={styles.timer}>
                  Resend in {Math.floor(timeLeft / 60)}:
                  {String(timeLeft % 60).padStart(2, "0")}
                </span>
              ) : (
                <button
                  type="button"
                  className={styles.resendBtn}
                  onClick={handleResend}
                  disabled={isResending || verificationComplete}
                >
                  {isResending ? "Resending..." : "Resend OTP"}
                </button>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default OtpForm;
