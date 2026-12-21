import { useState, useEffect, useRef } from "react";

import {
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
} from "react-router-dom";

import {
  MessageCircle,
  ArrowLeft,
  Send,
  Mail,
  UserRound,
  FileText,
  CheckCircle2,
  AlertCircle,
  Headset,
  Clock,
} from "lucide-react";

import { contactSupport } from "../../api/contactSupport";

import styles from "./ContactSupport.module.css";

// --------------------------------------------------
// Action
// --------------------------------------------------

export const action = async ({ request }) => {
  const apiUrl = import.meta.env.VITE_API_URL;

  const formData = await request.formData();

  const name = formData.get("name")?.trim();
  const email = formData.get("email")?.trim();
  const category = formData.get("category");
  const subject = formData.get("subject")?.trim();
  const message = formData.get("message")?.trim();

  // Client-side form validation

  if (!name || !email || !category || !subject || !message) {
    return {
      error: "Please complete all required fields.",
    };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    return {
      error: "Please enter a valid email address.",
    };
  }

  if (subject.length < 3) {
    return {
      error: "Your subject must contain at least 3 characters.",
    };
  }

  if (message.length < 10) {
    return {
      error: "Please provide a little more detail in your message.",
    };
  }

  try {
    const result = await contactSupport(apiUrl, {
      name,
      email,
      category,
      subject,
      message,
    });

    return {
      success: true,
      message:
        result.message ||
        "Your support request has been submitted successfully.",
    };
  } catch (error) {
    if (error.status === 401) {
      return redirect("/login");
    }

    return {
      error:
        error.message ||
        "Unable to submit your support request. Please try again.",
    };
  }
};

// --------------------------------------------------
// Component
// --------------------------------------------------

const ContactSupport = () => {
  const actionData = useActionData();
  const navigation = useNavigation();
  const [showSuccess, setShowSuccess] = useState(false);
  const successRef = useRef(null);
  const formRef = useRef(null);

  const isSubmitting = navigation.state === "submitting";

  // Reset the form after successful submission.
  useEffect(() => {
    if (actionData?.success) {
      setShowSuccess(true);

      formRef.current?.reset();

      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [actionData]);

  useEffect(() => {
    if (showSuccess) {
      successRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [showSuccess]);

  return (
    <div className={styles.pageWrapper}>
      {/* Page Header */}

      <section className={styles.headerSection}>
        <Link to="/help-center" className={styles.backButton}>
          <ArrowLeft size={18} />
          Back to Help Center
        </Link>

        <div className={styles.headerIcon}>
          <Headset size={27} strokeWidth={1.8} />
        </div>

        <span className={styles.eyebrow}>CUSTOMER SUPPORT</span>

        <h1>How can we assist you?</h1>

        <p>
          Have a question or need assistance with Modern Phonebook? Send us a
          message and our support team will be happy to help.
        </p>
      </section>

      {/* Main Content */}

      <main className={styles.mainContent}>
        <div className={styles.supportLayout}>
          {/* Support Information */}

          <aside className={styles.supportInfo}>
            <div className={styles.infoIcon}>
              <MessageCircle size={23} />
            </div>

            <h2>We're here to help.</h2>

            <p>
              Whether you need assistance with your account, have a question
              about a feature or need general guidance, we're ready to assist.
            </p>

            <div className={styles.infoDivider} />

            <div className={styles.infoItem}>
              <div className={styles.infoItemIcon}>
                <Mail size={19} />
              </div>

              <div>
                <h3>Email Support</h3>

                <p>
                  Submit your enquiry using the form and we'll respond to your
                  provided email address.
                </p>
              </div>
            </div>

            <div className={styles.infoItem}>
              <div className={styles.infoItemIcon}>
                <Clock size={19} />
              </div>

              <div>
                <h3>Response Time</h3>

                <p>
                  Our team will review your request and respond as soon as
                  possible.
                </p>
              </div>
            </div>
          </aside>

          {/* Contact Form */}

          <section className={styles.formSection}>
            <div className={styles.formHeader}>
              <h2>Send us a message</h2>

              <p>Complete the form below and tell us how we can help.</p>
            </div>

            {/* Success Notification */}

            {showSuccess && actionData?.success && (
              <div
                ref={successRef}
                className={styles.successMessage}
                role="status"
                aria-live="polite"
              >
                <CheckCircle2 size={20} />

                <p>{actionData.message}</p>
              </div>
            )}

            <Form method="post" ref={formRef}>
              {/* Name and Email */}

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="name">
                    Your Name <span>*</span>
                  </label>

                  <div className={styles.inputWrapper}>
                    <UserRound size={18} />

                    <input
                      type="text"
                      id="name"
                      name="name"
                      placeholder="Enter your name"
                      maxLength={100}
                      required
                      disabled={isSubmitting}
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="email">
                    Email Address <span>*</span>
                  </label>

                  <div className={styles.inputWrapper}>
                    <Mail size={18} />

                    <input
                      type="email"
                      id="email"
                      name="email"
                      placeholder="Enter your email"
                      maxLength={254}
                      required
                      disabled={isSubmitting}
                      autoComplete="off"
                    />
                  </div>
                </div>
              </div>

              {/* Enquiry Category */}

              <div className={styles.formGroup}>
                <label htmlFor="category">
                  What do you need help with? <span>*</span>
                </label>

                <select
                  id="category"
                  name="category"
                  defaultValue=""
                  required
                  disabled={isSubmitting}
                >
                  <option value="" disabled>
                    Select an enquiry category
                  </option>

                  <option value="Account Assistance">Account Assistance</option>

                  <option value="Using Modern Phonebook">
                    Using Modern Phonebook
                  </option>

                  <option value="General Enquiry">General Enquiry</option>

                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Subject */}

              <div className={styles.formGroup}>
                <label htmlFor="subject">
                  Subject <span>*</span>
                </label>

                <div className={styles.inputWrapper}>
                  <FileText size={18} />

                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    placeholder="Briefly describe your enquiry"
                    maxLength={150}
                    required
                    disabled={isSubmitting}
                    autoComplete="off"
                  />
                </div>
              </div>

              {/* Message */}

              <div className={styles.formGroup}>
                <label htmlFor="message">
                  Your Message <span>*</span>
                </label>

                <textarea
                  id="message"
                  name="message"
                  rows={7}
                  maxLength={5000}
                  placeholder="Please provide details about how we can assist you..."
                  required
                  disabled={isSubmitting}
                />
              </div>

              {actionData?.error && (
                <div className={styles.errorMessage} role="alert">
                  <AlertCircle size={20} />

                  <p>{actionData.error}</p>
                </div>
              )}

              {/* Submit Button */}

              <div className={styles.formFooter}>
                <p>
                  <span>*</span> Required fields
                </p>

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className={styles.spinner} />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      Send Message
                    </>
                  )}
                </button>
              </div>
            </Form>
          </section>
        </div>
      </main>

      {/* Footer */}

      <footer className={styles.pageFooter}>
        <MessageCircle size={17} />

        <p>
          Thank you for choosing Modern Phonebook. We're always happy to hear
          from you.
        </p>
      </footer>
    </div>
  );
};

export default ContactSupport;
