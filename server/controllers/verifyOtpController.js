const DatabaseConnection = require("../config/config.js");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const db = DatabaseConnection();

const verifyOtp = async (req, res) => {
  try {
    const otpSessionToken = req.cookies?.otp_session;
    const { otp } = req.body;

    // Validate the OTP format first.
    if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        code: "INVALID_OTP_FORMAT",
        message: "Please enter a valid 6-digit OTP.",
      });
    }

    if (!otpSessionToken) {
      return res.status(401).json({
        success: false,
        code: "OTP_SESSION_EXPIRED",
        message:
          "Your verification session has expired. Please recover your verification session.",
      });
    }

    if (!process.env.OTP_SECRET || !process.env.OTP_SESSION_SECRET) {
      throw new Error("OTP secrets are not configured.");
    }

    // --------------------------------------------------
    // 1. Verify the signed OTP session JWT.
    // --------------------------------------------------

    let decodedSession;

    try {
      decodedSession = jwt.verify(
        otpSessionToken,
        process.env.OTP_SESSION_SECRET,
      );

      const allowedFlows = ["signup", "signup_recovery", "login_verification"];

      if (
        decodedSession.purpose !== "otp_verification" ||
        !allowedFlows.includes(decodedSession.flow) ||
        !decodedSession.userId
      ) {
        throw new Error("Invalid OTP verification session.");
      }
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        res.clearCookie("otp_session", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        });

        return res.status(401).json({
          success: false,
          code: "OTP_SESSION_EXPIRED",
          message:
            "Your verification session has expired. Please recover your verification session.",
        });
      }

      return res.status(401).json({
        success: false,
        code: "VERIFICATION_FAILED",
        message: "Verification failed. Please try again or request a new code.",
      });
    }

    const { flow, userId } = decodedSession;

    // --------------------------------------------------
    // 2. Hash the session token and submitted OTP.
    // --------------------------------------------------

    const hashedOtpSessionToken = crypto
      .createHash("sha256")
      .update(otpSessionToken)
      .digest("hex");

    const submittedOtpHash = crypto
      .createHmac("sha256", process.env.OTP_SECRET)
      .update(otp)
      .digest("hex");

    // --------------------------------------------------
    // 3. Find the user associated with this OTP session.
    // --------------------------------------------------

    const [rows] = await db.query(
      `SELECT
         id,
         email,
         first_name,
         other_names,
         otp_code,
         otp_session_expires_at > NOW() AS session_active,
         otp_expires_at > NOW() AS otp_active
       FROM users
       WHERE id = ?
         AND otp_session_token = ?
         AND provider = 'local'
         AND is_verified = FALSE
       LIMIT 1`,
      [userId, hashedOtpSessionToken],
    );

    const user = rows[0];

    if (!user || !user.session_active) {
      return res.status(400).json({
        success: false,
        code: "VERIFICATION_FAILED",
        message:
          "We couldn't verify your request. Please try again or request a new code.",
      });
    }

    // --------------------------------------------------
    // 4. Check whether the OTP is incorrect or expired.
    // --------------------------------------------------

    if (
      !user.otp_active ||
      !user.otp_code ||
      user.otp_code !== submittedOtpHash
    ) {
      return res.status(400).json({
        success: false,
        code: "VERIFICATION_FAILED",
        message:
          "Incorrect or expired OTP. Please try again or request a new code.",
      });
    }

    // --------------------------------------------------
    // 5. Handle signup recovery separately.
    // --------------------------------------------------

    if (flow === "signup_recovery") {
      // The user has proved access to their email,
      // but has NOT authenticated with their password.
      // Therefore, activate the account without issuing
      // access or refresh tokens.

      const [updateResult] = await db.query(
        `UPDATE users
         SET is_verified = TRUE,
             otp_code = NULL,
             otp_expires_at = NULL,
             otp_session_token = NULL,
             otp_session_expires_at = NULL
         WHERE id = ?
           AND provider = 'local'
           AND is_verified = FALSE
           AND otp_session_token = ?
           AND otp_session_expires_at > NOW()
           AND otp_code = ?
           AND otp_expires_at > NOW()`,
        [user.id, hashedOtpSessionToken, submittedOtpHash],
      );

      if (updateResult.affectedRows !== 1) {
        return res.status(400).json({
          success: false,
          code: "VERIFICATION_FAILED",
          message:
            "We couldn't verify your request. Please try again or request a new code.",
        });
      }

      // Clear the OTP session cookie.
      res.clearCookie("otp_session", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
      return res.status(200).json({
        success: true,
        flow,
        code: "EMAIL_VERIFIED_LOGIN_REQUIRED",
        message:
          "Your email has been verified successfully. Please sign in with your password.",
      });
    }

    // --------------------------------------------------
    // 6. Signup and login verification:
    //    Generate authentication tokens.
    // --------------------------------------------------

    const accessToken = jwt.sign(
      {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        other_names: user.other_names,
        provider: "local",
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" },
    );

    const refreshToken = jwt.sign(
      {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        other_names: user.other_names,
        provider: "local",
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" },
    );

    const hashedRefreshToken = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    // --------------------------------------------------
    // 7. Verify the account and store the refresh token.
    // --------------------------------------------------

    const [updateResult] = await db.query(
      `UPDATE users
       SET is_verified = TRUE,
           otp_code = NULL,
           otp_expires_at = NULL,
           otp_session_token = NULL,
           otp_session_expires_at = NULL,
           refresh_token = ?
       WHERE id = ?
         AND provider = 'local'
         AND is_verified = FALSE
         AND otp_session_token = ?
         AND otp_session_expires_at > NOW()
         AND otp_code = ?
         AND otp_expires_at > NOW()`,
      [hashedRefreshToken, user.id, hashedOtpSessionToken, submittedOtpHash],
    );

    if (updateResult.affectedRows !== 1) {
      return res.status(400).json({
        success: false,
        code: "VERIFICATION_FAILED",
        message:
          "We couldn't verify your request. Please try again or request a new code.",
      });
    }

    // --------------------------------------------------
    // 8. Set authentication cookies.
    // --------------------------------------------------

    res.cookie("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
      path: "/",
    });

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    // Clear the OTP session cookie.
    res.clearCookie("otp_session", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      flow,
      code: "OTP_VERIFIED",
      message: "Account verified and logged in.",
    });
  } catch (err) {
    console.error("Error in verify-otp:", err);

    return res.status(500).json({
      success: false,
      message: "Server error.",
    });
  }
};

const verifyPendingEmail = async (req, res) => {
  try {
    const userId = req.user?.id; // From JWT middleware
    let { otp } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!otp) {
      return res
        .status(400)
        .json({ success: false, message: "OTP is required" });
    }

    otp = otp.trim();

    // Fetch user
    const [rows] = await db.query(
      `SELECT id, email, pending_email, pending_email_otp, pending_email_expires_at, is_verified 
       FROM users 
       WHERE id = ?`,
      [userId],
    );
    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    const user = rows[0];

    if (!user.pending_email) {
      return res
        .status(400)
        .json({ success: false, message: "No pending email update" });
    }

    // Check OTP
    if (user.pending_email_otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    if (new Date() > new Date(user.pending_email_expires_at)) {
      return res
        .status(400)
        .json({ success: false, message: "OTP has expired" });
    }

    // Ensure email is still unique
    const [emailCheck] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [user.pending_email],
    );
    if (emailCheck.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "Email already in use" });
    }

    // ✅ Move pending_email → email and clear pending fields
    await db.query(
      `UPDATE users 
       SET email = ?, 
           pending_email = NULL, 
           pending_email_otp = NULL, 
           pending_email_expires_at = NULL
       WHERE id = ?`,
      [user.pending_email, userId],
    );

    res.json({
      success: true,
      message: "Email updated and verified successfully",
      newEmail: user.pending_email,
    });
  } catch (err) {
    console.error("Verify pending email error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { verifyOtp, verifyPendingEmail };
