const DatabaseConnection = require("../config/config.js");
const transporter = require("../config/nodemailer.js");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const db = DatabaseConnection();

const OTP_SESSION_EXPIRATION_MS = 30 * 60 * 1000;

const recoverOtpSession = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate the submitted email.
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Ensure required secrets are configured.
    if (
      !process.env.OTP_SECRET ||
      !process.env.OTP_SESSION_SECRET ||
      !process.env.LOGIN_VERIFICATION_SECRET
    ) {
      throw new Error("Required OTP verification secrets are not configured.");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const loginVerificationToken = req.cookies?.login_verification;

    let flow = "signup_recovery";
    let userId = null;
    let user = null;

    //  Determine which OTP recovery flow applies.

    if (loginVerificationToken) {
      // A login-verification cookie was supplied.
      // It must be valid; do not fall back to signup recovery
      // if this cookie is invalid or expired.

      let decodedLoginSession;

      try {
        decodedLoginSession = jwt.verify(
          loginVerificationToken,
          process.env.LOGIN_VERIFICATION_SECRET,
        );

        if (
          decodedLoginSession.purpose !== "login_verification" ||
          !decodedLoginSession.userId
        ) {
          throw new Error("Invalid login verification session.");
        }
      } catch (tokenError) {
        res.clearCookie("login_verification", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          path: "/",
        });

        return res.status(401).json({
          success: false,
          code: "LOGIN_VERIFICATION_EXPIRED",
          message:
            "Your verification session has expired. Please sign in again.",
        });
      }

      flow = "login_verification";
      userId = decodedLoginSession.userId;

      // The submitted email must belong to the account
      // whose password was previously authenticated.
      const [users] = await db.query(
        `SELECT id, email
         FROM users
         WHERE id = ?
           AND email = ?
           AND provider = 'local'
           AND is_verified = FALSE
         LIMIT 1`,
        [userId, normalizedEmail],
      );

      if (users.length === 1) {
        user = users[0];
      }
    } else {
      // No login-verification cookie:
      // this is signup OTP recovery.

      const [users] = await db.query(
        `SELECT id, email
         FROM users
         WHERE email = ?
           AND provider = 'local'
           AND is_verified = FALSE
         LIMIT 1`,
        [normalizedEmail],
      );

      if (users.length === 1) {
        user = users[0];
        userId = user.id;
      }
    }

    // Generate the OTP session.

    const otpSessionPayload = {
      purpose: "otp_verification",
      flow,
      jti: crypto.randomBytes(32).toString("hex"),
    };

    // Include userId when an eligible account exists.
    if (userId !== null) {
      otpSessionPayload.userId = userId;
    }

    const otpSessionToken = jwt.sign(
      otpSessionPayload,
      process.env.OTP_SESSION_SECRET,
      { expiresIn: "30m" },
    );

    const hashedOtpSessionToken = crypto
      .createHash("sha256")
      .update(otpSessionToken)
      .digest("hex");

    //  Generate and hash the OTP.

    const otp = crypto.randomInt(100000, 1000000).toString();

    const hashedOtp = crypto
      .createHmac("sha256", process.env.OTP_SECRET)
      .update(otp)
      .digest("hex");

    // Establish the database-backed OTP session.

    if (user) {
      const [updateResult] = await db.query(
        `UPDATE users
         SET otp_session_token = ?,
             otp_session_expires_at = NOW() + INTERVAL 30 MINUTE,
             otp_code = ?,
             otp_expires_at = NOW() + INTERVAL 10 MINUTE
         WHERE id = ?
           AND provider = 'local'
           AND is_verified = FALSE`,
        [hashedOtpSessionToken, hashedOtp, user.id],
      );

      if (updateResult.affectedRows !== 1) {
        user = null;
      }
    }

    //  Send the OTP when an eligible account exists.

    if (user) {
      try {
        const mailResult = await transporter.sendMail({
          from: {
            name: "Modern Phonebook",
            address: process.env.NODEMAILER_EMAIL_ADDRESS,
          },
          to: user.email,
          subject: "Your New Verification Code",
          text: `Your new verification code is: ${otp}

This code expires in 10 minutes.

If you did not request this verification code, you can safely ignore this email.`,
        });

        const emailAccepted = (mailResult.accepted || []).some(
          (address) =>
            String(address).toLowerCase() === user.email.toLowerCase(),
        );

        if (!emailAccepted) {
          throw new Error("OTP_EMAIL_NOT_ACCEPTED");
        }
      } catch (emailError) {
        // Invalidate only the OTP session created by this request.
        await db.query(
          `UPDATE users
           SET otp_session_token = NULL,
               otp_session_expires_at = NULL,
               otp_code = NULL,
               otp_expires_at = NULL
           WHERE id = ?
             AND otp_session_token = ?`,
          [user.id, hashedOtpSessionToken],
        );

        console.error("OTP email delivery failed:", emailError);
      }
    }

    // Set the OTP session cookie.
    // The cookie is issued for syntactically valid requests,
    // even if no eligible account was found.
    // Only a matching database session can complete verification.

    res.cookie("otp_session", otpSessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: OTP_SESSION_EXPIRATION_MS,
      path: "/",
    });

    // Clear the pending-login cookie only when a valid
    // login-verification session was successfully established.
    if (flow === "login_verification" && user) {
      res.clearCookie("login_verification", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "If the verification request is eligible, a new code will be sent.",
    });
  } catch (err) {
    console.error("Error recovering OTP session:", err);

    return res.status(500).json({
      success: false,
      message:
        "We couldn't process your verification request right now. Please try again shortly.",
    });
  }
};

module.exports = recoverOtpSession;
