const bcrypt = require("bcrypt");
const db = require("../config/config.js");
const { createNotification } = require("../services/notificationService");

const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user?.id;

    // 1. Verify authenticated user.
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // 2. Validate request body.
    if (
      typeof oldPassword !== "string" ||
      typeof newPassword !== "string" ||
      !oldPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Both current and new passwords are required.",
      });
    }

    // 3. Validate new password length.
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long.",
      });
    }

    // 4. Prevent password reuse.
    if (oldPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message:
          "Your new password must be different from your current password.",
      });
    }

    // 5. Fetch user.
    const [rows] = await db.query(
      "SELECT user_password, provider FROM users WHERE id = ?",
      [userId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const user = rows[0];

    // 6. Restrict password changes to local accounts.
    if (user.provider !== "local") {
      return res.status(400).json({
        success: false,
        message: "Password change not allowed for social logins.",
      });
    }

    // 7. Verify current password.
    const isMatch = await bcrypt.compare(oldPassword, user.user_password);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    // 8. Hash new password.
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // 9. Update password and invalidate stored refresh token.
    await db.query(
      `UPDATE users
       SET user_password = ?, refresh_token = NULL
       WHERE id = ?`,
      [hashedNewPassword, userId],
    );

    // 10. Create account-security notification.
    try {
      await createNotification({
        userId,
        type: "security",
        title: "Password changed",
        message:
          "Your account password was successfully changed. If you didn't make this change, please contact support.",
      });
    } catch (notificationError) {
      console.error(
        "Failed to create password-change notification:",
        notificationError,
      );
    }

    // 11. Clear refresh-token cookie.
    res.clearCookie("refresh_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    // 12. Return success.
    return res.status(200).json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (err) {
    console.error("Change password error:", err);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while changing your password.",
    });
  }
};

module.exports = changePassword;
