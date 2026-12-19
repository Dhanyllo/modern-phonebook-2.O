const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

async function processAndSaveImage(
  buffer,
  folderName = "contacts",
  filePrefix = "contact",
) {
  const relativeFolder = `/uploads/${folderName}`;
  const uploadDir = path.join(__dirname, "..", "uploads", folderName);

  // Ensure directories exist
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const uniqueName = `${filePrefix}_${Date.now()}_${Math.round(
    Math.random() * 1e9,
  )}.jpg`;

  const absoluteFilePath = path.join(uploadDir, uniqueName);

  // Process and save image
  await sharp(buffer)
    .resize(600)
    .jpeg({ quality: 85 })
    .toFile(absoluteFilePath);

  return `${relativeFolder}/${uniqueName}`.replace(/\\/g, "/");
}

module.exports = processAndSaveImage;
