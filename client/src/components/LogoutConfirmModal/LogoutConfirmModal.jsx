import { useEffect } from "react";
import ReactDOM from "react-dom";
import { motion } from "framer-motion";
import { useUI } from "../../context/UIContext";
import { logoutUser } from "../../api/logoutUser";
import { useNavigate } from "react-router-dom";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import styles from "./LogoutConfirmModal.module.css";

const modalVariants = {
  hidden: { opacity: 0, scale: 0.9, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.25, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    y: 20,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

const LogoutConfirmModal = () => {
  const queryClient = useQueryClient();
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const { activeModal, setActiveModal } = useUI();
  const navigate = useNavigate();

  const closeModal = () => setActiveModal(null);

  const logoutMutation = useMutation({
    mutationFn: () => logoutUser(apiUrl),

    onSuccess: (result) => {
      if (!result.success) {
        throw new Error(result.message || "Logout failed. Please try again.");
      }

      queryClient.clear();
      setActiveModal(null);
      navigate("/login", { replace: true });
    },
    onError: (error) => {
      console.error("Logout failed:", error);

      if (error.status === 401) {
        queryClient.clear();
        setActiveModal(null);
        navigate("/login", { replace: true });
      }
    },
  });

  const handleLogout = () => {
    if (logoutMutation.isPending) return;

    logoutMutation.mutate();
  };

  useEffect(() => {
    if (activeModal === "logout") {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [activeModal]);

  return ReactDOM.createPortal(
    <div
      className={styles.modalOverlay}
      onClick={(e) => {
        e.stopPropagation();
        closeModal();
      }}
    >
      <motion.div
        className={styles.modalContainer}
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={styles.modalTitle}>Logout Confirmation</h2>

        <p className={styles.modalMessage}>
          Are you sure you want to log out? You’ll need to sign back in to
          access your account.
        </p>

        {logoutMutation.isError && (
          <div className={styles.errorMessage} role="alert">
            {logoutMutation.error?.message ||
              "Something went wrong while logging out. Please try again."}
          </div>
        )}

        <div className={styles.buttonGroup}>
          <button
            className={styles.logoutBtn}
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            {logoutMutation.isPending ? "Logging out..." : "Logout"}
          </button>

          <button
            className={styles.cancelBtn}
            onClick={closeModal}
            disabled={logoutMutation.isPending}
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>,
    document.getElementById("modal-root"),
  );
};

export default LogoutConfirmModal;
