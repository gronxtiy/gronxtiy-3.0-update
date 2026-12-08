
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

const MAX_VIDEO_GB = Number(process.env.COURSE_MAX_VIDEO_GB || 1);
const MAX_VIDEO_BYTES = MAX_VIDEO_GB * 1024 * 1024 * 1024;

const MAX_THUMBNAIL_MB = Number(
  process.env.COURSE_MAX_THUMBNAIL_MB || 15
);
const MAX_THUMBNAIL_BYTES = MAX_THUMBNAIL_MB * 1024 * 1024;

const PUBLIC_BASE_URL = (
  process.env.R2_PUBLIC_BASE_URL || ""
).replace(/\/+$/, "");

function createPublicUrl(key) {
  if (!PUBLIC_BASE_URL) {
    throw new Error("R2_PUBLIC_BASE_URL is not configured");
  }

  const encodedKey = key
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  return `${PUBLIC_BASE_URL}/${encodedKey}`;
}

function createCourseKey(userId, type, originalName) {
  const extension = require("path")
    .extname(originalName || "")
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, "")
    .slice(0, 12);

  const uniqueId = crypto.randomUUID();

  return `incoming/courses/${type}/${userId}/${uniqueId}${extension}`;
}

async function createMultipartUpload(key, contentType) {
  const result = await r2.send(
    new CreateMultipartUploadCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: contentType,
    })
  );

  if (!result.UploadId) {
    throw new Error("Could not start the R2 multipart upload");
  }

  return result.UploadId;
}


async function createPartUploadUrl(key, uploadId, partNumber) {
  if (
    !Number.isInteger(partNumber) ||
    partNumber < 1 ||
    partNumber > 10000
  ) {
    throw new Error("Invalid multipart upload part number");
  }

  const command = new UploadPartCommand({
    Bucket: bucketName,
    Key: key,
    UploadId: uploadId,
    PartNumber: partNumber,
  });

  const url = await getSignedUrl(r2, command, {
    expiresIn: 900,
  });

  console.log("Course R2 part URL generated:", {
    bucketConfigured: Boolean(bucketName),
    keyPrefix: key.split("/").slice(0, 3).join("/"),
    partNumber,
    uploadIdPresent: Boolean(uploadId),
    urlHost: new URL(url).host,
  });

  return url;
}


async function completeMultipartUpload(key, uploadId, parts) {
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

  return r2.send(
    new CompleteMultipartUploadCommand({
      Bucket: bucketName,
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: sortedParts,
      },
    })
  );
}

async function abortMultipartUpload(key, uploadId) {
  return r2.send(
    new AbortMultipartUploadCommand({
      Bucket: bucketName,
      Key: key,
      UploadId: uploadId,
    })
  );
}

async function verifyUploadedObject(key) {
  const result = await r2.send(
    new HeadObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );

  return {
    size: result.ContentLength || 0,
    contentType: result.ContentType || "",
    etag: result.ETag || "",
  };
}

async function deleteR2Object(key) {
  if (!key) return;

  return r2.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );
}

module.exports = {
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
};
