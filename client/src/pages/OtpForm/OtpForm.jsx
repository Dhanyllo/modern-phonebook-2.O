import { useState, useEffect } from "react";
import {
  Form,
  Link,
  useActionData,
  useNavigation,
  useNavigate,
} from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import OtpInput from "../../components/OtpInput/OtpInput";
import { useDarkMode } from "../../hooks/useDarkmode";
import { verifyOtp } from "../../api/verifyOtp";
import { resendOtp } from "../../api/resendOtp";
import styles from "./OtpForm.module.css";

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

const RESEND_DELAY = 120;

const OtpForm = () => {
  const actionData = useActionData();
  const navigation = useNavigation();
  const navigate = useNavigate();

  const isPending = navigation.state === "submitting";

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

  const sessionExpired = Boolean(
    actionData?.sessionExpired || resendSessionExpired,
  );

  const signupRecoveryComplete = Boolean(actionData?.signupRecoveryComplete);

  const verificationComplete = Boolean(
    actionData?.success || signupRecoveryComplete,
  );

  const displayedError = isPending
    ? ""
    : notificationSource === "resend"
      ? activeError
      : actionData?.error || "";

  const handleOtpChange = (value) => {
    setOtpValue(value);
  };

  // Successful verification has different destinations
  // depending on the flow.
  useEffect(() => {
    if (signupRecoveryComplete) {
      const timer = setTimeout(() => {
        navigate("/login", { replace: true });
      }, 3000);

      return () => clearTimeout(timer);
    }

    if (actionData?.success) {
      const timer = setTimeout(() => {
        navigate("/", { replace: true });
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [actionData?.success, signupRecoveryComplete, navigate]);

  // OTP resend countdown.
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft]);

  // Clear resend success notification.
  useEffect(() => {
    if (!resendSuccess) return;

    const timer = setTimeout(() => {
      setResendSuccess("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [resendSuccess]);

  // Track whether the current notification came from
  // verification or the resend operation.
  useEffect(() => {
    if (navigation.state === "submitting") {
      setNotificationSource("verification");
    }
  }, [navigation.state]);

  const handleResend = async () => {
    if (isResending || timeLeft > 0 || sessionExpired || verificationComplete) {
      return;
    }

    setNotificationSource("resend");
    setIsResending(true);
    setActiveError("");
    setResendSuccess("");

    try {
      const result = await resendOtp(apiUrl);

      setOtpValue("");
      setOtpInputKey((prev) => prev + 1);
      setTimeLeft(RESEND_DELAY);

      setResendSuccess(
        result.message || "A new OTP has been sent to your email.",
      );
    } catch (error) {
      if (error.code === "OTP_SESSION_EXPIRED") {
        setResendSessionExpired(true);
      }

      setActiveError(
        error.message || "Unable to resend OTP. Please try again.",
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div data-darkmode={darkMode} className={styles.page}>
      <div className={styles.card}>
        <h2 className={styles.title}>Verify OTP</h2>

        <p className={styles.subtitle}>
          Enter the 6-digit code we sent to your email
        </p>

        {sessionExpired ? (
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
            <p>You will be redirected to the login page shortly....</p>
          </div>
        ) : (
          <>
            {actionData?.success && (
              <div className={styles.successMessage}>
                {actionData.message} <span>✅</span>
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
