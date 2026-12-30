const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/config.js");

const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refresh_token;

    if (refreshToken) {
      let decoded;

      try {
        decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      } catch (err) {
        decoded = null;
      }

      if (decoded?.id) {
        const [rows] = await db.query(
          "SELECT refresh_token FROM users WHERE id = ?",
          [decoded.id],
        );

        const storedHash = rows[0]?.refresh_token;

        if (storedHash && /^[a-f0-9]{64}$/i.test(storedHash)) {
          const incomingHash = crypto
            .createHash("sha256")
            .update(refreshToken)
            .digest();

          const storedHashBuffer = Buffer.from(storedHash, "hex");

          const isMatch =
            storedHashBuffer.length === incomingHash.length &&
            crypto.timingSafeEqual(incomingHash, storedHashBuffer);

          if (isMatch) {
            // Invalidate the stored refresh token.
            await db.query(
              "UPDATE users SET refresh_token = NULL WHERE id = ?",
              [decoded.id],
            );
          }
        }
      }
    }

    // Clear authentication cookies.
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    };

    res.clearCookie("access_token", cookieOptions);
    res.clearCookie("refresh_token", cookieOptions);

    return res.json({
      success: true,
      message: "Logged out",
    });
  } catch (err) {
    console.error("Logout error:", err);

    return res.status(500).json({
      success: false,
      message: "Server error during logout",
    });
  }
};

module.exports = logout;
