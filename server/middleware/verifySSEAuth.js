const {
  verifyAccessToken,
  refreshAccessSession,
} = require("../services/authTokenService");

const verifySSEAuth = async (req, res, next) => {
  try {
    const accessToken = req.cookies?.access_token;

    // 1. Try authenticating with the access token first.
    const user = verifyAccessToken(accessToken);

    if (user) {
      req.user = user;
      return next();
    }

    // 2. Access token is missing, invalid, or expired.
    // Attempt authentication using the refresh token.
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      return res.status(401).json({
        authenticated: false,
        message: "Authentication required",
      });
    }

    const session = await refreshAccessSession(refreshToken);

    // 3. Reject invalid or revoked refresh tokens.
    if (!session) {
      return res.status(401).json({
        authenticated: false,
        message: "Session expired. Please log in again.",
      });
    }

    // 4. Set the replacement access-token cookie.
    res.cookie("access_token", session.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000,
      path: "/",
    });

    // 5. Attach authenticated user information.
    req.user = session.user;

    return next();
  } catch (error) {
    console.error("SSE authentication error:", error);

    return res.status(500).json({
      message: "Unable to authenticate notification stream.",
    });
  }
};

module.exports = verifySSEAuth;
