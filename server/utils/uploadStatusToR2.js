
const { Upload } = require("@aws-sdk/lib-storage");
const { r2, bucketName } = require("../r2");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");

async function uploadStatusToR2(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  const key = `gronxtiy/status/${crypto.randomUUID()}${extension}`;

  await new Upload({
    client: r2,
    params: {
      Bucket: bucketName,
      Key: key,
      Body: fs.createReadStream(file.path),
      ContentType: file.mimetype,
    },
    queueSize: 4,
    partSize: 10 * 1024 * 1024,
    leavePartsOnError: false,
  }).done();

  const baseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/+$/, "");

  return {
    key,
    url: baseUrl
      ? `${baseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`
      : "",
  };
}

module.exports = uploadStatusToR2;
