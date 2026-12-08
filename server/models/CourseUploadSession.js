
const mongoose = require("mongoose");

const CourseUploadSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    uploadId: {
      type: String,
      required: true,
    },

    r2Key: {
      type: String,
      required: true,
      unique: true,
    },

    mediaType: {
      type: String,
      enum: ["video", "thumbnail"],
      required: true,
    },

    originalName: {
      type: String,
      required: true,
    },

    contentType: {
      type: String,
      required: true,
    },

    expectedSize: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ["uploading", "completed", "failed", "aborted"],
      default: "uploading",
    },

    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.CourseUploadSession ||
  mongoose.model("CourseUploadSession", CourseUploadSessionSchema);
