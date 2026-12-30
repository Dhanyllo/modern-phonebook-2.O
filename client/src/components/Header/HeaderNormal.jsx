import { useRef, useEffect, useState } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { MdLightMode, MdNotificationsNone, MdAddCircle } from "react-icons/md";
import { BsBrightnessHigh } from "react-icons/bs";
import NotificationContentContainer from "../NotificationContentContainer/NotificationContentContainer";
import { useUnreadNotificationCount } from "../../hooks/notifications/useUnreadNotificationCount";
import { IoIosSearch } from "react-icons/io";
import { IoSearch } from "react-icons/io5";
import { FaRegUserCircle } from "react-icons/fa";
import { TfiHelpAlt } from "react-icons/tfi";
import { RxHamburgerMenu } from "react-icons/rx";
import { FiFlag, FiLogOut } from "react-icons/fi";
import { GrUpdate, GrDocumentVerified } from "react-icons/gr";
import { useDarkMode } from "../../hooks/useDarkmode.js";
import { useBreakpoint } from "../../hooks/useBreakpoint.js";
import { useUI } from "../../context/UIContext";
import { fetchMyProfile } from "../../api/fetchMyProfile";
import { useQuery } from "@tanstack/react-query";
import styles from "./HeaderNormal.module.css";

function HeaderNormal({
  onNotificationPositionChange,
  onProfilePositionChange,
}) {
  const apiUrl = import.meta.env.VITE_API_URL;
  const { darkMode, setDarkMode } = useDarkMode();
  const location = useLocation();
  const { setActiveModal, activeModal, setIsSearchMode } = useUI();
  const { isMobile, isTablet } = useBreakpoint();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const inputRef = useRef(null);
  const notificationButtonRef = useRef(null);
  const notificationPanelRef = useRef(null);
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const [triangleLeft, setTriangleLeft] = useState(164);
  const profileButtonRef = useRef(null);
  const profilePanelRef = useRef(null);
  const [profileTriangleLeft, setProfileTriangleLeft] = useState(31);
  const [profileToggle, setProfileToggle] = useState(false);
  const [notificationToggle, setNotificationToggle] = useState(false);
  const profileTimer = useRef();
  const notificationTimer = useRef();

  const handleChange = (event) => {
    const value = event.target.value;

    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);

        if (value.trim()) {
          params.set("search", value);
          params.set("searchPage", "1");
        } else {
          params.delete("search");
          params.delete("searchPage");
        }

        return params;
      },
      {
        replace: true,
        preventScrollReset: true,
      },
    );
  };

  const handleProfileMouseEnter = () => {
    clearTimeout(profileTimer.current);
    updateProfilePosition();
    setProfileToggle(true);
  };

  const handleProfileMouseLeave = () => {
    profileTimer.current = setTimeout(() => setProfileToggle(false), 100);
  };

  const updateNotificationPosition = () => {
    const button = notificationButtonRef.current;

    if (!button) return;

    const rect = button.getBoundingClientRect();

    onNotificationPositionChange({
      left: rect.left,
      width: rect.width,
      center: rect.left + rect.width / 2,
    });
  };

  const updateProfilePosition = () => {
    const button = profileButtonRef.current;

    if (!button) return;

    const rect = button.getBoundingClientRect();

    onProfilePositionChange({
      left: rect.left,
      width: rect.width,
      center: rect.left + rect.width / 2,
    });
  };

  useEffect(() => {
    if (!isTablet || activeModal !== "tabletNotification") return;

    updateNotificationPosition();

    window.addEventListener("resize", updateNotificationPosition);

    return () => {
      window.removeEventListener("resize", updateNotificationPosition);
    };
  }, [isTablet, activeModal, onNotificationPositionChange]);

  useEffect(() => {
    if (!isTablet || activeModal !== "tabletProfile") return;

    updateProfilePosition();

    window.addEventListener("resize", updateProfilePosition);

    return () => {
      window.removeEventListener("resize", updateProfilePosition);
    };
  }, [isTablet, activeModal, onProfilePositionChange]);

  const handleNotificationMouseEnter = () => {
    clearTimeout(notificationTimer.current);
    updateNotificationPosition();
    setNotificationToggle(true);
  };

  const handleNotificationMouseLeave = () => {
    notificationTimer.current = setTimeout(
      () => setNotificationToggle(false),
      100,
    );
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

  useEffect(() => {
    const invalidMobileModals = ["mobileprofile", "mobileNotification"];

    const invalidTabletModals = ["tabletprofile", "tabletNotification"];

    if (invalidMobileModals.includes(activeModal) && !isMobile) {
      setActiveModal(null);
    }

    if (invalidTabletModals.includes(activeModal) && !isTablet) {
      setActiveModal(null);
    }
  }, [isMobile, isTablet, activeModal, setActiveModal]);

  useEffect(() => {
    if (!notificationToggle) return;

    const updateTrianglePosition = () => {
      const button = notificationButtonRef.current;
      const panel = notificationPanelRef.current;

      if (!button || !panel) return;

      const buttonRect = button.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();

      const buttonCenter = buttonRect.left + buttonRect.width / 2;

      // Position the triangle's center on the button's center.
      const nextLeft = buttonCenter - panelRect.left - 10;

      setTriangleLeft(nextLeft);
    };

    updateTrianglePosition();

    window.addEventListener("resize", updateTrianglePosition);

    return () => {
      window.removeEventListener("resize", updateTrianglePosition);
    };
  }, [notificationToggle]);

  useEffect(() => {
    if (!profileToggle) return;

    const updateProfileTrianglePosition = () => {
      const button = profileButtonRef.current;
      const panel = profilePanelRef.current;

      if (!button || !panel) return;

      const buttonRect = button.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();

      const buttonCenter = buttonRect.left + buttonRect.width / 2;
      const nextLeft = buttonCenter - panelRect.left - 10;

      setProfileTriangleLeft(nextLeft);
    };

    updateProfileTrianglePosition();

    window.addEventListener("resize", updateProfileTrianglePosition);

    return () => {
      window.removeEventListener("resize", updateProfileTrianglePosition);
    };
  }, [profileToggle]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const activeElement = document.activeElement;
      const isTypingInInput =
        activeElement &&
        (activeElement.tagName === "INPUT" ||
          activeElement.tagName === "TEXTAREA" ||
          activeElement.isContentEditable);

      if (event.key === "/" && !isTypingInInput) {
        event.preventDefault();
        inputRef.current?.focus();
      } else if (
        event.key === "Escape" &&
        document.activeElement === inputRef.current
      ) {
        inputRef.current.blur();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <header
        className={
          darkMode ? styles.headerNormalDarkmode : styles.headerNormalLightmode
        }
      >
        <div
          className={
            darkMode
              ? styles.leftSideHeaderDarkmode
              : styles.leftSideHeaderLightmode
          }
        >
          <div className={styles.hamburgerButtonWrap}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveModal("mobilesidebar");
              }}
              className={
                darkMode
                  ? styles.hamburgerMenuDarkmode
                  : styles.hamburgerMenuLightmode
              }
            >
              <RxHamburgerMenu className={styles.hamburgerMenuButton} />
            </button>
          </div>
          <div className={styles.icons}>
            <img
              className={styles.headerLogo}
              src="/images/logo.png"
              alt="Logo"
            />
            <div className={styles.logoTitle}>MPhone 2.O</div>
          </div>
        </div>

        <div className={styles.searchBar}>
          <div className={styles.searchInputContainer}>
            <IoIosSearch
              className={
                darkMode
                  ? styles.searchIconDarkmode
                  : styles.searchIconLightmode
              }
            />
            <input
              ref={inputRef}
              autoComplete="off"
              onChange={handleChange}
              type="text"
              value={searchQuery}
              name="search"
              className={
                darkMode
                  ? styles.searchBarInputDarkmode
                  : styles.searchBarInputLightmode
              }
              placeholder="Type ' / ' to search..."
            />
          </div>
        </div>

        <div
          className={
            darkMode ? styles.toolsWrapDarkmode : styles.toolsWrapLightmode
          }
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsSearchMode(true);
            }}
            className={
              darkMode
                ? styles.searchButtonDarkmode
                : styles.searchButtonLightmode
            }
          >
            <IoSearch className={styles.searchButtonIcon} />
          </button>

          <div ref={profileButtonRef} className={styles.profile}>
            <FaRegUserCircle
              onMouseEnter={handleProfileMouseEnter}
              onMouseLeave={handleProfileMouseLeave}
              className={
                darkMode
                  ? styles.profileIconDarkmode
                  : styles.profileIconLightmode
              }
              onClick={(e) => {
                e.stopPropagation();

                if (isTablet) {
                  updateProfilePosition();
                  setActiveModal("tabletProfile");
                }
              }}
            />
          </div>

          <div className={styles.wrap}>
            {isMobile ? (
              <FaRegUserCircle
                onMouseEnter={!isMobile ? handleProfileMouseEnter : undefined}
                onMouseLeave={!isMobile ? handleProfileMouseLeave : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveModal("mobileprofile");
                }}
                className={
                  darkMode
                    ? styles.profileIconDarkmode
                    : styles.profileIconLightmode
                }
              />
            ) : (
              <MdLightMode
                onClick={() => setDarkMode((prev) => !prev)}
                className={darkMode ? styles.darkmode : styles.lightmode}
              />
            )}
          </div>

          <button
            type="button"
            ref={notificationButtonRef}
            className={styles.notificationsIconContainer}
            aria-label={
              unreadCount > 0
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
            aria-expanded={
              isMobile
                ? activeModal === "mobileNotification"
                : isTablet
                  ? activeModal === "tabletNotification"
                  : notificationToggle
            }
            aria-controls={
              isMobile
                ? "mobile-notification-panel"
                : isTablet
                  ? "tablet-notification-panel"
                  : "notification-panel"
            }
            onMouseEnter={!isMobile ? handleNotificationMouseEnter : undefined}
            onMouseLeave={!isMobile ? handleNotificationMouseLeave : undefined}
            onClick={(e) => {
              e.stopPropagation();

              if (isMobile) {
                setActiveModal("mobileNotification");
              } else if (isTablet) {
                updateNotificationPosition();
                setActiveModal("tabletNotification");
              } else {
                setNotificationToggle((prev) => !prev);
              }
            }}
          >
            <MdNotificationsNone
              className={
                darkMode
                  ? styles.notificationsIconDarkmode
                  : styles.notificationsIconLightmode
              }
            />

            {unreadCount > 0 && (
              <span className={styles.notificationsCount}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveModal("create");
            }}
            className={styles.addContactBtn}
          >
            <MdAddCircle
              className={
                darkMode
                  ? styles.addBtnIconDarkmode
                  : styles.addBtnIconLightmode
              }
            />
          </button>
        </div>

        <div
          id="notification-panel"
          ref={notificationPanelRef}
          style={{ "--triangle-left": `${triangleLeft}px` }}
          className={
            notificationToggle
              ? styles.notificationContainer
              : styles.notificationContainerDisabled
          }
          onMouseEnter={handleNotificationMouseEnter}
          onMouseLeave={handleNotificationMouseLeave}
        >
          <NotificationContentContainer isOpen={notificationToggle} />
        </div>
        <div
          ref={profilePanelRef}
          style={{
            "--triangle-left": `${profileTriangleLeft}px`,
          }}
          className={
            profileToggle
              ? styles.profileContainer
              : styles.profileContainerDisabled
          }
          onMouseEnter={handleProfileMouseEnter}
          onMouseLeave={handleProfileMouseLeave}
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
              className={styles.profileLayer2Link}
            >
              <GrUpdate size={15} />
              <div>Profile Update</div>
            </Link>

            <Link to="/help-center" className={styles.profileLayer2Link}>
              <TfiHelpAlt size={18} />
              <div>Help Center</div>
            </Link>

            <Link to="/report-bug" className={styles.profileLayer2Link}>
              <FiFlag />
              <div>Report Bug</div>
            </Link>

            <Link to="/terms-and-policies" className={styles.profileLayer2Link}>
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
        </div>
      </header>
    </>
  );
}

export default HeaderNormal;
