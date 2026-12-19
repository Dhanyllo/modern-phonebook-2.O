import { useState } from "react";
import {
  Form,
  useNavigation,
  useActionData,
  useNavigate,
  redirect,
} from "react-router-dom";

import {
  Bug,
  ChevronLeft,
  Paperclip,
  Send,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

import { reportBug } from "../../api/reportBug";
import styles from "./ReportBug.module.css";

const apiUrl = import.meta.env.VITE_API_URL;

// React Router Action
export const reportBugAction = async ({ request }) => {
  const formData = await request.formData();

  try {
    const response = await reportBug(apiUrl, formData);

    return {
      success: true,
      message:
        response?.message || "Your bug report has been submitted successfully.",
    };
  } catch (error) {
    if (error.response?.status === 401) {
      return redirect("/login");
    }

    return {
      error:
        error.response?.data?.message ||
        error.message ||
        "Unable to submit your bug report. Please try again.",
    };
  }
};

const ReportBug = () => {
  const navigation = useNavigation();
  const actionData = useActionData();
  const navigate = useNavigate();

  const isSubmitting = navigation.state === "submitting";

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const maxSize = 5 * 1024 * 1024; // 5 MB

    if (file.size > maxSize) {
      setFileError("Image size must not exceed 5 MB.");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    setFileError("");
    setSelectedFile(file);
  };

  // Successful submission screen
  if (actionData?.success) {
    return (
      <div className={styles.pageWrapper}>
        <div className={styles.successContainer}>
          <div className={styles.successIconWrapper}>
            <CheckCircle2 size={38} strokeWidth={1.7} />
          </div>

          <h1>Bug Report Submitted!</h1>

          <p>
            Thank you for helping us improve Modern Phonebook. Your report has
            been received and will be reviewed by our team.
          </p>

          <button
            type="button"
            className={styles.backHomeButton}
            onClick={() => navigate("/", { replace: true })}
          >
            Return to Home
          </button>

          <button
            type="button"
            className={styles.secondaryBackButton}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={16} />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.reportContainer}>
        {/* Back Navigation */}

        <button
          type="button"
          className={styles.backButton}
          onClick={() => navigate(-1)}
        >
          <ChevronLeft size={19} />
          Back
        </button>

        {/* Page Header */}

        <div className={styles.pageHeader}>
          <div className={styles.iconWrapper}>
            <Bug size={25} strokeWidth={1.8} />
          </div>

          <h1>Report a Bug</h1>

          <p>
            Something not working as expected? Let us know so we can investigate
            and improve your experience.
          </p>
        </div>

        {/* Report Form */}

        <Form
          method="post"
          encType="multipart/form-data"
          className={styles.reportForm}
        >
          <div className={styles.formGroup}>
            <label htmlFor="category">
              Bug Category <span>*</span>
            </label>

            <select
              id="category"
              name="category"
              defaultValue=""
              required
              disabled={isSubmitting}
            >
              <option value="" disabled>
                Select a category
              </option>

              <option value="account">Account & Authentication</option>

              <option value="contacts">Contact Management</option>

              <option value="interface">User Interface & Display</option>

              <option value="performance">Performance & Loading</option>

              <option value="navigation">Navigation & Routing</option>

              <option value="other">Other</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="subject">
              Subject <span>*</span>
            </label>

            <input
              type="text"
              id="subject"
              name="subject"
              placeholder="Briefly describe the problem"
              maxLength={120}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="description">
              Description <span>*</span>
            </label>

            <textarea
              id="description"
              name="description"
              placeholder="Tell us what happened and what you expected to happen..."
              rows={5}
              maxLength={3000}
              required
              disabled={isSubmitting}
            />

            <small>
              Include as much detail as possible to help us understand the
              issue.
            </small>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="steps">Steps to Reproduce</label>

            <textarea
              id="steps"
              name="steps"
              placeholder={
                "1. Navigate to...\n2. Click on...\n3. Observe the issue..."
              }
              rows={4}
              maxLength={2000}
              disabled={isSubmitting}
            />

            <small>
              If possible, explain how we can reproduce the problem.
            </small>
          </div>

          {/* Screenshot Attachment */}

          <div className={styles.formGroup}>
            <label htmlFor="attachment">
              Attach Screenshot{" "}
              <span className={styles.optional}>(Optional)</span>
            </label>

            <label htmlFor="attachment" className={styles.uploadArea}>
              <Paperclip size={20} />

              <span>
                {selectedFile ? selectedFile.name : "Choose a screenshot"}
              </span>

              <small>PNG, JPG or WEBP · Max 5 MB · 1 image</small>
            </label>

            {fileError && (
              <p className={styles.errorText} role="alert">
                {fileError}
              </p>
            )}

            <input
              type="file"
              id="attachment"
              name="attachment"
              accept="image/png,image/jpeg,image/webp"
              className={styles.fileInput}
              onChange={handleFileChange}
              disabled={isSubmitting}
            />
          </div>

          {/* Form Footer */}

          <div className={styles.formFooter}>
            <p>
              <AlertCircle size={15} />
              Please avoid including passwords or sensitive information.
            </p>

            {actionData?.error && (
              <div className={styles.errorNotice} role="alert">
                <AlertCircle size={18} />
                <p>{actionData.error}</p>
              </div>
            )}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <Send size={17} />
                  Submit Report
                </>
              )}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default ReportBug;
