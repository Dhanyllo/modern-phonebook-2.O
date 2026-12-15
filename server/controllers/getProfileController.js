const db = require("../config/config.js");

const getMyProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const [users] = await db.execute(
      `SELECT
        id,
        first_name,
        other_names,
        email,
        pending_email,
        provider,
        image_url
      FROM users
      WHERE id = ?
      LIMIT 1`,
      [userId],
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: users[0],
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve profile information",
    });
  }
};

module.exports = { getMyProfile };
