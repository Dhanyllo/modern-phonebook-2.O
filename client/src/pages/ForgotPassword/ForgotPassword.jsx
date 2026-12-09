import { useDarkMode } from "../../hooks/useDarkmode";
import { MdOutlineKeyboardArrowLeft } from "react-icons/md";
import { AiOutlineMail } from "react-icons/ai";
import { NavLink, Form, useActionData, useNavigation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import styles from "./ForgotPassword.module.css";
import { forgotPassword } from "../../api/forgotPassword";

export async function action({ request }) {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();

  const email = formData.get("email");

  if (!email || !email.trim()) {
    return {
      error: "Please enter your email address.",
    };
  }

  const payload = {
    email: email.trim().toLowerCase(),
  };

  try {
    const result = await forgotPassword(apiUrl, payload);

    return {
      success: true,
      message: result.message,
    };
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

const ForgotPassword = () => {
  const { darkMode } = useDarkMode();

  const actionData = useActionData();
  const navigation = useNavigation();

  const isSubmitting = navigation.state === "submitting";

  return (
    <div data-darkmode={darkMode} className={styles.container}>
      {/* Left Side */}
      <div className={styles.leftSide}></div>

      {/* Right Side */}
      <div className={styles.rightSide}>
        <div className={styles.rightSideContent}>
          <div className={styles.forgotPasswordLayer1}>Reset your password</div>

          <div className={styles.Layer1Desc}>
            Enter your email and we will send you an email to reset your
            password.
          </div>

          <div className={styles.forgotPasswordLayer2}>
            <Form method="post">
              <div className={styles.passwordFormWrap}>
                <label htmlFor="passwordChange">Email</label>

                <div className={styles.passwordInputWrap}>
                  <input
                    type="email"
                    placeholder="daniotchere@gmail.com"
                    name="email"
                    id="passwordChange"
                    required
                    autoComplete="email"
                    disabled={isSubmitting}
                  />

                  <AiOutlineMail className={styles.emailIcon} />
                </div>

                {actionData?.error && (
                  <p className={styles.errorMessage}>{actionData.error}</p>
                )}

                {actionData?.success && (
                  <p className={styles.successMessage}>{actionData.message}</p>
                )}

                <button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <span className={styles.buttonContent}>
                      <Loader2 className={styles.loadingSpinner} size={18} />
                      <div>Sending...</div>
                    </span>
                  ) : (
                    "Send password reset email"
                  )}
                </button>
              </div>
            </Form>

            <div className={styles.backToMenu}>
              <NavLink className={styles.mainMenuLink} to="/login">
                <MdOutlineKeyboardArrowLeft className={styles.leftArrow} />
                Back to login
              </NavLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
