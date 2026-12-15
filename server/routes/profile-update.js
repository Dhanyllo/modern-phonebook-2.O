const express = require("express");
const upload = require("../middleware/upload");
const profileUpdate = require("../controllers/profileUpdateController.js");

const router = express.Router();

router.patch("/api/update-profile", upload.single("picture"), profileUpdate);

module.exports = router;
