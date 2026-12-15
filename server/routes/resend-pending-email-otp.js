const express = require("express");
const router = express.Router();

const {
  resendPendingEmailOtp,
} = require("../controllers/resendOtpController.js");

router.post("/resend-pending-email-otp", resendPendingEmailOtp);

module.exports = router;
