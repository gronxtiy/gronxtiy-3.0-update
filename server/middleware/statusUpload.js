
const multer = require("multer");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const statusUpload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (req, file, cb) => {
      cb(null, `gronxtiy-status-${crypto.randomUUID()}${path.extname(file.originalname)}`);
    },
  }),
  limits: {
    fileSize: 1024 * 1024 * 1024, // 1 GB
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowed =
      file.mimetype.startsWith("image/") ||
      file.mimetype.startsWith("video/");

    cb(allowed ? null : new Error("Only images and videos are allowed"), allowed);
  },
});

module.exports = statusUpload;
