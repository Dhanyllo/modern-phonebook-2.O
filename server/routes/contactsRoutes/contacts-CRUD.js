const express = require("express");
const upload = require("../../middleware/upload");
const {
  createContact,
  updateContact,
  deleteContact,
  deleteMultipleContacts,
  getContactById,
} = require("../../controllers/contactControllers.js");

const router = express.Router();

router.post("/contacts", upload.single("contactImage"), createContact); // Create contact
router.delete("/contacts/bulk-delete", deleteMultipleContacts);
router.put("/contacts/:id", upload.single("contactImage"), updateContact); // Update contact
router.get("/contacts/:id", getContactById); // get single contact
router.delete("/contacts/:id", deleteContact); //delete contact
module.exports = router;
