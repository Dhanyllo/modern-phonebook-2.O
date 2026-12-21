const transporter = require("../config/nodemailer.js");

// Escape HTML to prevent user-submitted content from being interpreted as HTML
const escapeHTML = (value) => {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

const contactSupportController = async (req, res) => {
  try {
    const { name, email, category, subject, message } = req.body;

    // Validate required fields
    if (!name || !email || !category || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    // Validate field types
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof category !== "string" ||
      typeof subject !== "string" ||
      typeof message !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid form submission.",
      });
    }

    // Trim submitted values
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCategory = category.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    // Validate empty values after trimming
    if (
      !cleanName ||
      !cleanEmail ||
      !cleanCategory ||
      !cleanSubject ||
      !cleanMessage
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    // Validate email address
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Validate field lengths
    if (cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must not exceed 100 characters.",
      });
    }

    if (cleanEmail.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Email address is too long.",
      });
    }

    if (cleanCategory.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid support category.",
      });
    }

    if (cleanSubject.length < 3 || cleanSubject.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Subject must be between 3 and 150 characters.",
      });
    }

    if (cleanMessage.length < 10 || cleanMessage.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message must be between 10 and 5000 characters.",
      });
    }

    // Escape user-submitted values for HTML email content
    const safeName = escapeHTML(cleanName);
    const safeEmail = escapeHTML(cleanEmail);
    const safeCategory = escapeHTML(cleanCategory);
    const safeSubject = escapeHTML(cleanSubject);
    const safeMessage = escapeHTML(cleanMessage);

    // Send the support email
    await transporter.sendMail({
      from: `"Modern Phonebook Support" <${process.env.EMAIL_USER}>`,
      to: process.env.SUPPORT_EMAIL || process.env.EMAIL_USER,
      replyTo: cleanEmail,
      subject: `Support Request: ${cleanSubject}`,

      text: `
New Contact Support Request

Name: ${cleanName}
Email: ${cleanEmail}
Category: ${cleanCategory}
Subject: ${cleanSubject}

Message:
${cleanMessage}
      `,

      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2>New Contact Support Request</h2>

          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Category:</strong> ${safeCategory}</p>
          <p><strong>Subject:</strong> ${safeSubject}</p>

          <hr />

          <h3>Message</h3>

          <p style="white-space: pre-wrap;">${safeMessage}</p>
        </div>
      `,
    });

    return res.status(200).json({
      success: true,
      message:
        "Your support request has been submitted successfully. We'll get back to you as soon as possible.",
    });
  } catch (error) {
    console.error("Contact support error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Unable to submit your support request right now. Please try again later.",
    });
  }
};

module.exports = contactSupportController;
