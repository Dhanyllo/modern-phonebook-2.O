import { useEffect } from "react";
import styles from "./Toast.module.css";

function Toast({ toast, onDismiss }) {
  const { message, type, duration } = toast;

  useEffect(() => {
    const timer = setTimeout(onDismiss, duration);

    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  return (
    <div
      className={`${styles.toast} ${styles[type]}`}
      role={type === "error" ? "alert" : "status"}
      aria-live={type === "error" ? "assertive" : "polite"}
    >
      <span className={styles.message}>{message}</span>

      <button
        type="button"
        className={styles.closeButton}
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

export default Toast;
