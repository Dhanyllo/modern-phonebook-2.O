import { useEffect, useState, useRef, useLayoutEffect } from "react";
import ReactDOM from "react-dom";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { BsBrightnessHigh } from "react-icons/bs";
import { TfiHelpAlt } from "react-icons/tfi";
import { FiFlag, FiLogOut } from "react-icons/fi";
import { GrUpdate, GrDocumentVerified } from "react-icons/gr";
import { useUI } from "../../context/UIContext";
import { useDarkMode } from "../../hooks/useDarkmode";
import { fetchMyProfile } from "../../api/fetchMyProfile";
import { useQuery } from "@tanstack/react-query";
import styles from "./TabletProfileModal.module.css";

function TabletProfileModal({ profilePosition }) {
  const { darkMode, setDarkMode } = useDarkMode();
  const [triangleLeft, setTriangleLeft] = useState(null);
  const profilePanelRef = useRef(null);
  const location = useLocation();
  const { activeModal, setActiveModal } = useUI();
  const apiUrl = import.meta.env.VITE_API_URL;

  const isOpen = activeModal === "tabletProfile";

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const updateTrianglePosition = () => {
    const panel = profilePanelRef.current;

    if (!panel) return;

    const panelRect = panel.getBoundingClientRect();

    const nextLeft = profilePosition.center - panelRect.left - 10;

    setTriangleLeft(nextLeft);
  };

  useLayoutEffect(() => {
    if (!isOpen || !profilePosition) return;

    updateTrianglePosition();

    window.addEventListener("resize", updateTrianglePosition);

    return () => {
      window.removeEventListener("resize", updateTrianglePosition);
    };
  }, [isOpen, profilePosition]);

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

  const { data: profile } = useQuery({
    queryKey: ["myProfile"], // unique query key
    queryFn: () => fetchMyProfile(apiUrl),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  const user = profile?.user;

  const profilePicture = user?.image_url
    ? user.image_url.startsWith("http")
      ? user.image_url
      : `${apiUrl}${user.image_url}`
    : "/images/profile.jpg";

  const displayName =
    [user?.first_name, user?.other_names].filter(Boolean).join(" ") ||
    user?.email ||
    "User";

  return ReactDOM.createPortal(
    <motion.div
      className={styles.modalOverlay}
      onClick={(e) => {
        e.stopPropagation();
        setActiveModal("null");
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        id="profile-panel"
        ref={profilePanelRef}
        className={styles.profileContainer}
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
        <div className={styles.profileFieldLayer1}>
          <div className={styles.profileImageContainer}>
            <img
              className={styles.picture}
              src={profilePicture}
              alt="profile-icon"
            />
          </div>
          <div className={styles.profileName}>{displayName}</div>
        </div>

        <hr className={styles.profileHr1} />

        <div className={styles.profileFieldLayer2}>
          <Link
            to="/profile"
            state={{ from: location.pathname }}
            onClick={() => setActiveModal(null)}
            className={styles.profileLayer2Link}
          >
            <GrUpdate size={15} />
            <div>Profile Update</div>
          </Link>

          <Link
            to="/help-center"
            className={styles.profileLayer2Link}
            onClick={() => setActiveModal(null)}
          >
            <TfiHelpAlt size={18} />
            <div>Help Center</div>
          </Link>

          <Link
            to="/report-bug"
            className={styles.profileLayer2Link}
            onClick={() => setActiveModal(null)}
          >
            <FiFlag />
            <div>Report Bug</div>
          </Link>

          <Link
            to="/terms-and-policies"
            className={styles.profileLayer2Link}
            onClick={() => setActiveModal(null)}
          >
            <GrDocumentVerified />
            <div>Terms & Policies</div>
          </Link>

          <button
            onClick={() => setDarkMode((prev) => !prev)}
            className={styles.profileLayer2Link2}
          >
            <BsBrightnessHigh size={18} />
            <div>{darkMode ? "Lightmode" : "Darkmode"}</div>
          </button>

          <button
            className={styles.profileLayer2Link}
            onClick={(e) => {
              e.stopPropagation();
              setActiveModal("logout");
            }}
          >
            <FiLogOut />
            <div>Logout</div>
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.getElementById("modal-root"),
  );
}

export default TabletProfileModal;
