const { verifyAccessToken } = require("../services/authTokenService");

const verifyJWT = (req, res, next) => {
  const accessToken = req.cookies?.access_token;

  const user = verifyAccessToken(accessToken);

  if (!user) {
    return res.status(401).json({
      authenticated: false,
      message: accessToken ? "Invalid or expired token" : "No token provided",
    });
  }

  req.user = user;

  next();
};

module.exports = verifyJWT;
