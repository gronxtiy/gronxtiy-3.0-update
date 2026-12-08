
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const ffmpegPath = require("ffmpeg-static");
const { Upload } = require("@aws-sdk/lib-storage");
const { GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { r2, bucketName } = require("../r2");
const { createPublicUrl } = require("./courseR2Upload");

const MAX_HEIGHT = Number(process.env.COURSE_VIDEO_MAX_HEIGHT || 1080);
const VIDEO_CODEC = process.env.COURSE_VIDEO_CODEC || "libx264";
const PRESET = process.env.COURSE_VIDEO_PRESET || "medium";
const CRF = Number(process.env.COURSE_VIDEO_CRF || 23);
const AUDIO_BITRATE = process.env.COURSE_VIDEO_AUDIO_BITRATE || "128k";

function runFFmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 12000) stderr = stderr.slice(-12000);
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) return resolve();
      reject(new Error(`FFmpeg failed (${code}): ${stderr.slice(-4000)}`));
    });
  });
}

async function streamToFile(readable, filePath) {
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(filePath);
    readable.pipe(output);
    readable.on("error", reject);
    output.on("error", reject);
    output.on("finish", resolve);
  });
}

async function processCourseVideo({ sourceKey, courseId }) {
  const jobId = crypto.randomUUID();
  const workDir = path.join(os.tmpdir(), `course-${jobId}`);
  const inputPath = path.join(workDir, "original-video");
  const outputPath = path.join(workDir, "compressed.mp4");
  const outputKey = `courses/processed/${courseId}/${jobId}.mp4`;

  await fs.promises.mkdir(workDir, { recursive: true });

  try {
    // Download the original R2 object to temporary disk storage.
    const source = await r2.send(
      new GetObjectCommand({ Bucket: bucketName, Key: sourceKey })
    );

    if (!source.Body) throw new Error("Could not read the original course video");

    await streamToFile(source.Body, inputPath);

    // Scale down only; preserve aspect ratio and avoid upscaling.
    const scaleFilter =
      `scale=w='min(${MAX_HEIGHT}*iw/ih\\,iw)':` +
      `h='min(${MAX_HEIGHT}\\,ih)':force_original_aspect_ratio=decrease`;

    await runFFmpeg([
      "-y",
      "-i", inputPath,
      "-map", "0:v:0",
      "-map", "0:a:0?",
      "-vf", scaleFilter,
      "-c:v", VIDEO_CODEC,
      "-preset", PRESET,
      "-crf", String(CRF),
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", AUDIO_BITRATE,
      "-movflags", "+faststart",
      "-max_muxing_queue_size", "2048",
      outputPath,
    ]);

    const outputStat = await fs.promises.stat(outputPath);
    if (!outputStat.size) throw new Error("FFmpeg produced an empty output file");

    // Upload compressed video to R2 without loading the whole file into RAM.
    const upload = new Upload({
      client: r2,
      params: {
        Bucket: bucketName,
        Key: outputKey,
        Body: fs.createReadStream(outputPath),
        ContentType: "video/mp4",
      },
      partSize: 10 * 1024 * 1024,
      queueSize: 2,
      leavePartsOnError: false,
    });

    await upload.done();

    return {
      videoUrl: createPublicUrl(outputKey),
      r2VideoKey: outputKey,
      outputSize: outputStat.size,
    };
  } catch (error) {
    // Clean up an output object if a partial processing attempt created one.
    try {
      await r2.send(
        new DeleteObjectCommand({ Bucket: bucketName, Key: outputKey })
      );
    } catch (cleanupError) {
      console.error("Course output cleanup error:", cleanupError.message);
    }

    throw error;
  } finally {
    // Always remove temporary local files.
    await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

module.exports = { processCourseVideo };
