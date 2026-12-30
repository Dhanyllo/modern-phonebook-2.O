const processAndSaveImage = require("../utils/processImage.js");
const transporter = require("../config/nodemailer.js");
const crypto = require("crypto");
const db = require("../config/config.js");

const profileUpdate = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Validate request body.
    let { firstName, otherNames, email, removePicture } = req.body || {};

    if (typeof firstName !== "string" || typeof otherNames !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please provide valid name values.",
      });
    }

    if (email !== undefined && email !== null && typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const normalizeName = (name) =>
      name
        .trim()
        .toLowerCase()
        .replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());

    firstName = normalizeName(firstName);
    otherNames = normalizeName(otherNames);

    if (typeof email === "string") {
      email = email.trim().toLowerCase();
    }

    // Validate required first name.
    if (!firstName) {
      return res.status(400).json({
        success: false,
        message: "First name is required.",
      });
    }

    // Validate required other name.
    if (!otherNames) {
      return res.status(400).json({
        success: false,
        message: "Other name is required.",
      });
    }

    // Validate email format.
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email format.",
        });
      }
    }

    // Fetch current user.
    const [rows] = await db.query(
      `SELECT
        id,
        first_name,
        other_names,
        email,
        pending_email,
        provider,
        image_url
      FROM users
      WHERE id = ?`,
      [userId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const currentUser = rows[0];

    const updates = {};

    // Update first name only when changed.
    if (firstName !== currentUser.first_name) {
      updates.first_name = firstName;
    }

    // Update other names only when changed.
    if (otherNames !== currentUser.other_names) {
      updates.other_names = otherNames;
    }

    // --------------------------------------------------
    // Email update and verification
    // --------------------------------------------------

    let emailVerificationPending = false;
    let emailVerificationData = null;

    if (email && email !== currentUser.email) {
      // Prevent social-login users from changing their email.
      if (currentUser.provider !== "local") {
        return res.status(400).json({
          success: false,
          message: "Email change is not allowed for social login users.",
        });
      }

      // Check whether another account already uses this email.
      const [emailCheck] = await db.query(
        `SELECT id
         FROM users
         WHERE (
           email = ?
           OR (
             pending_email = ?
             AND pending_email_expires_at > NOW()
           )
         )
         AND id <> ?
         LIMIT 1`,
        [email, email, userId],
      );

      if (emailCheck.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Email already in use.",
        });
      }

      // Generate a six-digit verification OTP.
      const otp = crypto.randomInt(100000, 1000000).toString();

      // Hash the OTP before storing it.
      const hashedOtp = crypto
        .createHmac("sha256", process.env.OTP_SECRET)
        .update(otp)
        .digest("hex");

      // Prepare pending email verification data.
      updates.pending_email = email;
      updates.pending_email_otp = hashedOtp;
      updates.pending_email_expires_at = new Date(Date.now() + 10 * 60 * 1000);

      emailVerificationPending = true;

      emailVerificationData = {
        email,
        hashedOtp,
        otp,
      };
    } else if (
      email &&
      email === currentUser.email &&
      currentUser.pending_email
    ) {
      // Cancel an outstanding email-change request when
      // the user submits their existing email address again.
      updates.pending_email = null;
      updates.pending_email_otp = null;
      updates.pending_email_expires_at = null;
    }

    // --------------------------------------------------
    // Profile picture processing
    // --------------------------------------------------

    if (req.file) {
      const imageUrl = await processAndSaveImage(req.file.buffer);

      updates.image_url = imageUrl;
    } else if (removePicture === "true") {
      updates.image_url = null;
    }

    // --------------------------------------------------
    // Save changes
    // --------------------------------------------------

    if (Object.keys(updates).length === 0) {
      return res.status(200).json({
        success: true,
        message: "No changes applied.",
        user: currentUser,
        emailVerificationPending: false,
        verification: null,
      });
    }

    const [updateResult] = await db.query("UPDATE users SET ? WHERE id = ?", [
      updates,
      userId,
    ]);

    if (updateResult.affectedRows !== 1) {
      return res.status(500).json({
        success: false,
        message: "Unable to update your profile. Please try again.",
      });
    }

    // --------------------------------------------------
    // Send email verification after saving pending data
    // --------------------------------------------------

    if (emailVerificationData) {
      try {
        const mailResult = await transporter.sendMail({
          from: {
            name: "Modern Phonebook",
            address: process.env.NODEMAILER_EMAIL_ADDRESS,
          },
          to: emailVerificationData.email,
          subject: "Verify Your New Email",
          text: `Your OTP to confirm your new email is: ${emailVerificationData.otp}`,
        });

        const accepted = mailResult.accepted?.some(
          (address) =>
            address.toLowerCase() === emailVerificationData.email.toLowerCase(),
        );

        if (!accepted) {
          throw new Error("Unable to deliver email verification OTP.");
        }
      } catch (emailError) {
        console.error("Email verification delivery error:", emailError);

        // Clear only the pending verification data created by
        // this request. This avoids clearing a newer request.
        try {
          await db.query(
            `UPDATE users
             SET pending_email = NULL,
                 pending_email_otp = NULL,
                 pending_email_expires_at = NULL
             WHERE id = ?
               AND pending_email = ?
               AND pending_email_otp = ?`,
            [
              userId,
              emailVerificationData.email,
              emailVerificationData.hashedOtp,
            ],
          );
        } catch (cleanupError) {
          console.error(
            "Failed to clear pending email verification data:",
            cleanupError,
          );
        }

        return res.status(502).json({
          success: false,
          message:
            "Your profile changes were saved, but we couldn't send the email verification code. Please try requesting the email change again.",
        });
      }
    }

    // Fetch the updated profile.
    const [updatedRows] = await db.query(
      `SELECT
        id,
        first_name,
        other_names,
        email,
        pending_email,
        provider,
        image_url
      FROM users
      WHERE id = ?`,
      [userId],
    );

    if (updatedRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Unable to retrieve your updated profile.",
      });
    }

    return res.status(200).json({
      success: true,
      message: emailVerificationPending
        ? "A verification code has been sent to your new email address."
        : "Profile updated successfully.",
      user: updatedRows[0],
      emailVerificationPending,
      verification: emailVerificationPending
        ? {
            email: updatedRows[0].pending_email,
            expiresIn: 600,
          }
        : null,
    });
  } catch (err) {
    console.error("Profile update error:", err);

    return res.status(500).json({
      success: false,
      message: "Unable to update your profile. Please try again.",
    });
  }
};

module.exports = profileUpdate;
