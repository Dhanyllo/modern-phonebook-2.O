import { useState, useEffect, useRef } from "react";
import {
  Form,
  useLocation,
  useNavigate,
  useNavigation,
  useActionData,
  redirect,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { IoIosArrowBack } from "react-icons/io";
import { LockKeyhole, ChevronRight } from "lucide-react";

import { useDarkMode } from "../../hooks/useDarkmode";
import { fetchMyProfile } from "../../api/fetchMyProfile";
import { updateMyProfile } from "../../api/updateMyProfile";
import { queryClient as globalQueryClient } from "../../queryClient";
import styles from "./ProfilePage.module.css";

// --------------------------------------------------
// Loader
// --------------------------------------------------

export async function profileLoader() {
  const apiUrl = import.meta.env.VITE_API_URL;

  try {
    await globalQueryClient.ensureQueryData({
      queryKey: ["myProfile"],
      queryFn: () => fetchMyProfile(apiUrl),
      staleTime: 1000 * 60 * 60,
    });
  } catch (error) {
    if (error.status === 401) {
      return redirect("/login");
    }

    throw error;
  }
}

// --------------------------------------------------
// Action
// --------------------------------------------------

export const profileAction = async ({ request }) => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const formData = await request.formData();

  try {
    const result = await updateMyProfile(apiUrl, formData);

    // Update the cached profile with the returned user object.
    if (result.user) {
      globalQueryClient.setQueryData(["myProfile"], (oldProfile) => ({
        ...oldProfile,
        user: result.user,
      }));
    } else {
      await globalQueryClient.invalidateQueries({
        queryKey: ["myProfile"],
      });
    }

    // Redirect users who need to verify their new email.
    if (result.emailVerificationPending) {
      return {
        emailVerificationPending: true,
      };
    }

    return {
      success: true,
      message: result.message || "Profile updated successfully.",
    };
  } catch (error) {
    if (error.status === 401) {
      return redirect("/login");
    }

    return {
      error: error.message || "Unable to update your profile.",
    };
  }
};

// --------------------------------------------------
// Component
// --------------------------------------------------

const ProfilePage = () => {
  const queryClient = useQueryClient();
  const apiUrl = import.meta.env.VITE_API_URL;

  const { darkMode } = useDarkMode();

  const location = useLocation();
  const [returnTo] = useState(() => location.state?.from || "/");
  const [showSuccess, setShowSuccess] = useState(false);
  const navigate = useNavigate();

  const navigation = useNavigation();
  const actionData = useActionData();

  const isSubmitting = navigation.state === "submitting";

  const {
    data: profile,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["myProfile"],
    queryFn: () => fetchMyProfile(apiUrl),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: 1000 * 60 * 60,
  });

  const user = profile?.user;

  const hasPendingEmail = Boolean(user?.pending_email);

  const defaultPicture = "/images/profile.jpg";

  const [preview, setPreview] = useState(defaultPicture);
  const [file, setFile] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);

  const pictureInputRef = useRef(null);

  // Update the preview when the selected file changes.
  useEffect(() => {
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);

    setPreview(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  useEffect(() => {
    if (actionData?.emailVerificationPending) {
      navigate("/verify-email", {
        state: {
          from: returnTo,
        },
      });
    }
  }, [actionData, navigate, returnTo]);

  useEffect(() => {
    if (actionData?.success) {
      setShowSuccess(true);

      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [actionData]);

  // Display the user's existing profile picture.
  useEffect(() => {
    if (user?.image_url && !file && !removePicture) {
      setPreview(`${apiUrl}${user.image_url}`);
    } else if (!user?.image_url && !file && !removePicture) {
      setPreview(defaultPicture);
    }
  }, [user, file, removePicture, apiUrl]);

  const handleBack = () => {
    navigate(returnTo, {
      replace: true,
    });
  };

  const handlePictureChange = (e) => {
    const selectedFile = e.target.files?.[0];

    if (selectedFile) {
      setFile(selectedFile);
      setRemovePicture(false);
    }
  };

  const handleRemovePicture = () => {
    setFile(null);
    setPreview(defaultPicture);
    setRemovePicture(true);

    if (pictureInputRef.current) {
      pictureInputRef.current.value = "";
    }
  };

  if (isLoading) {
    return (
      <div data-darkmode={darkMode} className={styles.loadingPage}>
        <div className={styles.loaderContainer}>
          <div className={styles.spinner}></div>
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div data-darkmode={darkMode} className={styles.errorPage}>
        <div className={styles.errorContainer}>
          <div className={styles.errorIcon}>!</div>

          <h3>Unable to Load Profile</h3>

          <p>
            We couldn't retrieve your profile information. Please check your
            connection and try again.
          </p>

          <button
            type="button"
            className={styles.retryButton}
            onClick={() =>
              queryClient.refetchQueries({
                queryKey: ["myProfile"],
                exact: true,
              })
            }
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-darkmode={darkMode} className={styles.page}>
      <div className={styles.card}>
        <button
          type="button"
          onClick={handleBack}
          className={styles.backButton}
        >
          <IoIosArrowBack />
          <div>Back</div>
        </button>

        <div className={styles.title}>Profile</div>

        <Form
          method="post"
          encType="multipart/form-data"
          className={styles.form}
        >
          <div className={styles.pictureWrapper}>
            <div className={styles.pictureContainer}>
              <img src={preview} alt="Profile-img" className={styles.picture} />
            </div>

            <div className={styles.pictureActions}>
              <label className={styles.pictureLabel}>
                Change Picture
                <input
                  ref={pictureInputRef}
                  type="file"
                  name="picture"
                  accept="image/*"
                  onChange={handlePictureChange}
                  className={styles.fileInput}
                />
              </label>

              <button
                type="button"
                onClick={handleRemovePicture}
                className={styles.removeButton}
              >
                Remove
              </button>

              <input
                type="hidden"
                name="removePicture"
                value={String(removePicture)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="firstName" className={styles.label}>
              First Name
            </label>

            <input
              type="text"
              id="firstName"
              name="firstName"
              defaultValue={user.first_name || ""}
              required
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="otherNames" className={styles.label}>
              Other Names
            </label>

            <input
              type="text"
              id="otherNames"
              name="otherNames"
              defaultValue={user.other_names || ""}
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email
            </label>

            <input
              type="email"
              id="email"
              name="email"
              defaultValue={user.email || ""}
              required
              disabled={user.provider !== "local"}
              className={styles.input}
            />

            {hasPendingEmail && (
              <div className={styles.verificationNotice}>
                <p>
                  <strong>Email verification required!</strong>
                </p>

                <p>
                  Your new email address ({user.pending_email}) hasn't been
                  verified yet. Your current email address remains active until
                  verification is completed.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    navigate("/verify-email", {
                      state: {
                        from: returnTo,
                      },
                    })
                  }
                >
                  Continue Verification
                </button>
              </div>
            )}

            {!hasPendingEmail && user.provider === "local" && (
              <span className={styles.pendingNote}>
                Changing your email address will require verification.
              </span>
            )}
          </div>

          <div className={styles.securitySection}>
            <div className={styles.securityHeader}>
              <div className={styles.securityIcon}>
                <LockKeyhole size={19} />
              </div>

              <div className={styles.securityHeading}>
                <h3>Account Security</h3>
                <p>Manage your password and account security.</p>
              </div>
            </div>

            <button
              type="button"
              className={styles.changePasswordButton}
              onClick={() => navigate("/changePassword")}
            >
              <span>Change Password</span>
              <ChevronRight size={18} />
            </button>
          </div>

          {actionData?.error && (
            <div className={styles.errorMessage}>{actionData.error}</div>
          )}

          {showSuccess && actionData?.success && (
            <div className={styles.successMessage}>{actionData.message}</div>
          )}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving Changes..." : "Save Changes"}
          </button>
        </Form>
      </div>
    </div>
  );
};

export default ProfilePage;
