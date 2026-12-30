const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/config.js");

// Verify an access token.
const verifyAccessToken = (accessToken) => {
  if (!accessToken) return null;

  try {
    const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);

    if (!decoded?.id) return null;

    return {
      id: decoded.id,
    };
  } catch (error) {
    return null;
  }
};

// Authenticate using the refresh token and issue a new access token.
const refreshAccessSession = async (refreshToken) => {
  if (!refreshToken) return null;

  let decodedPayload;

  // Verify refresh JWT.
  try {
    decodedPayload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    return null;
  }

  if (!decodedPayload?.id) return null;

  // Retrieve the stored refresh-token hash.
  const [rows] = await db.query(
    "SELECT refresh_token FROM users WHERE id = ?",
    [decodedPayload.id],
  );

  const storedHash = rows[0]?.refresh_token;

  if (!storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) {
    return null;
  }

  // Hash the incoming refresh token.
  const incomingHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest();

  const storedHashBuffer = Buffer.from(storedHash, "hex");

  // Compare hashes safely.
  const isMatch =
    storedHashBuffer.length === incomingHash.length &&
    crypto.timingSafeEqual(incomingHash, storedHashBuffer);

  if (!isMatch) return null;

  // Generate a replacement access token.
  const accessToken = jwt.sign(
    {
      id: decodedPayload.id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "15m",
    },
  );

  return {
    user: {
      id: decodedPayload.id,
    },
    accessToken,
  };
};

module.exports = {
  verifyAccessToken,
  refreshAccessSession,
};
