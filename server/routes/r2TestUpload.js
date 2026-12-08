
const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const uploadToR2 = require("../utils/uploadToR2");

router.post("/test-upload", upload.single("media"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "No file uploaded",
      });
    }

    const isVideo = req.file.mimetype.startsWith("video/");
    const mediaType = isVideo ? "introVideo" : "avatar";

    const result = await uploadToR2(
      req.file.buffer,
      isVideo ? "gronxtiy/test/videos" : "gronxtiy/test/images",
      mediaType,
      req.file.mimetype
    );

    return res.status(200).json({
      message: "Cloudflare R2 upload successful",
      key: result.key,
      bucket: process.env.R2_BUCKET_NAME,
      contentType: result.contentType,
    });
  } catch (error) {
    console.error("R2 upload test error:", error.name, error.message);

    return res.status(500).json({
      message: "R2 upload failed",
    });
  }
});

module.exports = router;
