const express = require("express");
const contactSupport = require("../controllers/contactSupportController");

const router = express.Router();

router.post("/contact", contactSupport);

module.exports = router;
