const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/config.js");

const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refresh_token;

    if (!refreshToken) {
      return res.status(401).json({
        message: "No refresh token",
      });
    }

    // 1. Verify the refresh token.
    let decodedPayload;

    try {
      decodedPayload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

      if (!decodedPayload?.id) {
        return res.status(401).json({
          message: "Invalid refresh token payload",
        });
      }
    } catch (err) {
      return res.status(401).json({
        message: "Invalid or expired refresh token",
      });
    }

    // 2. Retrieve the user's stored refresh-token hash.
    const [rows] = await db.query(
      `SELECT refresh_token, email FROM users WHERE id = ?`,
      [decodedPayload.id],
    );

    const user = rows[0];

    // 3. Reject missing users or revoked refresh tokens.
    if (!user || !user.refresh_token) {
      return res.status(401).json({
        message: "Refresh token revoked or invalid",
      });
    }

    // 4. Hash the incoming refresh token.
    const incomingHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest();

    const storedHash = Buffer.from(user.refresh_token, "hex");

    // 5. Compare the hashes.
    const isMatch =
      storedHash.length === incomingHash.length &&
      crypto.timingSafeEqual(incomingHash, storedHash);

    if (!isMatch) {
      return res.status(401).json({
        message: "Refresh token revoked or invalid",
      });
    }

    // 6. Issue a new access token.
    const newAccessToken = jwt.sign(
      {
        id: decodedPayload.id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" },
    );

    // 7. Store the new access token in an HttpOnly cookie.
    res.cookie("access_token", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
      path: "/",
    });

    return res.json({
      success: true,
      message: "Access token refreshed",
    });
  } catch (err) {
    console.error("Error in refresh-token route:", err);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

module.exports = refreshToken;
