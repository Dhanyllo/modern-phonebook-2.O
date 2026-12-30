import { useEffect } from "react";
import { motion } from "framer-motion";
import ReactDOM from "react-dom";
import { RiCloseLine } from "react-icons/ri";

import { useUI } from "../../context/UIContext";
import NotificationContentContainer from "../NotificationContentContainer/NotificationContentContainer";

import styles from "./MobileNotificationModal.module.css";

function MobileNotificationModal() {
  const { activeModal, setActiveModal } = useUI();

  const isOpen = activeModal === "mobileNotification";

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const closeModal = () => {
    setActiveModal("null");
  };

  const modalVariants = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { duration: 0.3, ease: "easeOut" },
    },
    exit: {
      opacity: 0,
      scale: 0.95,
      y: 20,
      transition: { duration: 0.3, ease: "easeIn" },
    },
  };

  // Don't render the modal when it isn't active.
  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <motion.div
      className={styles.modalOverlay}
      onClick={closeModal}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        className={styles.mainContainer}
        onClick={(e) => e.stopPropagation()}
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <button
          type="button"
          className={styles.modalClose}
          onClick={closeModal}
          aria-label="Close notifications"
        >
          <RiCloseLine size={24} />
        </button>

        <div className={styles.notificationContainer}>
          <NotificationContentContainer isOpen={isOpen} />
        </div>
      </motion.div>
    </motion.div>,
    document.getElementById("modal-root"),
  );
}

export default MobileNotificationModal;
