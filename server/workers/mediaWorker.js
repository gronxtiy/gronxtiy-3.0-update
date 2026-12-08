require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs/promises");
const fsSync = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { pipeline } = require("stream/promises");

const {
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");

const { r2, bucketName } = require("../r2");
const MediaJob = require("../models/MediaJob");
const Post = require("../models/WorkerPost");
const User = require("../models/WorkerUser");

const sharp = require("sharp");

const {
  compressVideo,
  createThumbnail,
  probeVideo,
} = require("../utils/videoCompressor");

const tempRoot =
  process.env.MEDIA_TEMP_DIR ||
  path.join(os.tmpdir(), "gronxtiy-media");

async function downloadObject(key, destination) {
  const result = await r2.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );

  if (!result.Body) {
    throw new Error("Could not read original R2 object.");
  }

  await pipeline(result.Body, fsSync.createWriteStream(destination));

  return destination;
}

function getPublicMediaUrl(key) {
  const baseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/+$/, "");

  if (!baseUrl) {
    throw new Error("R2_PUBLIC_BASE_URL is not configured.");
  }

  const encodedKey = key
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");

  return `${baseUrl}/${encodedKey}`;
}

async function uploadFile(key, filePath, contentType) {
  await new Upload({
    client: r2,
    params: {
      Bucket: bucketName,
      Key: key,
      Body: fsSync.createReadStream(filePath),
      ContentType: contentType,
    },
    partSize: 8 * 1024 * 1024,
    queueSize: 2,
    leavePartsOnError: false,
  }).done();

  return key;
}

async function processJob(job) {
  const workDir = path.join(tempRoot, crypto.randomUUID());

  await fs.mkdir(workDir, { recursive: true });

  const input = path.join(workDir, "original");
  const output = path.join(workDir, "processed.mp4");
  const imageOutput = path.join(workDir, "processed-image.jpg");
  const thumbnail = path.join(workDir, "thumbnail.jpg");

  let outputKey = "";
  let thumbnailKey = "";
  let publishedPostId = null;

  try {
    // 1. Download the original from R2 to temporary disk.
    await downloadObject(job.originalKey, input);

    const isImage =
      job.mediaType === "image" || job.mediaType === "photo";

    const isReel = job.postCategory === "reel";

    let duration = 0;
    let finalContentType;
    let finalOutputPath;

    // 2. Process images and videos separately.
    if (isImage) {
      await sharp(input)
        .rotate()
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({
          quality: 88,
          mozjpeg: true,
        })
        .toFile(imageOutput);

      finalOutputPath = imageOutput;
      finalContentType = "image/jpeg";

      await sharp(imageOutput)
        .resize({
          width: 720,
          height: 720,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: 82 })
        .toFile(thumbnail);
    } else {
      const metadata = await probeVideo(input);

      if (metadata.duration > 90) {
        throw new Error("Videos cannot exceed 90 seconds.");
      }

      const converted = await compressVideo(input, output, {
        publishType: isReel ? "reel" : "post",
        trimStart: job.trimStart,
        trimEnd: job.trimEnd,
        muted: job.videoMuted,
      });

      duration = converted.duration;
      finalOutputPath = output;
      finalContentType = "video/mp4";

      // Keep the selected cover inside the trimmed video range.
const trimStart = Math.max(
  0,
  Number(job.trimStart) || 0
);

const trimEnd =
  job.trimEnd == null
    ? metadata.duration
    : Math.min(
        Number(job.trimEnd),
        metadata.duration
      );

const selectedTime = Number(job.selectedCoverTime);

const thumbnailTime = Math.max(
  trimStart,
  Math.min(
    Number.isFinite(selectedTime) ? selectedTime : trimStart,
    trimEnd - 0.1
  )
);

await createThumbnail(
  input,
  thumbnail,
  Math.max(0, thumbnailTime)
);
    } // <-- this closing brace was missing

    // 3. Upload processed media and thumbnail to final R2 locations.
    const baseKey =
      `processed/${isReel ? "reels" : "posts"}/` +
      `${job.userId}/${job.uploadId}`;

    const extension = isImage ? ".jpg" : ".mp4";

    outputKey = `${baseKey}${extension}`;
    thumbnailKey = `${baseKey}-thumbnail.jpg`;

    await uploadFile(outputKey, finalOutputPath, finalContentType);
    await uploadFile(thumbnailKey, thumbnail, "image/jpeg");

    // 4. Resolve the owner before creating the post.
    const user = await User.findById(job.userId);

    if (!user) {
      throw new Error("The post owner no longer exists.");
    }

    // 5. Avoid publishing the same job twice if a retry occurs.
    let post = await Post.findOne({ mediaJobId: job._id });

    if (!post) {
      post = await Post.create({
        userId: user._id,
        author: user.name || "Student",
        profileImage: user.avatar || "",
        content: job.content || "",
        visibility: job.visibility || "public",
        postType: isImage ? "image" : "video",
        postCategory: job.postCategory || "post",

        imageUrl: isImage ? getPublicMediaUrl(outputKey) : "",
        videoUrl: isImage ? "" : getPublicMediaUrl(outputKey),
        thumbnail: getPublicMediaUrl(thumbnailKey),
        duration: duration ? String(duration) : "",

        r2MediaKey: outputKey,
        r2ThumbnailKey: thumbnailKey,

        sharedToFeed: Boolean(job.sharedToFeed),
        schedule: job.schedule || null,
        mediaJobId: job._id,
      });
    }

    publishedPostId = post._id;

    // 6. Mark the job published before removing the original.
    await MediaJob.findByIdAndUpdate(job._id, {
      $set: {
        status: "published",
        outputKey,
        thumbnailKey,
        duration,
        outputBytes: (await fs.stat(finalOutputPath)).size,
        publishedPostId: post._id,
        error: "",
      },
    });

    // 7. Delete the original only after the published post exists.
    await r2.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: job.originalKey,
      })
    );

    console.log(`Published media job: ${job.uploadId}`);
  } catch (error) {
    console.error(`Media job failed: ${job.uploadId}`, error);

    // Do not delete the original when processing or publishing fails.
    await MediaJob.findByIdAndUpdate(job._id, {
      $set: {
        status: "failed",
        error: String(error.message || error).slice(0, 1000),
      },
      $inc: { attempts: 1 },
    });

    // Remove processed outputs only if no post was published.
    if (!publishedPostId) {
      for (const key of [outputKey, thumbnailKey]) {
        if (!key) continue;

        try {
          await r2.send(
            new DeleteObjectCommand({
              Bucket: bucketName,
              Key: key,
            })
          );
        } catch (cleanupError) {
          console.error("R2 cleanup failed:", cleanupError.message);
        }
      }
    }
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
}

async function startWorker() {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error(
      "MONGO_URI or MONGODB_URI is required by the media worker."
    );
  }

  await mongoose.connect(mongoUri);
  console.log("Media worker connected to MongoDB.");

  await fs.mkdir(tempRoot, { recursive: true });

  // Recover jobs left in "processing" by a crash or restart.
  // Safe only while a single worker instance is running.
  const recovered = await MediaJob.updateMany(
    { status: "processing" },
    { $set: { status: "uploaded" } }
  );
  if (recovered.modifiedCount > 0) {
    console.log(`Recovered ${recovered.modifiedCount} stuck job(s).`);
  }

  console.log("Gronxtiy media worker started.");

  const concurrency = Math.max(
    1,
    Number(process.env.MEDIA_WORKER_CONCURRENCY || 1)
  );








  
  async function claimAndProcess() {








   const job = await MediaJob.findOneAndUpdate(
  {
    status: "uploaded",
  },
  {
    $set: {
      status: "processing",
      error: "",
    },
    $inc: {
      attempts: 1,
    },
  },
  {
    returnDocument: "after",
    sort: { createdAt: 1 },
  }
);







    if (job) {
      await processJob(job);
      return true;
    }

    return false;
  }

  while (true) {
    try {
      const results = await Promise.all(
        Array.from({ length: concurrency }, () => claimAndProcess())
      );

      if (!results.some(Boolean)) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    } catch (error) {
      console.error("Worker polling error:", error);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

startWorker().catch((error) => {
  console.error("Could not start media worker:", error);
  process.exit(1);
});