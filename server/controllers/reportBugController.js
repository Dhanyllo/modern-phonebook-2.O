const db = require("../config/config.js");
const fs = require("fs");
const path = require("path");
const processAndSaveImage = require("../utils/processImage.js");

const reportBug = async (req, res) => {
  let attachment = null;

  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { category, subject, description, steps } = req.body;

    // Validate required fields
    if (!category?.trim() || !subject?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // Process and save optional screenshot
    if (req.file) {
      const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: "Only PNG, JPG and WEBP images are allowed.",
        });
      }

      attachment = await processAndSaveImage(
        req.file.buffer,
        "bug-reports",
        "bug",
      );
    }

    // Insert bug report into database
    await db.query(
      `INSERT INTO bug_reports
       (user_id, category, subject, description, steps, attachment)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        category.trim(),
        subject.trim(),
        description.trim(),
        steps?.trim() || null,
        attachment,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Your bug report has been submitted successfully.",
    });
  } catch (error) {
    console.error("Report bug error:", error);

    // Remove saved screenshot if database insertion fails
    if (attachment) {
      const absoluteFilePath = path.join(
        __dirname,
        "..",
        attachment.replace(/^\/+/, ""),
      );

      fs.unlink(absoluteFilePath, (unlinkError) => {
        if (unlinkError) {
          console.error("Failed to remove uploaded screenshot:", unlinkError);
        }
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to submit your bug report. Please try again.",
    });
  }
};

module.exports = reportBug;
