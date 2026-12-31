const db = require("../config/config.js");
const processAndSaveImage = require("../utils/processImage.js");
const path = require("path");
const fs = require("fs");

//Create contact
const createContact = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    const userId = req.user?.id;

    // Validate authenticated user
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    let {
      first_name,
      other_names,
      phone_number,
      email,
      home_address,
      twitter,
      instagram,
      facebook,
      whatsapp,
      linkedin,
    } = req.body;

    // Validate required string fields
    const requiredFields = {
      first_name,
      other_names,
      phone_number,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          success: false,
          message: `${field.replace("_", " ")} is required and must be valid text.`,
        });
      }
    }

    // Validate optional string fields
    const optionalFields = {
      email,
      home_address,
      twitter,
      instagram,
      facebook,
      whatsapp,
      linkedin,
    };

    for (const [field, value] of Object.entries(optionalFields)) {
      if (value !== undefined && value !== null && typeof value !== "string") {
        return res.status(400).json({
          success: false,
          message: `${field.replace("_", " ")} must be valid text.`,
        });
      }
    }

    // Normalize and trim names
    const normalizeName = (name) =>
      name
        .trim()
        .toLowerCase()
        .replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());

    first_name = normalizeName(first_name);
    other_names = normalizeName(other_names);

    // Normalize optional fields
    email = email?.trim() || null;
    home_address = home_address?.trim() || null;

    twitter = twitter?.trim() || null;
    instagram = instagram?.trim() || null;
    facebook = facebook?.trim() || null;
    whatsapp = whatsapp?.trim() || null;
    linkedin = linkedin?.trim() || null;

    // Validate email
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Validate phone number (international E.164 format)
    if (!/^\+[1-9]\d{7,14}$/.test(phone_number.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid international phone number.",
      });
    }

    phone_number = phone_number.trim();

    // Validate social media URLs
    const socialHandles = {
      twitter,
      instagram,
      facebook,
      whatsapp,
      linkedin,
    };

    for (const [platform, value] of Object.entries(socialHandles)) {
      if (value) {
        try {
          const url = new URL(value);

          if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Invalid protocol");
          }
        } catch {
          return res.status(400).json({
            success: false,
            message: `Please provide a valid ${platform} URL.`,
          });
        }
      }
    }

    // Validate occupations
    let occupations = req.body.occupations ?? req.body["occupations[]"] ?? [];

    if (!Array.isArray(occupations)) {
      occupations = [occupations];
    }

    if (
      !occupations.every(
        (occupation) =>
          typeof occupation === "string" && occupation.trim().length > 0,
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Occupations must contain valid text values.",
      });
    }

    occupations = [
      ...new Set(occupations.map((occupation) => occupation.trim())),
    ];

    // Validate uploaded image
    if (req.file) {
      const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: "Only JPG, PNG, and WEBP images are allowed.",
        });
      }

      if (req.file.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          success: false,
          message: "Image size must not exceed 5MB.",
        });
      }
    }

    // Process image after validation
    let image_url = null;

    if (req.file) {
      image_url = await processAndSaveImage(req.file.buffer);
    }

    // Acquire database connection
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // Insert contact
    const [contactResult] = await connection.query(
      `INSERT INTO contact_profiles
    (first_name, other_names, phone_number, email, home_address, image_url, user_id)
   VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        first_name,
        other_names,
        phone_number,
        email,
        home_address,
        image_url,
        userId,
      ],
    );

    const contactId = contactResult.insertId;

    // Insert media handles
    await connection.query(
      `INSERT INTO media_handles (
        twitter, instagram, facebook, whatsapp, linkedin, contact_id, user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [twitter, instagram, facebook, whatsapp, linkedin, contactId, userId],
    );

    // Insert occupations
    for (const occupation of occupations) {
      await connection.query(
        `INSERT INTO occupations
          (occupation, contact_id, user_id)
         VALUES (?, ?, ?)`,
        [occupation, contactId, userId],
      );
    }

    // Commit transaction
    await connection.commit();
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Contact created successfully.",
      contactId,
    });
  } catch (err) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error("Create contact error:", err);

    return res.status(500).json({
      success: false,
      message: "Server error during contact creation.",
    });
  } finally {
    connection?.release();
  }
};

// Update contact
const updateContact = async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    const { id } = req.params;
    const userId = req.user?.id;

    // -----------------------------------------
    // AUTHENTICATION VALIDATION
    // -----------------------------------------

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // -----------------------------------------
    // CONTACT ID VALIDATION
    // -----------------------------------------

    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact ID",
      });
    }

    // -----------------------------------------
    // REQUEST BODY
    // -----------------------------------------

    const {
      first_name,
      other_names,
      phone_number,
      email,
      home_address,
      twitter,
      instagram,
      facebook,
      whatsapp,
      linkedin,
    } = req.body;

    // -----------------------------------------
    // REQUIRED FIELD VALIDATION
    // -----------------------------------------

    const requiredFields = {
      first_name,
      other_names,
      phone_number,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          success: false,
          message: `${field.replace("_", " ")} is required`,
        });
      }
    }

    // -----------------------------------------
    // NAME NORMALIZATION
    // -----------------------------------------

    const normalizeName = (name) =>
      name
        .trim()
        .toLowerCase()
        .replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());

    const normalizedFirstName = normalizeName(first_name);
    const normalizedOtherNames = normalizeName(other_names);

    // -----------------------------------------
    // OPTIONAL STRING FIELD VALIDATION
    // -----------------------------------------

    const optionalFields = {
      email,
      home_address,
      twitter,
      instagram,
      facebook,
      whatsapp,
      linkedin,
    };

    for (const [field, value] of Object.entries(optionalFields)) {
      if (value !== undefined && value !== null && typeof value !== "string") {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field.replace("_", " ")} format`,
        });
      }
    }

    // -----------------------------------------
    // FIELD NORMALIZATION
    // -----------------------------------------

    const normalizedPhone = phone_number.trim();

    const normalizedEmail = email?.trim() || null;
    const normalizedAddress = home_address?.trim() || null;

    const normalizedTwitter = twitter?.trim() || null;
    const normalizedInstagram = instagram?.trim() || null;
    const normalizedFacebook = facebook?.trim() || null;
    const normalizedWhatsapp = whatsapp?.trim() || null;
    const normalizedLinkedin = linkedin?.trim() || null;

    // -----------------------------------------
    // EMAIL VALIDATION
    // -----------------------------------------

    if (
      normalizedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    // -----------------------------------------
    // PHONE NUMBER VALIDATION
    // -----------------------------------------

    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number",
      });
    }

    // -----------------------------------------
    // SOCIAL MEDIA URL VALIDATION
    // -----------------------------------------

    const socialLinks = {
      twitter: normalizedTwitter,
      instagram: normalizedInstagram,
      facebook: normalizedFacebook,
      whatsapp: normalizedWhatsapp,
      linkedin: normalizedLinkedin,
    };

    for (const [platform, value] of Object.entries(socialLinks)) {
      if (value) {
        try {
          const url = new URL(value);

          if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Invalid protocol");
          }
        } catch {
          return res.status(400).json({
            success: false,
            message: `Please provide a valid ${platform} URL`,
          });
        }
      }
    }

    // -----------------------------------------
    // OCCUPATIONS VALIDATION
    // -----------------------------------------

    let occupations = req.body.occupations ?? req.body["occupations[]"] ?? [];

    if (!Array.isArray(occupations)) {
      occupations = [occupations];
    }

    if (
      occupations.some(
        (occupation) => typeof occupation !== "string" || !occupation.trim(),
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid occupation provided",
      });
    }

    occupations = [
      ...new Set(occupations.map((occupation) => occupation.trim())),
    ];

    // -----------------------------------------
    // IMAGE VALIDATION
    // -----------------------------------------

    if (req.file) {
      const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: "Only JPEG, PNG and WebP images are allowed",
        });
      }

      if (req.file.size > 5 * 1024 * 1024) {
        return res.status(400).json({
          success: false,
          message: "Image size must not exceed 5MB",
        });
      }
    }

    // -----------------------------------------
    // DATABASE TRANSACTION
    // -----------------------------------------

    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // Check contact ownership and retrieve old image
    const [existing] = await connection.query(
      `SELECT image_url
       FROM contact_profiles
       WHERE id = ? AND user_id = ?`,
      [id, userId],
    );

    if (existing.length === 0) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    const oldImageUrl = existing[0].image_url;

    // Process a new image only after confirming ownership
    let newImageUrl = null;

    if (req.file) {
      newImageUrl = await processAndSaveImage(req.file.buffer);
    }

    const finalImageUrl = newImageUrl || oldImageUrl;

    // -----------------------------------------
    // UPDATE CONTACT PROFILE
    // -----------------------------------------

    await connection.query(
      `UPDATE contact_profiles
       SET first_name = ?,
           other_names = ?,
           phone_number = ?,
           email = ?,
           home_address = ?,
           image_url = ?
       WHERE id = ? AND user_id = ?`,
      [
        normalizedFirstName,
        normalizedOtherNames,
        normalizedPhone,
        normalizedEmail,
        normalizedAddress,
        finalImageUrl,
        id,
        userId,
      ],
    );

    // -----------------------------------------
    // UPDATE MEDIA HANDLES
    // -----------------------------------------

    await connection.query(
      `UPDATE media_handles
       SET twitter = ?,
           instagram = ?,
           facebook = ?,
           whatsapp = ?,
           linkedin = ?
       WHERE contact_id = ? AND user_id = ?`,
      [
        normalizedTwitter,
        normalizedInstagram,
        normalizedFacebook,
        normalizedWhatsapp,
        normalizedLinkedin,
        id,
        userId,
      ],
    );

    // -----------------------------------------
    // REFRESH OCCUPATIONS
    // -----------------------------------------

    await connection.query(
      `DELETE FROM occupations
       WHERE contact_id = ? AND user_id = ?`,
      [id, userId],
    );

    if (occupations.length > 0) {
      for (const occupation of occupations) {
        await connection.query(
          `INSERT INTO occupations
           (occupation, contact_id, user_id)
           VALUES (?, ?, ?)`,
          [occupation, id, userId],
        );
      }
    }

    // -----------------------------------------
    // COMMIT TRANSACTION
    // -----------------------------------------

    await connection.commit();
    transactionStarted = false;

    // -----------------------------------------
    // DELETE OLD IMAGE AFTER COMMIT
    // -----------------------------------------

    if (newImageUrl && oldImageUrl) {
      const oldImagePath = path.join(
        __dirname,
        "..",
        oldImageUrl.replace(/^\//, ""),
      );

      fs.unlink(oldImagePath, (err) => {
        if (err) {
          console.warn("Could not delete old image:", err);
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact updated successfully",
    });
  } catch (err) {
    if (connection && transactionStarted) {
      await connection.rollback();
      transactionStarted = false;
    }

    console.error("Update contact error:", err);

    return res.status(500).json({
      success: false,
      message: "Server error during contact update",
    });
  } finally {
    connection?.release();
  }
};

//Delete Contact
const deleteContact = async (req, res) => {
  const connection = await db.getConnection();
  try {
    const { id } = req.params;
    const userId = req.user.id; // comes from verifyJWT middleware

    await connection.beginTransaction();

    // Ensure contact belongs to the logged-in user
    const [existing] = await connection.query(
      "SELECT id FROM contact_profiles WHERE id = ? AND user_id = ?",
      [id, userId],
    );

    if (existing.length === 0) {
      await connection.rollback();
      return res.status(403).json({
        success: false,
        message: "Unauthorized to delete this contact",
      });
    }

    // Delete the contact (cascade will handle related tables)
    await connection.query(
      "DELETE FROM contact_profiles WHERE id = ? AND user_id = ?",
      [id, userId],
    );

    await connection.commit();

    res.json({
      success: true,
      message: "Contact deleted successfully",
    });
  } catch (err) {
    await connection.rollback();
    console.error("Delete contact error:", err);
    res.status(500).json({
      success: false,
      message: "Server error during contact deletion",
    });
  } finally {
    connection.release();
  }
};

//Delete multiple contacts at a go
const deleteMultipleContacts = async (req, res) => {
  try {
    const { contactIds } = req.body;

    // Validate the supplied IDs
    if (!Array.isArray(contactIds) || contactIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one contact ID.",
      });
    }

    // Ensure IDs are valid positive integers and remove duplicates
    const validIds = [...new Set(contactIds)];

    if (validIds.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
      return res.status(400).json({
        success: false,
        message: "One or more contact IDs are invalid.",
      });
    }

    // Get the authenticated user's ID.
    // Adjust this if your authentication middleware uses another property.
    const userId = req.user.id;

    // Generate the required SQL placeholders
    const placeholders = validIds.map(() => "?").join(", ");

    const query = `
      DELETE FROM contact_profiles
      WHERE user_id = ?
      AND id IN (${placeholders})
    `;

    const [result] = await DatabaseConnection().execute(query, [
      userId,
      ...validIds,
    ]);

    return res.status(200).json({
      success: true,
      message: `${result.affectedRows} contact(s) deleted successfully.`,
      deletedCount: result.affectedRows,
    });
  } catch (error) {
    console.error("Error deleting multiple contacts:", error);

    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the selected contacts.",
    });
  }
};

//Select a specific contact detail
const getContactById = async (req, res) => {
  const parsedId = parseInt(req.params.id);
  if (isNaN(parsedId)) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    // ---------------------------------------
    // 1. FETCH CONTACT + MEDIA HANDLES
    // ---------------------------------------
    const [contactResults] = await db.query(
      `
      SELECT 
        contact_profiles.id,
        contact_profiles.first_name,
        contact_profiles.other_names,
        contact_profiles.phone_number,
        contact_profiles.email,
        contact_profiles.home_address,
        contact_profiles.image_url,
        contact_profiles.favourite_status,
        media_handles.twitter,
        media_handles.instagram,
        media_handles.facebook,
        media_handles.whatsapp,
        media_handles.linkedin
      FROM contact_profiles
      LEFT JOIN media_handles 
        ON contact_profiles.id = media_handles.contact_id
      WHERE contact_profiles.id = ?
      `,
      [parsedId],
    );

    if (!contactResults.length) {
      return res.status(404).json({ message: "Contact not found" });
    }

    const contact = contactResults[0];

    // ---------------------------------------
    // 2. FETCH OCCUPATIONS (ARRAY OF ROWS)
    // ---------------------------------------
    const [occupationResults] = await db.query(
      `
      SELECT occupation
      FROM occupations
      WHERE contact_id = ?
      `,
      [parsedId],
    );

    const occupations = occupationResults.map((row) => row.occupation);

    // ---------------------------------------
    // 3. RETURN COMBINED OUTPUT
    // ---------------------------------------

    res.status(200).json({
      ...contact,
      occupations,
    });
  } catch (err) {
    console.error("Database query error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
module.exports = {
  createContact,
  updateContact,
  deleteContact,
  deleteMultipleContacts,
  getContactById,
};
