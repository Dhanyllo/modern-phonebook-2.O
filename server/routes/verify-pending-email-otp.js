const express = require("express");
const router = express.Router();

const { verifyPendingEmail } = require("../controllers/verifyOtpController.js");

router.post("/verify-pending-email", verifyPendingEmail);

module.exports = router;
