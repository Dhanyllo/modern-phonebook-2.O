import AuthSidePanel from "../../components/AuthSidePanel/AuthSidePanel";
import { useState, useEffect } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { GoogleButton } from "../../components/GoogleButton/GoogleButton";
import { useDarkMode } from "../../hooks/useDarkmode";
import { loginUser } from "../../api/LoginUser";
import {
  Form,
  Link,
  useNavigation,
  useActionData,
  useNavigate,
  redirect,
} from "react-router-dom";
import styles from "./Login.module.css";

// --- Action function for the form ---
export async function action({ request }) {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();

  const email = formData.get("email");
  const password = formData.get("password");

  const payload = {
    email,
    password,
  };

  try {
    await loginUser(apiUrl, payload);

    return redirect("/", { replace: true });
  } catch (error) {
    // Account exists but email verification is incomplete
    if (error.status === 403 && error.code === "EMAIL_NOT_VERIFIED") {
      return {
        error:
          "Your email address has not been verified. Redirecting you to email verification...",
        redirectToRecovery: true,
        email,
      };
    }

    if (error.status === 400) {
      return {
        error: "Invalid email or password.",
      };
    }

    return {
      error: error.message || "Something went wrong. Please try again.",
    };
  }
}

const Login = () => {
  const { darkMode } = useDarkMode();
  const apiUrl = import.meta.env.VITE_API_URL;
  const [showPassword, setShowPassword] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const navigate = useNavigate();

  const navigation = useNavigation();
  const actionData = useActionData();
  const isPending = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData?.redirectToRecovery) return;

    setIsRedirecting(true);

    const timer = setTimeout(() => {
      navigate("/recover-verification", {
        replace: true,
        state: {
          email: actionData.email,
        },
      });
    }, 3000);

    return () => clearTimeout(timer);
  }, [actionData, navigate]);

  const handleGoogleLogin = () => {
    window.location.href = `${apiUrl}/google`;
  };

  return (
    <div data-darkmode={darkMode} className={styles.pageContainer}>
      <AuthSidePanel />

      <div className={styles.rightSection}>
        <div className={`${styles.circle} ${styles.circlePrimary}`} />
        <div className={`${styles.circle} ${styles.circleAccent}`} />
        <div className={`${styles.circle} ${styles.circleSecondary}`} />

        <div className={styles.formWrapperMain}>
          <div className={styles.header}>
            <div className={styles.badge}>
              <span className={styles.badgeDot}></span>
              Welcome Back 👋
            </div>

            <div className={styles.title}>
              <span className={styles.gradientText}>Sign In</span>
            </div>
            <div className={styles.subtitle}>
              Enter your credentials to access your Modern Phonebook Account
            </div>
          </div>

          <div className={styles.formWrapper}>
            <Form method="post" className={styles.form}>
              <div className={styles.inputWrapper}>
                <label htmlFor="email" className={styles.label}>
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  disabled={isPending || isRedirecting}
                  type="email"
                  placeholder="damien.james@gmail.com"
                  className={styles.inputField}
                  required
                />
              </div>

              <div className={styles.inputWrapper}>
                <label htmlFor="password" className={styles.label}>
                  Password
                </label>
                <div className={styles.passwordWrapper}>
                  <input
                    id="password"
                    name="password"
                    disabled={isPending || isRedirecting}
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className={styles.inputField}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className={styles.passwordToggle}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className={styles.passwordIcon} />
                    ) : (
                      <Eye className={styles.passwordIcon} />
                    )}
                  </button>
                </div>
              </div>

              {actionData?.error && (
                <div className={styles.errorMessage}>{actionData.error}</div>
              )}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={isPending || isRedirecting}
              >
                {isPending ? (
                  <div className={styles.loadingWrapper}>
                    <Loader2 className={styles.loadingIcon} />
                    Signing In...
                  </div>
                ) : isRedirecting ? (
                  <div className={styles.loadingWrapper}>
                    <Loader2 className={styles.loadingIcon} />
                    Redirecting...
                  </div>
                ) : (
                  <div className={styles.buttonContent}>
                    Sign In
                    <svg
                      className={styles.arrowIcon}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 7l5 5m0 0l-5 5m5-5H6"
                      />
                    </svg>
                  </div>
                )}
              </button>

              <div
                className={styles.orDivider}
                aria-hidden="false"
                role="separator"
              >
                <span className={styles.orDividerText}>OR</span>
              </div>

              <GoogleButton
                label="Continue with Google"
                onClick={handleGoogleLogin}
              />

              <div className={styles.signInText}>
                Don't have an account?{" "}
                <Link to="/register" className={styles.signInLink}>
                  Create Account
                </Link>
              </div>

              <div className={styles.signInText}>
                <Link to="/forgotPassword" className={styles.signInLink}>
                  Forgot your password?
                </Link>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
