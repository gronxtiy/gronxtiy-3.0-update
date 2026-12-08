
const { S3Client, HeadBucketCommand } = require("@aws-sdk/client-s3");

const requiredEnv = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
];

const missingEnv = requiredEnv.filter(
  (key) => !process.env[key]
);

if (missingEnv.length > 0) {
  throw new Error(
    `Missing R2 environment variables: ${missingEnv.join(", ")}`
  );
}


const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
});


async function testR2Connection() {
  await r2.send(
    new HeadBucketCommand({
      Bucket: process.env.R2_BUCKET_NAME,
    })
  );

  console.log("Cloudflare R2 connection successful.");
  console.log(`Bucket: ${process.env.R2_BUCKET_NAME}`);
}

module.exports = {
  r2,
  testR2Connection,
  bucketName: process.env.R2_BUCKET_NAME,
};
