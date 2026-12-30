const bcrypt = require("bcrypt");
const crypto = require("crypto");
const transporter = require("../config/nodemailer.js");
const {
  RESET_SESSION_COOKIE,
  RESET_SESSION_DURATION,
  cookieOptions,
  hashToken,
  createRandomToken,
  clearResetCookie,
} = require("../utils/passwordResetUtils");
const db = require("../config/config.js");
const { createNotification } = require("../services/notificationService");

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email input
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Generic response prevents account enumeration
    const genericResponse = {
      success: true,
      message:
        "If an eligible account exists with this email, password reset instructions will be sent.",
    };

    // Find a verified local account
    const [rows] = await db.query(
      `SELECT id FROM users
       WHERE email = ?
       AND provider = 'local'
       AND is_verified = 1`,
      [normalizedEmail],
    );

    if (rows.length === 0) {
      return res.status(200).json(genericResponse);
    }

    const userId = rows[0].id;

    // Generate a cryptographically secure reset token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Hash the token before storing it
    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Store the hashed token with a 20-minute expiration
    await db.query(
      `UPDATE users
       SET reset_token_hash = ?,
           reset_token_expires_at = DATE_ADD(NOW(), INTERVAL 20 MINUTE)
       WHERE id = ?`,
      [resetTokenHash, userId],
    );

    // Build the reset URL using your trusted frontend URL
    const resetUrl = new URL("/resetPassword", process.env.FRONTEND_URL);

    resetUrl.searchParams.set("token", resetToken);

    try {
      await transporter.sendMail({
        from: {
          name: "Modern Phonebook",
          address: process.env.NODEMAILER_EMAIL_ADDRESS,
        },
        to: normalizedEmail,
        subject: "Reset Your Password",
        text: `
We received a request to reset your Modern Phonebook password.

Click the link below to choose a new password:

${resetUrl.toString()}

This link expires in 20 minutes and can only be used once.

If you did not request a password reset, you can safely ignore this email.
Your current password will remain unchanged.

Modern Phonebook Team
        `,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
            <h2>Reset Your Password</h2>

            <p>
              We received a request to reset your Modern Phonebook password.
            </p>

            <p>Click the button below to choose a new password:</p>

            <a
              href="${resetUrl.toString()}"
              style="
                display: inline-block;
                padding: 12px 24px;
                background-color: #2563eb;
                color: #ffffff;
                text-decoration: none;
                border-radius: 6px;
              "
            >
              Reset Password
            </a>

            <p>
              This link expires in 20 minutes and can only be used once.
            </p>

            <p>
              If you did not request a password reset, you can safely ignore
              this email. Your current password will remain unchanged.
            </p>

            <p>Modern Phonebook Team</p>
          </div>
        `,
      });
    } catch (emailError) {
      // Invalidate the token if email delivery fails
      await db.query(
        `UPDATE users
         SET reset_token_hash = NULL,
             reset_token_expires_at = NULL
         WHERE id = ?`,
        [userId],
      );

      throw emailError;
    }

    return res.status(200).json(genericResponse);
  } catch (err) {
    console.error("Forgot password error:", err);

    return res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again later.",
    });
  }
};

const createPasswordResetSession = async (req, res) => {
  const { resetToken } = req.body;

  if (typeof resetToken !== "string" || !/^[a-f0-9]{64}$/i.test(resetToken)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired password reset link.",
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    const resetTokenHash = hashToken(resetToken);

    const [users] = await connection.execute(
      `SELECT id
       FROM users
       WHERE reset_token_hash = ?
         AND reset_token_expires_at > NOW()
         AND provider = 'local'
         AND is_verified = 1
       LIMIT 1
       FOR UPDATE`,
      [resetTokenHash],
    );

    if (users.length === 0) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid or expired password reset link.",
      });
    }

    const userId = users[0].id;

    // Generate a new, independent session credential.
    const sessionToken = createRandomToken();
    const sessionTokenHash = hashToken(sessionToken);

    await connection.execute(
      `INSERT INTO password_reset_sessions
       (user_id, session_token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
      [userId, sessionTokenHash, RESET_SESSION_DURATION],
    );

    // Consume the original email reset token.
    await connection.execute(
      `UPDATE users
       SET reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE id = ?`,
      [userId],
    );

    await connection.commit();
    transactionStarted = false;

    res.cookie(RESET_SESSION_COOKIE, sessionToken, {
      ...cookieOptions,
      maxAge: RESET_SESSION_DURATION * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Reset session created. You may now choose a new password.",
    });
  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error("Create password reset session error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your password reset request.",
    });
  } finally {
    connection?.release();
  }
};

const completePasswordReset = async (req, res) => {
  const sessionToken = req.cookies?.[RESET_SESSION_COOKIE];
  const { newPassword } = req.body;

  if (!sessionToken) {
    clearResetCookie(res);

    return res.status(403).json({
      success: false,
      message: "Your password reset session has expired. Request a new link.",
    });
  }

  if (
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid password.",
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    const sessionTokenHash = hashToken(sessionToken);

    const [sessions] = await connection.execute(
      `SELECT user_id
       FROM password_reset_sessions
       WHERE session_token_hash = ?
         AND expires_at > NOW()
       LIMIT 1
       FOR UPDATE`,
      [sessionTokenHash],
    );

    if (sessions.length === 0) {
      await connection.rollback();
      transactionStarted = false;

      clearResetCookie(res);

      return res.status(403).json({
        success: false,
        message: "Your password reset session has expired. Request a new link.",
      });
    }

    const userId = sessions[0].user_id;

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await connection.execute(
      `UPDATE users
   SET user_password = ?,
       refresh_token = NULL
   WHERE id = ?
     AND provider = 'local'`,
      [hashedPassword, userId],
    );

    // Consume the reset session so it cannot be reused.
    await connection.execute(
      `DELETE FROM password_reset_sessions
   WHERE user_id = ?`,
      [userId],
    );

    await connection.commit();
    transactionStarted = false;

    // Notify the user after the password reset succeeds.
    try {
      await createNotification({
        userId,
        type: "security",
        title: "Password reset successful",
        message:
          "Your account password was successfully reset using the password recovery process. If you didn't make this change, please contact support.",
      });
    } catch (notificationError) {
      console.error(
        "Failed to create password-reset notification:",
        notificationError,
      );
    }

    clearResetCookie(res);

    return res.status(200).json({
      success: true,
      message: "Your password has been reset successfully. Please log in.",
    });
  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error("Complete password reset error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset your password. Please try again.",
    });
  } finally {
    connection?.release();
  }
};

const checkPasswordResetSession = async (req, res) => {
  const sessionToken = req.cookies?.[RESET_SESSION_COOKIE];

  if (!sessionToken) {
    return res.status(403).json({
      success: false,
      message: "Your password reset session is missing or expired.",
    });
  }

  try {
    const sessionTokenHash = hashToken(sessionToken);

    const [sessions] = await db.execute(
      `SELECT id
       FROM password_reset_sessions
       WHERE session_token_hash = ?
         AND expires_at > NOW()
       LIMIT 1`,
      [sessionTokenHash],
    );

    if (sessions.length === 0) {
      clearResetCookie(res);

      return res.status(403).json({
        success: false,
        message: "Your password reset session has expired.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password reset session is valid.",
    });
  } catch (error) {
    console.error("Check password reset session error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify your password reset session.",
    });
  }
};

module.exports = {
  forgotPassword,
  createPasswordResetSession,
  completePasswordReset,
  checkPasswordResetSession,
};
