const crypto = require("crypto");
const generateTokens = require("../utils/generateTokens.js");
const db = require("../config/config.js");

const googleAuth = async (req, res) => {
  try {
    if (!req.user?.id || !req.user?.email) {
      throw new Error("Google authentication did not provide a valid user.");
    }

    const { accessToken, refreshToken } = generateTokens(req.user);

    // Save hashed refresh token in DB
    const hashedRefreshToken = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const [result] = await db.query(
      `UPDATE users SET refresh_token = ? WHERE id = ?`,
      [hashedRefreshToken, req.user.id],
    );

    if (result.affectedRows !== 1) {
      throw new Error("Unable to save Google refresh token.");
    }

    // Send cookies
    res.cookie("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 15 * 60 * 1000,
      path: "/",
    });

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      // path: "/",
    });
    res.redirect(process.env.FRONTEND_URL);
  } catch (err) {
    console.error("Google callback error:", err);
    res.redirect(`${process.env.FRONTEND_URL}/login`);
  }
};

module.exports = googleAuth;
