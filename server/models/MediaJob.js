
const mongoose = require("mongoose");

const MediaJobSchema = new mongoose.Schema(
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
      unique: true,
    },

    originalKey: {
      type: String,
      required: true,
    },

    // "reel" is retained for compatibility with the existing upload service.
    // New code should use "video" or "image" for the actual media type.
    mediaType: {
  type: String,
  enum: ["image", "video", "reel"],
  required: true,
},

    // Distinguishes a normal post from a reel.
    postCategory: {
      type: String,
      enum: ["post", "reel"],
      default: "reel",
      index: true,
    },

    content: {
      type: String,
      default: "",
      maxlength: 5000,
    },

    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
      index: true,
    },

    sharedToFeed: {
      type: Boolean,
      default: false,
    },

    schedule: {
      type: Date,
      default: null,
    },

    // Optional editing settings submitted by StudentPost.jsx.
    trimStart: {
      type: Number,
      default: 0,
      min: 0,
    },

    trimEnd: {
      type: Number,
      default: null,
      min: 0,
    },

    selectedCoverTime: {
      type: Number,
      default: 1,
      min: 0,
    },

    videoMuted: {
      type: Boolean,
      default: false,
    },

    // Processing and output details.
    status: {
      type: String,
      enum: [
        "uploaded",
        "processing",
        "completed",
        "published",
        "failed",
      ],
      default: "uploaded",
      index: true,
    },

    outputKey: {
      type: String,
      default: "",
    },

    thumbnailKey: {
      type: String,
      default: "",
    },

    coverKey: {
      type: String,
      default: "",
    },

    duration: {
      type: Number,
      default: 0,
    },

    outputBytes: {
      type: Number,
      default: 0,
    },

    // Reference to the Post document created after successful processing.
    publishedPostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      default: null,
      index: true,
    },

    error: {
      type: String,
      default: "",
    },

    attempts: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

MediaJobSchema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model("MediaJob", MediaJobSchema);
