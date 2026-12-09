import { Link, useRouteError } from "react-router-dom";
import { useDarkMode } from "../../hooks/useDarkmode";
import styles from "./ResetPasswordError.module.css";

const ResetPasswordError = () => {
  const { darkMode } = useDarkMode();
  const error = useRouteError();

  const errorMessage =
    error?.data || "Your password reset link is invalid or has expired.";

  return (
    <div data-darkmode={darkMode} className={styles.pageWrapper}>
      <div className={styles.changePasswordContainer}>
        <div className={styles.title}>Password reset unavailable</div>

        <div role="alert" aria-live="assertive" className={styles.errorMessage}>
          {errorMessage}
        </div>

        <Link to="/forgotPassword">Request a new password reset link</Link>
      </div>
    </div>
  );
};

export default ResetPasswordError;
