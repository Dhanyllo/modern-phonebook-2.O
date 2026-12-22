import { useMemo, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  BookOpen,
  Users,
  ShieldCheck,
  Settings,
  ChevronDown,
  ChevronRight,
  MessageCircle,
  Bug,
  ArrowLeft,
  LockKeyhole,
  UserRound,
  CircleHelp,
  ArrowRight,
  X,
  LifeBuoy,
} from "lucide-react";

import styles from "./HelpCenter.module.css";

const categories = [
  {
    id: "getting-started",
    title: "Getting Started",
    description: "Learn the basics of using Modern Phonebook.",
    icon: BookOpen,
  },
  {
    id: "contacts",
    title: "Managing Contacts",
    description: "Find answers about organizing your contacts.",
    icon: Users,
  },
  {
    id: "account",
    title: "Account & Security",
    description: "Manage your account and keep it secure.",
    icon: ShieldCheck,
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    description: "Solutions to common problems.",
    icon: Settings,
  },
];

const faqs = [
  {
    id: 1,
    category: "getting-started",
    question: "What is Modern Phonebook?",
    answer:
      "Modern Phonebook is a contact management application designed to help you organize, manage and access your contacts conveniently. It provides an easy-to-use interface for keeping your contact information organized.",
  },
  {
    id: 2,
    category: "getting-started",
    question: "How do I create an account?",
    answer:
      "Visit the registration page and provide the required information to create your account. Follow the verification instructions if email verification is required before accessing your account.",
  },
  {
    id: 3,
    category: "getting-started",
    question: "I forgot my password. How can I recover my account?",
    answer:
      "Navigate to the login page and select the Forgot Password option. Follow the instructions provided to verify your identity and create a new password.",
  },
  {
    id: 4,
    category: "contacts",
    question: "How do I add a new contact?",
    answer:
      "Navigate to your contacts section and select the option to add a new contact. Enter the contact's details and save your changes.",
  },
  {
    id: 5,
    category: "contacts",
    question: "Can I update an existing contact?",
    answer:
      "Yes. Open the contact you want to update, select the edit option, make the necessary changes and save your updated information.",
  },
  {
    id: 6,
    category: "contacts",
    question: "How do I remove a contact?",
    answer:
      "Locate the contact you wish to remove and use the available delete option. Review the confirmation prompt before proceeding, if one is displayed.",
  },
  {
    id: 7,
    category: "account",
    question: "How do I change my password?",
    answer:
      "Navigate to your Profile page and locate the account security section. Select Change Password, enter your current password and provide your new password. Confirm your new password before submitting.",
  },
  {
    id: 8,
    category: "account",
    question: "How do I change my email address?",
    answer:
      "Visit your Profile page and use the email update option. Depending on the verification process, you may need to verify your new email address before it becomes your active email address.",
  },
  {
    id: 9,
    category: "account",
    question: "Why am I being asked to verify my email address?",
    answer:
      "Email verification helps confirm ownership of your email address and protects your account. If you recently requested an email change, your new email address may remain pending until verification is completed.",
  },
  {
    id: 10,
    category: "account",
    question: "Can I change the appearance of Modern Phonebook?",
    answer:
      "Modern Phonebook supports light and dark appearance modes. You can switch between the available themes using the appearance control in the application.",
  },
  {
    id: 11,
    category: "troubleshooting",
    question: "Why was I redirected to the login page?",
    answer:
      "Your login session may have expired or become invalid. For security reasons, you may need to sign in again before accessing protected areas of the application.",
  },
  {
    id: 12,
    category: "troubleshooting",
    question: "What should I do if something isn't working?",
    answer:
      "First, check your internet connection and try refreshing the page. If the problem continues, use the Report a Bug option to send us a description of the issue. You can also attach a screenshot to help us investigate.",
  },
];

const HelpCenter = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const faqSectionRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [expandedFaq, setExpandedFaq] = useState(null);

  const filteredFaqs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return faqs.filter((faq) => {
      const matchesCategory =
        activeCategory === "all" || faq.category === activeCategory;

      const matchesSearch =
        !query ||
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, activeCategory]);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setExpandedFaq(null);
  };

  const handleSearch = (value) => {
    setSearchQuery(value);
    setExpandedFaq(null);
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.backNavigation}>
        <Link to="/" className={styles.backButton}>
          <ArrowLeft size={17} />
          Back to Home
        </Link>
      </div>

      {/* Hero Section */}

      <section className={styles.heroSection}>
        <div className={styles.heroIcon}>
          <LifeBuoy size={27} strokeWidth={1.8} />
        </div>

        <span className={styles.eyebrow}>SUPPORT CENTER</span>

        <h1>How can we help you?</h1>

        <p>
          Find answers, explore helpful guides and get the support you need to
          make the most of Modern Phonebook.
        </p>

        <div className={styles.searchWrapper}>
          <Search size={20} />

          <input
            type="text"
            placeholder="Search for help, questions or topics..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            aria-label="Search help articles"
          />

          {searchQuery && (
            <button
              type="button"
              className={styles.clearSearch}
              onClick={() => handleSearch("")}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}

          {/* <kbd>Search</kbd> */}
        </div>
      </section>

      {/* Main Content */}

      <main className={styles.mainContent}>
        {/* Categories */}

        <section className={styles.categorySection}>
          <div className={styles.sectionHeading}>
            <div>
              <h2>Explore Help Topics</h2>
              <p>Browse support topics to find what you're looking for.</p>
            </div>
          </div>

          <div className={styles.categoryGrid}>
            {categories.map((category) => {
              const Icon = category.icon;

              return (
                <button
                  type="button"
                  key={category.id}
                  className={`${styles.categoryCard} ${
                    activeCategory === category.id ? styles.activeCategory : ""
                  }`}
                  onClick={() => {
                    const nextCategory =
                      activeCategory === category.id ? "all" : category.id;

                    handleCategoryChange(nextCategory);

                    faqSectionRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  aria-pressed={activeCategory === category.id}
                >
                  <div className={styles.categoryIcon}>
                    <Icon size={22} strokeWidth={1.8} />
                  </div>

                  <div className={styles.categoryInfo}>
                    <h3>{category.title}</h3>
                    <p>{category.description}</p>
                  </div>

                  <ChevronRight size={18} className={styles.categoryArrow} />
                </button>
              );
            })}
          </div>
        </section>

        {/* FAQ Section */}

        <section ref={faqSectionRef} className={styles.faqSection}>
          <div className={styles.faqHeader}>
            <div>
              <h2>Frequently Asked Questions</h2>
              <p>Quick answers to common questions.</p>
            </div>

            <span className={styles.faqCount}>
              {filteredFaqs.length}{" "}
              {filteredFaqs.length === 1 ? "article" : "articles"}
            </span>
          </div>

          {/* FAQ Category Filters */}

          <div className={styles.filterTabs}>
            <button
              type="button"
              className={activeCategory === "all" ? styles.activeFilter : ""}
              onClick={() => handleCategoryChange("all")}
              aria-pressed={activeCategory === "all"}
            >
              All Topics
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={
                  activeCategory === category.id ? styles.activeFilter : ""
                }
                onClick={() => handleCategoryChange(category.id)}
                aria-pressed={activeCategory === category.id}
              >
                {category.title}
              </button>
            ))}
          </div>

          {/* FAQ Accordion */}

          {filteredFaqs.length > 0 ? (
            <div className={styles.faqList}>
              {filteredFaqs.map((faq) => {
                const isExpanded = expandedFaq === faq.id;

                return (
                  <div
                    className={`${styles.faqItem} ${
                      isExpanded ? styles.expandedFaq : ""
                    }`}
                    key={faq.id}
                  >
                    <button
                      type="button"
                      className={styles.faqQuestion}
                      onClick={() => setExpandedFaq(isExpanded ? null : faq.id)}
                      aria-expanded={isExpanded}
                      aria-controls={`faq-answer-${faq.id}`}
                      id={`faq-question-${faq.id}`}
                    >
                      <span>{faq.question}</span>

                      <ChevronDown size={19} className={styles.faqChevron} />
                    </button>

                    {isExpanded && (
                      <div
                        className={styles.faqAnswer}
                        id={`faq-answer-${faq.id}`}
                        role="region"
                        aria-labelledby={`faq-question-${faq.id}`}
                      >
                        <p>{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <Search size={25} />
              </div>

              <h3>No results found</h3>

              <p>
                We couldn't find any help articles matching "{searchQuery}". Try
                different keywords or explore another category.
              </p>

              <button
                type="button"
                onClick={() => {
                  handleSearch("");
                  handleCategoryChange("all");
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </section>

        {/* Contact Support */}

        <section className={styles.supportSection}>
          <div className={styles.supportIcon}>
            <MessageCircle size={25} />
          </div>

          <div className={styles.supportContent}>
            <h2>Still need help?</h2>

            <p>
              Couldn't find what you're looking for? Contact our support team
              for assistance or report a technical issue.
            </p>

            <div className={styles.supportActions}>
              <Link to="/contact-support" className={styles.supportButton}>
                <MessageCircle size={17} />
                Contact Support
                <ArrowRight size={16} />
              </Link>

              <Link to="/report-bug" className={styles.supportButton}>
                <Bug size={17} />
                Report a Bug
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* Quick Links */}

        <section className={styles.quickLinksSection}>
          <h2>Quick Links</h2>

          <div className={styles.quickLinksGrid}>
            <Link to="/profile" className={styles.quickLink}>
              <UserRound size={19} />
              <span>My Profile</span>
              <ChevronRight size={17} />
            </Link>

            <Link to="/changePassword" className={styles.quickLink}>
              <LockKeyhole size={19} />
              <span>Change Password</span>
              <ChevronRight size={17} />
            </Link>

            <Link to="/contact-support" className={styles.quickLink}>
              <MessageCircle size={19} />
              <span>Contact Support</span>
              <ChevronRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}

      <footer className={styles.pageFooter}>
        <CircleHelp size={16} />
        <p>
          Need assistance? We're always working to make Modern Phonebook better.
        </p>
      </footer>
    </div>
  );
};

export default HelpCenter;
