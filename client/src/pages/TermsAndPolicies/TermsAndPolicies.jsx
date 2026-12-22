import { Link } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  UserRound,
  LockKeyhole,
  Database,
  AlertCircle,
  RefreshCw,
  Mail,
  Scale,
  ChevronRight,
} from "lucide-react";

import styles from "./TermsAndPolicies.module.css";

const sections = [
  {
    id: "introduction",
    title: "1. Introduction",
    icon: FileText,
    content: [
      {
        heading: null,
        text: "Welcome to Modern Phonebook. These Terms and Policies govern your access to and use of the Modern Phonebook application and its related services.",
      },
      {
        heading: null,
        text: "By creating an account or using our application, you acknowledge that you have read and understood these terms. If you do not agree with them, you should discontinue using the application.",
      },
    ],
  },
  {
    id: "account",
    title: "2. Account Responsibilities",
    icon: UserRound,
    content: [
      {
        heading: null,
        text: "To access certain features, you may need to create an account and provide accurate information during registration.",
      },
      {
        heading: "Your responsibilities",
        list: [
          "Provide accurate and up-to-date account information.",
          "Keep your login credentials confidential.",
          "Notify us if you become aware of unauthorized access to your account.",
          "Ensure that your use of the application complies with applicable laws.",
        ],
      },
      {
        heading: null,
        text: "You are responsible for activities carried out through your account, subject to applicable law and any responsibilities we may have for maintaining account security.",
      },
    ],
  },
  {
    id: "acceptable-use",
    title: "3. Acceptable Use",
    icon: ShieldCheck,
    content: [
      {
        heading: null,
        text: "Modern Phonebook is designed to help users organize and manage contact information. You agree to use the application responsibly and for its intended purposes.",
      },
      {
        heading: "You must not:",
        list: [
          "Use the application for unlawful, fraudulent, or harmful activities.",
          "Attempt to gain unauthorized access to another user's account or information.",
          "Interfere with the normal operation or security of the application.",
          "Upload or store information that you do not have permission to use.",
          "Abuse, exploit, or attempt to disrupt the application's services.",
        ],
      },
    ],
  },
  {
    id: "contact-information",
    title: "4. Contact Information and User Data",
    icon: Database,
    content: [
      {
        heading: null,
        text: "Modern Phonebook allows users to manage contact information through the application. You are responsible for ensuring that the information you add or manage is accurate and that you have an appropriate basis or permission to use it.",
      },
      {
        heading: "Your information",
        list: [
          "You should only add contact information that you are authorized to store and manage.",
          "You should keep your information accurate and updated.",
          "You should avoid storing unnecessary or sensitive information.",
          "You should review information before sharing or otherwise using it.",
        ],
      },
      {
        heading: null,
        text: "The handling, storage, retention, and processing of personal information must be explained in our Privacy Policy. Please review that policy for details about how your information is handled.",
      },
    ],
  },
  {
    id: "privacy",
    title: "5. Privacy and Security",
    icon: LockKeyhole,
    content: [
      {
        heading: null,
        text: "We recognize the importance of protecting personal information and maintaining the security of user accounts.",
      },
      {
        heading: null,
        text: "We aim to use appropriate measures to protect information handled through Modern Phonebook. However, no online service can guarantee absolute security.",
      },
      {
        heading: null,
        text: "You are encouraged to use a strong password, keep your account credentials private, and contact us if you suspect that your account has been compromised.",
      },
      {
        heading: null,
        text: "For further information about information collection, usage, retention, and user privacy rights, please refer to our Privacy Policy.",
      },
    ],
  },
  {
    id: "service-availability",
    title: "6. Service Availability",
    icon: RefreshCw,
    content: [
      {
        heading: null,
        text: "We aim to keep Modern Phonebook accessible and functioning reliably. However, we cannot guarantee uninterrupted availability at all times.",
      },
      {
        heading: null,
        text: "The application may occasionally be unavailable due to maintenance, technical difficulties, updates, or circumstances beyond our control.",
      },
      {
        heading: null,
        text: "We reserve the right to modify, suspend, or discontinue features or parts of the application where reasonably necessary, subject to applicable law.",
      },
    ],
  },
  {
    id: "responsibility",
    title: "7. User Responsibility",
    icon: AlertCircle,
    content: [
      {
        heading: null,
        text: "You are responsible for the information you enter, update, or manage through Modern Phonebook.",
      },
      {
        heading: null,
        text: "You should maintain appropriate backups of important information where necessary. Do not rely on the application as your only copy of information that you cannot afford to lose.",
      },
      {
        heading: null,
        text: "Nothing in these terms excludes or limits responsibilities that cannot legally be excluded or limited under applicable law.",
      },
    ],
  },
  {
    id: "changes",
    title: "8. Changes to These Terms",
    icon: FileText,
    content: [
      {
        heading: null,
        text: "We may update these Terms and Policies from time to time to reflect changes to our application, services, legal requirements, or operational practices.",
      },
      {
        heading: null,
        text: "When changes are made, we will update the date displayed at the top of this page. Where required, we will provide additional notice or obtain consent before the changes take effect.",
      },
      {
        heading: null,
        text: "We encourage you to review this page periodically so that you remain informed about the terms governing your use of Modern Phonebook.",
      },
    ],
  },
  {
    id: "termination",
    title: "9. Account Suspension and Termination",
    icon: AlertCircle,
    content: [
      {
        heading: null,
        text: "We may restrict, suspend, or terminate access to an account where necessary to protect the application, its users, or comply with applicable legal obligations.",
      },
      {
        heading: null,
        text: "You may also discontinue using Modern Phonebook and request account deletion through the available account support channels, subject to applicable retention requirements.",
      },
    ],
  },
  {
    id: "contact",
    title: "10. Contact Us",
    icon: Mail,
    content: [
      {
        heading: null,
        text: "If you have questions, concerns, or need clarification about these Terms and Policies, you can contact our support team.",
      },
    ],
  },
];

const TermsAndPolicies = () => {
  return (
    <div className={styles.pageWrapper}>
      {/* Back Navigation */}

      <div className={styles.backNavigation}>
        <Link to="/" className={styles.backButton}>
          <ArrowLeft size={17} />
          Back to Home
        </Link>
      </div>

      {/* Page Header */}

      <header className={styles.pageHeader}>
        <div className={styles.headerIcon}>
          <Scale size={28} strokeWidth={1.8} />
        </div>

        <span className={styles.eyebrow}>LEGAL INFORMATION</span>

        <h1>Terms & Policies</h1>

        <p>
          Learn about the terms, responsibilities, and policies that guide your
          use of Modern Phonebook.
        </p>

        <div className={styles.lastUpdated}>
          <FileText size={15} />
          <span>Last updated: December 21, 2026</span>
        </div>
      </header>

      {/* Main Content */}

      <main className={styles.mainContent}>
        {/* Introduction Notice */}

        <div className={styles.introNotice}>
          <ShieldCheck size={21} />

          <p>
            We believe in providing a reliable and transparent experience.
            Please take a moment to review the information below.
          </p>
        </div>

        {/* Table of Contents */}

        <section className={styles.contentsSection}>
          <div className={styles.sectionHeading}>
            <h2>On This Page</h2>
            <p>Quickly navigate to a section.</p>
          </div>

          <div className={styles.contentsGrid}>
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <a
                  href={`#${section.id}`}
                  key={section.id}
                  className={styles.contentsLink}
                >
                  <Icon size={17} />

                  <span>{section.title}</span>

                  <ChevronRight size={16} />
                </a>
              );
            })}
          </div>
        </section>

        {/* Terms Sections */}

        <div className={styles.termsContainer}>
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <section
                key={section.id}
                id={section.id}
                className={styles.termsSection}
              >
                <div className={styles.termsSectionHeader}>
                  <div className={styles.sectionIcon}>
                    <Icon size={21} strokeWidth={1.8} />
                  </div>

                  <h2>{section.title}</h2>
                </div>

                <div className={styles.sectionBody}>
                  {section.content.map((item, index) => (
                    <div key={index}>
                      {item.heading && <h3>{item.heading}</h3>}

                      {item.text && <p>{item.text}</p>}

                      {item.list && (
                        <ul>
                          {item.list.map((listItem, listIndex) => (
                            <li key={listIndex}>{listItem}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}

                  {section.id === "contact" && (
                    <Link
                      to="/contact-support"
                      className={styles.contactButton}
                    >
                      <Mail size={17} />
                      Contact Support
                      <ChevronRight size={17} />
                    </Link>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        {/* Closing Notice */}

        <div className={styles.closingNotice}>
          <div className={styles.closingIcon}>
            <ShieldCheck size={22} />
          </div>

          <div>
            <h3>Thank you for using Modern Phonebook.</h3>

            <p>
              We appreciate your trust and are committed to providing a useful
              and dependable contact management experience.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}

      <footer className={styles.pageFooter}>
        <p>
          Have questions about these terms?{" "}
          <Link to="/contact-support">Get in touch with our support team.</Link>
        </p>
      </footer>
    </div>
  );
};

export default TermsAndPolicies;
