
const crypto = require("crypto");

const {
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { r2, bucketName } = require("../r2");

// ================= CONFIGURATION =================

const PUBLIC_BASE_URL = (process.env.R2_PUBLIC_BASE_URL || "")
  .trim()
  .replace(/\/+$/, "");

const CHAT_IMAGE_MAX_BYTES = 100 * 1024 * 1024;
const CHAT_VIDEO_MAX_BYTES = 500 * 1024 * 1024;

// Default 50 MB. Change through CHAT_AUDIO_MAX_MB in environment variables.
const CHAT_AUDIO_MAX_BYTES =
  Number(process.env.CHAT_AUDIO_MAX_MB || 50) * 1024 * 1024;


  // Default 50 MB. Change through CHAT_DOCUMENT_MAX_MB.
const CHAT_DOCUMENT_MAX_BYTES =
  Number(process.env.CHAT_DOCUMENT_MAX_MB || 50) * 1024 * 1024;

// ================= ALLOWED MEDIA TYPES =================

const ALLOWED_TYPES = [
  // Images
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",

  // Videos
  "video/mp4",
  "video/webm",
  "video/quicktime",

  // Audio and voice recordings
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/wav",
  "audio/x-wav",
  "audio/3gpp",

  // Documents
  "application/pdf",
];

// ================= PUBLIC MEDIA URL =================

function createChatPublicUrl(key) {
  if (!PUBLIC_BASE_URL) {
    throw new Error("R2_PUBLIC_BASE_URL is not configured");
  }

  return `${PUBLIC_BASE_URL}/${key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

// ================= CREATE MEDIA KEY =================

function createChatMediaKey(userId, contentType) {
  const extensions = {
    // Images
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",

    // Videos
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",

    // Audio
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mp4": ".m4a",
    "audio/aac": ".aac",
    "audio/ogg": ".ogg",
    "audio/webm": ".webm",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/3gpp": ".3gp",

        // Documents
    "application/pdf": ".pdf",
  };

  if (!ALLOWED_TYPES.includes(contentType)) {
    throw new Error("Unsupported chat media type");
  }

  return `gronxtiy/chat-media/${String(userId)}/${crypto.randomUUID()}${extensions[contentType]}`;
}

// ================= START MULTIPART UPLOAD =================

async function startChatMultipartUpload(key, contentType) {
  const result = await r2.send(
    new CreateMultipartUploadCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: contentType,
    })
  );

  if (!result.UploadId) {
    throw new Error("Could not start chat media upload");
  }

  return result.UploadId;
}

// ================= CREATE PART URL =================

async function createChatPartUrl(key, uploadId, partNumber) {
  if (
    !Number.isInteger(partNumber) ||
    partNumber < 1 ||
    partNumber > 10000
  ) {
    throw new Error("Invalid multipart part number");
  }

  return getSignedUrl(
    r2,
    new UploadPartCommand({
      Bucket: bucketName,
      Key: key,
      UploadId: uploadId,
      PartNumber: partNumber,
    }),
    {
      expiresIn: 900,
    }
  );
}

// ================= COMPLETE MULTIPART UPLOAD =================

async function completeChatMultipartUpload(key, uploadId, parts) {
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error("Upload parts are required");
  }

  const sortedParts = [...parts].sort(
    (a, b) => a.PartNumber - b.PartNumber
  );

  for (let i = 0; i < sortedParts.length; i++) {
    if (
      sortedParts[i].PartNumber !== i + 1 ||
      !sortedParts[i].ETag
    ) {
      throw new Error("Upload parts are incomplete or invalid");
    }
  }

  const result = await r2.send(
    new CompleteMultipartUploadCommand({
      Bucket: bucketName,
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: sortedParts,
      },
    })
  );

  const head = await r2.send(
    new HeadObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );

  return {
    key,
    url: createChatPublicUrl(key),
    size: head.ContentLength || 0,
    contentType: head.ContentType || "",
    etag: head.ETag || "",
    result,
  };
}

// ================= ABORT MULTIPART UPLOAD =================

async function abortChatMultipartUpload(key, uploadId) {
  return r2.send(
    new AbortMultipartUploadCommand({
      Bucket: bucketName,
      Key: key,
      UploadId: uploadId,
    })
  );
}

// ================= DELETE CHAT MEDIA FROM R2 =================

async function deleteChatObject(key) {
  if (!key) return;

  return r2.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );
}

// ================= EXPORT =================

module.exports = {
  CHAT_IMAGE_MAX_BYTES,
  CHAT_VIDEO_MAX_BYTES,
  CHAT_AUDIO_MAX_BYTES,

  ALLOWED_TYPES,

  createChatMediaKey,
  startChatMultipartUpload,
  createChatPartUrl,
  completeChatMultipartUpload,
  abortChatMultipartUpload,
  deleteChatObject,


  CHAT_DOCUMENT_MAX_BYTES,
};
