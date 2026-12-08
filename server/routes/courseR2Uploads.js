
const express = require("express");
const mongoose = require("mongoose");

const CourseUploadSession = require("../models/CourseUploadSession");

const {
  MAX_VIDEO_BYTES,
  MAX_THUMBNAIL_BYTES,
  createPublicUrl,
  createCourseKey,
  createMultipartUpload,
  createPartUploadUrl,
  completeMultipartUpload,
  abortMultipartUpload,
  verifyUploadedObject,
  deleteR2Object,
} = require("../utils/courseR2Upload");

function registerCourseR2UploadRoutes(app, authMiddleware, studentOnly) {
  const router = express.Router();

  // Start an authenticated course-media upload.
  router.post("/start", async (req, res) => {
    let r2Key;
    let uploadId;

    try {
      const { mediaType, originalName, contentType, expectedSize } = req.body;
      const size = Number(expectedSize);

      if (!["video", "thumbnail"].includes(mediaType)) {
        return res.status(400).json({ message: "Invalid media type" });
      }

      if (
        typeof originalName !== "string" ||
        !originalName.trim() ||
        typeof contentType !== "string"
      ) {
        return res.status(400).json({ message: "File details are required" });
      }

      const validType =
        mediaType === "video"
          ? contentType.startsWith("video/")
          : contentType.startsWith("image/");

      if (!validType) {
        return res.status(400).json({
          message:
            mediaType === "video"
              ? "Please select a video file"
              : "Please select an image file",
        });
      }

      const maxBytes =
        mediaType === "video" ? MAX_VIDEO_BYTES : MAX_THUMBNAIL_BYTES;

      if (!Number.isSafeInteger(size) || size < 1 || size > maxBytes) {
        return res.status(400).json({
          message: `File exceeds the configured ${mediaType} size limit`,
        });
      }

      r2Key = createCourseKey(
        req.user.id,
        mediaType === "video" ? "videos" : "thumbnails",
        originalName
      );

      uploadId = await createMultipartUpload(r2Key, contentType);

      const session = await CourseUploadSession.create({
        userId: req.user.id,
        uploadId,
        r2Key,
        mediaType,
        originalName: originalName.trim().slice(0, 255),
        contentType,
        expectedSize: size,
        status: "uploading",
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      });

      return res.status(201).json({
        message: "Upload session created",
        sessionId: session._id,
        partSize: 10 * 1024 * 1024,
        maxParts: 10000,
      });
    } catch (err) {
      console.error("Course upload start error:", err);

      if (r2Key && uploadId) {
        try {
          await abortMultipartUpload(r2Key, uploadId);
        } catch (cleanupError) {
          console.error("Course upload cleanup error:", cleanupError);
        }
      }

      return res.status(500).json({ message: "Could not start upload" });
    }
  });

  // Create a temporary URL for one part of the current user's upload.
  router.post("/:sessionId/part-url", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const partNumber = Number(req.body.partNumber);

      if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({ message: "Invalid upload session" });
      }

      const session = await CourseUploadSession.findOne({
        _id: sessionId,
        userId: req.user.id,
        status: "uploading",
        expiresAt: { $gt: new Date() },
      });

      if (!session) {
        return res.status(404).json({
          message: "Upload session not found or expired",
        });
      }

      const partSize = 10 * 1024 * 1024;
      const totalParts = Math.ceil(session.expectedSize / partSize);

      if (
        !Number.isInteger(partNumber) ||
        partNumber < 1 ||
        partNumber > totalParts ||
        partNumber > 10000
      ) {
        return res.status(400).json({ message: "Invalid part number" });
      }

      const uploadUrl = await createPartUploadUrl(
        session.r2Key,
        session.uploadId,
        partNumber
      );

      return res.json({ uploadUrl, partNumber });
    } catch (err) {
      console.error("Course part URL error:", err);
      return res.status(500).json({ message: "Could not create upload URL" });
    }
  });

  // Complete multipart upload and verify the actual R2 object size.
  router.post("/:sessionId/complete", async (req, res) => {
    let session;

    try {
      const { sessionId } = req.params;
      const { parts } = req.body;

      if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({ message: "Invalid upload session" });
      }

      session = await CourseUploadSession.findOne({
        _id: sessionId,
        userId: req.user.id,
        status: "uploading",
        expiresAt: { $gt: new Date() },
      });

      if (!session) {
        return res.status(404).json({
          message: "Upload session not found or expired",
        });
      }

      if (!Array.isArray(parts) || parts.length === 0) {
        return res.status(400).json({ message: "Upload parts are required" });
      }

      const partSize = 10 * 1024 * 1024;
      const expectedParts = Math.ceil(session.expectedSize / partSize);

      if (parts.length !== expectedParts) {
        return res.status(400).json({
          message: "The uploaded parts do not match the expected file size",
        });
      }

      await completeMultipartUpload(
        session.r2Key,
        session.uploadId,
        parts
      );

      const uploaded = await verifyUploadedObject(session.r2Key);

      if (
        uploaded.size !== session.expectedSize ||
        uploaded.contentType !== session.contentType
      ) {
        await deleteR2Object(session.r2Key);
        session.status = "failed";
        await session.save();

        return res.status(400).json({
          message: "Uploaded file size or type does not match",
        });
      }

      session.status = "completed";
      await session.save();

      return res.json({
        message: "Upload completed and verified",
        sessionId: session._id,
        mediaType: session.mediaType,
        r2Key: session.r2Key,
        url: createPublicUrl(session.r2Key),
        size: uploaded.size,
        contentType: uploaded.contentType,
      });
    } catch (err) {
      console.error("Course upload completion error:", err);

      if (session) {
        session.status = "failed";
        await session.save().catch(() => {});
      }

      return res.status(500).json({
        message: "Could not complete course upload",
      });
    }
  });

  // Abort an upload that is no longer needed.
  router.post("/:sessionId/abort", async (req, res) => {
    try {
      const { sessionId } = req.params;

      if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({ message: "Invalid upload session" });
      }

      const session = await CourseUploadSession.findOne({
        _id: sessionId,
        userId: req.user.id,
        status: "uploading",
      });

      if (!session) {
        return res.status(404).json({
          message: "Active upload session not found",
        });
      }

      await abortMultipartUpload(session.r2Key, session.uploadId);

      session.status = "aborted";
      await session.save();

      return res.json({ message: "Upload aborted" });
    } catch (err) {
      console.error("Course upload abort error:", err);
      return res.status(500).json({ message: "Could not abort upload" });
    }
  });

  app.use(
    "/api/student/course-uploads",
    authMiddleware,
    studentOnly,
    router
  );
}

module.exports = registerCourseR2UploadRoutes;
