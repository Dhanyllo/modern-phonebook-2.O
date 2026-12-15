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

    // Accept the field names submitted by your React form.
    let { firstName, otherNames, email, removePicture } = req.body;

    const normalizeName = (name) => {
      if (typeof name !== "string") return name;

      return name
        .trim()
        .toLowerCase()
        .replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
    };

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

      // Send the verification email before saving the pending email.
      const mailResult = await transporter.sendMail({
        from: {
          name: "Modern Phonebook",
          address: process.env.NODEMAILER_EMAIL_ADDRESS,
        },
        to: email,
        subject: "Verify Your New Email",
        text: `Your OTP to confirm your new email is: ${otp}`,
      });

      if (
        !mailResult.accepted?.some(
          (address) => address.toLowerCase() === email.toLowerCase(),
        )
      ) {
        throw new Error("Unable to deliver email verification OTP.");
      }

      updates.pending_email = email;
      updates.pending_email_otp = hashedOtp;
      updates.pending_email_expires_at = new Date(Date.now() + 10 * 60 * 1000);

      emailVerificationPending = true;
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
      });
    }

    await db.query("UPDATE users SET ? WHERE id = ?", [updates, userId]);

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
