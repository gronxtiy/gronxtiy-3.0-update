// server/utils/mediaUploadService.js

const crypto = require("crypto");

const {
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { r2, bucketName } = require("../r2");

// Maximum video size: 1 GB
const MAX_VIDEO_BYTES = Number(
  process.env.MAX_REEL_BYTES || 1024 * 1024 * 1024
);

// Maximum image size: 15 MB
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
]);

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function getExtension(contentType) {
  const extensions = {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/webm": ".webm",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };

  return extensions[contentType];
}

// ==========================================
// CREATE A PRESIGNED R2 UPLOAD URL
// ==========================================
async function createUploadUrl({
  userId,
  mediaType,
  contentType,
  size,
}) {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  // Supports "reel" or "video" for videos, and "image" for images.
  const isVideo = ["reel", "video"].includes(mediaType);
  const isImage = mediaType === "image";

  if (!isVideo && !isImage) {
    throw new Error("Media type must be reel, video, or image.");
  }

  const allowed = isVideo
    ? ALLOWED_VIDEO_TYPES
    : ALLOWED_IMAGE_TYPES;

  if (!allowed.has(contentType)) {
    throw new Error("Unsupported media type.");
  }

  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error("A valid file size is required.");
  }

  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;

  if (size > maxBytes) {
    throw new Error(
      isVideo
        ? "Video file size cannot exceed 1 GB."
        : "Image file size cannot exceed 15 MB."
    );
  }

  const uploadId = crypto.randomUUID();

const folder = isVideo
  ? mediaType === "video"
    ? "incoming/videos"
    : "incoming/reels"
  : "incoming/images";

const key = `${folder}/${userId}/${uploadId}${getExtension(
  contentType
)}`;



const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(r2, command, {
    expiresIn: 600,
  });

  return {
    uploadId,
    key,
    uploadUrl,
    expiresInSeconds: 600,
    maxBytes,
    contentType,
  };
}

// ==========================================
// VERIFY THE OBJECT UPLOADED TO R2
// ==========================================
async function verifyUploadedObject({
  key,
  userId,
  expectedSize,
}) {
  if (!key || !userId || typeof key !== "string") {
    throw new Error("Upload key and user ID are required.");
  }

  // Only allow this user's incoming media folders.
// Only allow this user's incoming media folders.
const videoPrefixes = [
  `incoming/reels/${userId}/`,
  `incoming/videos/${userId}/`,
];

const imagePrefix = `incoming/images/${userId}/`;

const isVideoKey = videoPrefixes.some((prefix) =>
  key.startsWith(prefix)
);

const isImageKey = key.startsWith(imagePrefix);





if (!isVideoKey && !isImageKey) {
    throw new Error("Invalid upload key or file ownership.");
  }

  const head = await r2.send(
    new HeadObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );

  const size = head.ContentLength;
  const contentType = head.ContentType || "";

  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error("Uploaded file size is invalid.");
  }

  if (
    expectedSize !== undefined &&
    expectedSize !== null &&
    Number(expectedSize) !== size
  ) {
    throw new Error("Uploaded file size does not match.");
  }

  // Validate actual object type and size.
  if (isVideoKey) {
    if (!ALLOWED_VIDEO_TYPES.has(contentType)) {
      throw new Error("Uploaded video type is not supported.");
    }

    if (size > MAX_VIDEO_BYTES) {
      throw new Error("Uploaded video cannot exceed 1 GB.");
    }
  } else {
    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      throw new Error("Uploaded image type is not supported.");
    }

    if (size > MAX_IMAGE_BYTES) {
      throw new Error("Uploaded image cannot exceed 15 MB.");
    }
  }

  return {
    key,
    size,
    contentType,
    mediaType: isVideoKey ? "video" : "image",
  };
}

// ==========================================
// DELETE AN R2 OBJECT
// ==========================================
async function deleteR2Object(key) {
  if (!key || typeof key !== "string") {
    throw new Error("A valid R2 object key is required.");
  }

  await r2.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );
}

module.exports = {
  createUploadUrl,
  verifyUploadedObject,
  deleteR2Object,
};