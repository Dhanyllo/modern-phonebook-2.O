const express = require("express");
const upload = require("../middleware/upload");
const reportBug = require("../controllers/reportBugController");

const router = express.Router();

router.post("/report-bug", upload.single("attachment"), reportBug);

module.exports = router;
