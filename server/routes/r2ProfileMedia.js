
const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const uploadToR2 = require("../utils/uploadToR2");

// Replace this import with the actual module paths in your project.
const {
  authMiddleware,
  studentOnly,
  UserModel,
  buildProfileResponse,
} = require("../whatever-path");

router.put(
  "/upload-media",
  authMiddleware,
  studentOnly,
  upload.single("media"),
  async (req, res) => {
    try {
      const { mediaType } = req.body;

      if (!req.file) {
        return res.status(400).json({
          message: "No file uploaded",
        });
      }

      if (!["avatar", "coverImage", "introVideo"].includes(mediaType)) {
        return res.status(400).json({
          message: "Invalid mediaType",
        });
      }

      const user = await UserModel.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      let folder;

      if (mediaType === "avatar") {
        folder = "gronxtiy/profile/avatar";
      } else if (mediaType === "coverImage") {
        folder = "gronxtiy/profile/cover";
      } else {
        folder = "gronxtiy/profile/intro-video";
      }

      const result = await uploadToR2(
        req.file.buffer,
        folder,
        mediaType,
        req.file.mimetype
      );

      // Store the R2 object key, not a public URL.
      // R2 media delivery must be configured separately.
      if (mediaType === "avatar") user.avatar = result.key;
      if (mediaType === "coverImage") user.coverImage = result.key;
      if (mediaType === "introVideo") {
        user.introVideoUrl = result.key;
      }

      await user.save();

      return res.json({
        message: `${mediaType} uploaded successfully to R2`,
        profile: buildProfileResponse(user),
        media: {
          key: result.key,
          contentType: result.contentType,
        },
      });
    } catch (err) {
      console.error("R2 profile media upload error:", err.message);

      return res.status(500).json({
        message: "Failed to upload profile media to R2",
      });
    }
  }
);

module.exports = router;
