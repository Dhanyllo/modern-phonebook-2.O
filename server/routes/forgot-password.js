const express = require("express");
const {
  forgotPassword,
  createPasswordResetSession,
  completePasswordReset,
  checkPasswordResetSession,
} = require("../controllers/passwordResetControllers.js");

const router = express.Router();

router.post("/forgot-password", forgotPassword);

router.post("/password-reset/session", createPasswordResetSession);

router.post("/reset-password", completePasswordReset);

router.get("/password-reset/session", checkPasswordResetSession);

module.exports = router;
