import { useEffect } from "react";
import ReactDOM from "react-dom";
import { motion } from "framer-motion";
import { useUI } from "../../context/UIContext";
import styles from "./BulkDeleteConfirmModal.module.css";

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

const BulkDeleteConfirmModal = ({
  selectedCount,
  onConfirm,
  isDeleting = false,
}) => {
  const { setActiveModal } = useUI();

  const closeModal = () => {
    if (!isDeleting) {
      setActiveModal(null);
    }
  };

  const handleConfirm = () => {
    if (isDeleting || selectedCount === 0) return;

    onConfirm();
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  return ReactDOM.createPortal(
    <div className={styles.modalOverlay} onClick={closeModal}>
      <motion.div
        className={styles.modalContainer}
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={styles.modalTitle}>Delete Selected Contacts</h2>

        <p className={styles.modalMessage}>
          Are you sure you want to delete <strong>{selectedCount}</strong>{" "}
          selected contact{selectedCount !== 1 ? "s" : ""}?
          <br />
          <br />
          This action cannot be undone.
        </p>

        <div className={styles.buttonGroup}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={closeModal}
            disabled={isDeleting}
          >
            Cancel
          </button>

          <button
            type="button"
            className={styles.deleteBtn}
            onClick={handleConfirm}
            disabled={isDeleting || selectedCount === 0}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </motion.div>
    </div>,
    document.getElementById("modal-root"),
  );
};

export default BulkDeleteConfirmModal;
