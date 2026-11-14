const crypto = require("crypto");

const RESET_SESSION_COOKIE = "password_reset_session";

const RESET_SESSION_DURATION = Number(
  process.env.RESET_SESSION_DURATION_MINUTES || 10,
);

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/auth",
};

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const createRandomToken = () => crypto.randomBytes(32).toString("hex");

const clearResetCookie = (res) => {
  res.clearCookie(RESET_SESSION_COOKIE, cookieOptions);
};

module.exports = {
  RESET_SESSION_COOKIE,
  RESET_SESSION_DURATION,
  cookieOptions,
  hashToken,
  createRandomToken,
  clearResetCookie,
};
