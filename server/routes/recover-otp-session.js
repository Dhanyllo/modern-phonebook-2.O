const express = require("express");
const router = express.Router();
const recoverOtpSession = require("../controllers/recoverOtpSessionController.js");

router.post("/recover-otp-session", recoverOtpSession);

module.exports = router;
