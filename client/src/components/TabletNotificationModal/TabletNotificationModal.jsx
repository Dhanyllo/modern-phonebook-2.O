import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { motion } from "framer-motion";
import ReactDOM from "react-dom";

import { useUI } from "../../context/UIContext";
import NotificationContentContainer from "../NotificationContentContainer/NotificationContentContainer";

import styles from "./TabletNotificationModal.module.css";

function TabletNotificationModal({ notificationPosition }) {
  const { activeModal, setActiveModal } = useUI();
  const [triangleLeft, setTriangleLeft] = useState(null);
  const notificationPanelRef = useRef(null);

  const isOpen = activeModal === "tabletNotification";

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const updateTrianglePosition = () => {
    const panel = notificationPanelRef.current;

    if (!panel) return;

    const panelRect = panel.getBoundingClientRect();

    const nextLeft = notificationPosition.center - panelRect.left - 10;

    setTriangleLeft(nextLeft);
  };

  useLayoutEffect(() => {
    if (!isOpen || !notificationPosition) return;

    updateTrianglePosition();

    window.addEventListener("resize", updateTrianglePosition);

    return () => {
      window.removeEventListener("resize", updateTrianglePosition);
    };
  }, [isOpen, notificationPosition]);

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
        id="notification-panel"
        ref={notificationPanelRef}
        className={styles.notificationContainer}
        style={
          triangleLeft !== null
            ? { "--triangle-left": `${triangleLeft}px` }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
        onAnimationComplete={(definition) => {
          if (definition === "visible") {
            updateTrianglePosition();
          }
        }}
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <NotificationContentContainer isOpen={isOpen} />
      </motion.div>
    </motion.div>,
    document.getElementById("modal-root"),
  );
}

export default TabletNotificationModal;
