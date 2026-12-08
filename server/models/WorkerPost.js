const mongoose = require("mongoose");

const WorkerPostSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    author: {
      type: String,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    content: {
      type: String,
      default: "",
    },

    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },

    postType: {
      type: String,
      enum: ["text", "image", "video"],
      default: "text",
    },

    postCategory: {
      type: String,
      enum: ["post", "reel"],
      default: "post",
    },

    imageUrl: {
      type: String,
      default: "",
    },

    videoUrl: {
      type: String,
      default: "",
    },

    thumbnail: {
      type: String,
      default: "",
    },

    duration: {
      type: String,
      default: "",
    },

    cloudinaryPublicId: {
      type: String,
      default: "",
    },

    cloudinaryResourceType: {
      type: String,
      enum: ["image", "video", ""],
      default: "",
    },

    schedule: {
      type: Date,
      default: null,
    },

    // Cloudflare R2 media keys
    r2MediaKey: {
      type: String,
      default: "",
    },

    r2ThumbnailKey: {
      type: String,
      default: "",
    },

    r2CoverKey: {
      type: String,
      default: "",
    },

    sharedToFeed: {
      type: Boolean,
      default: false,
    },

    mediaJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MediaJob",
      default: null,
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    comments: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    tags: {
      type: [String],
      default: [],
      index: true,
    },
  },
  {
    collection: "posts",
    timestamps: true,
    strict: false,
  }
);

// Use the existing posts collection.
// Do not create a separate collection for worker posts.
module.exports =
  mongoose.models.WorkerPost ||
  mongoose.model("WorkerPost", WorkerPostSchema, "posts");
