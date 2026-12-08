
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const crypto = require("crypto");
const path = require("path");
const { r2, bucketName } = require("../r2");

const ALLOWED_TYPES = {
  avatar: ["image/jpeg", "image/png", "image/webp"],
  coverImage: ["image/jpeg", "image/png", "image/webp"],
  introVideo: ["video/mp4", "video/webm", "video/quicktime"],
    jobImage: ["image/jpeg", "image/png", "image/webp"],


  // Student posts
  post: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
    "video/quicktime",
  ],

  // Reels
  reel: [
    "video/mp4",
    "video/webm",
    "video/quicktime",
  ],

  // Stories / status
  status: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
    "video/quicktime",
  ],

  // Chat attachments
  chat: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
    "video/quicktime",
  ],
};

const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};

async function uploadToR2(buffer, folder, mediaType, mimetype) {


if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
  console.error("R2 upload debug:", {
    isBuffer: Buffer.isBuffer(buffer),
    bufferType: typeof buffer,
    bufferLength: Buffer.isBuffer(buffer) ? buffer.length : null,
  });

















    throw new Error("A valid, non-empty media buffer is required.");
  }

  const allowedTypes = ALLOWED_TYPES[mediaType];

  if (!allowedTypes || !allowedTypes.includes(mimetype)) {
    throw new Error(
      `Unsupported media type "${mimetype}" for "${mediaType}".`
    );
  }

  const safeFolder = String(folder || "")
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .join("/");

  if (!safeFolder) {
    throw new Error("A valid R2 folder is required.");
  }

  const extension = EXTENSIONS[mimetype];

  if (!extension) {
    throw new Error("Unsupported file extension.");
  }

  const key = `${safeFolder}/${crypto.randomUUID()}${extension}`;

  await r2.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
    })
  );

  // This is the object key, not a public URL.
  return {
    key,
    contentType: mimetype,
    mediaType,
    size: buffer.length,
  };
}

module.exports = uploadToR2;