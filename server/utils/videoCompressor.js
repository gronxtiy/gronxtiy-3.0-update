
const { spawn } = require("child_process");
const fs = require("fs/promises");

const ffmpegStatic = require("ffmpeg-static");
const ffprobeStatic = require("ffprobe-static");

const FFMPEG_PATH = process.env.FFMPEG_PATH || ffmpegStatic;
const FFPROBE_PATH = process.env.FFPROBE_PATH || ffprobeStatic.path;


console.log("Using FFmpeg:", FFMPEG_PATH);
console.log("Using FFprobe:", FFPROBE_PATH);

const MAX_VIDEO_SECONDS = Number(process.env.MAX_REEL_SECONDS || 90);
const MAX_VIDEO_DIMENSION = 1920;

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      reject(
        new Error(
          `${command} could not start. Check that it is installed and on PATH. ${error.message}`
        )
      );
    });

    child.on("close", (code) => {
      if (code !== 0) {
        return reject(
          new Error(`${command} failed: ${stderr.slice(-4000)}`)
        );
      }

      resolve({ stdout, stderr });
    });
  });
}

async function probeVideo(inputPath) {
  const { stdout } = await run(FFPROBE_PATH, [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_type,width,height",
    "-of",
    "json",
    inputPath,
  ]);

  const data = JSON.parse(stdout);
  const duration = Number(data.format?.duration || 0);
  const videoStream = (data.streams || []).find(
    (stream) => stream.codec_type === "video"
  );

  if (
    !videoStream ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !videoStream.width ||
    !videoStream.height
  ) {
    throw new Error("The uploaded file is not a valid video.");
  }

  if (duration > MAX_VIDEO_SECONDS) {
    throw new Error(
      `Video duration cannot exceed ${MAX_VIDEO_SECONDS} seconds.`
    );
  }

  return {
    duration: Number(duration.toFixed(2)),
    width: Number(videoStream.width),
    height: Number(videoStream.height),
  };
}

async function compressVideo(inputPath, outputPath, options = {}) {
  const metadata = await probeVideo(inputPath);

  const trimStart = Math.max(0, Number(options.trimStart) || 0);

  const requestedEnd =
    options.trimEnd === undefined ||
    options.trimEnd === null ||
    options.trimEnd === ""
      ? metadata.duration
      : Number(options.trimEnd);

  if (!Number.isFinite(requestedEnd) || requestedEnd <= trimStart) {
    throw new Error("Invalid video trim range.");
  }

  const trimEnd = Math.min(requestedEnd, metadata.duration);

if (
  trimStart >= metadata.duration ||
  trimEnd <= trimStart
) {
  throw new Error("Invalid video trim range.");
}

const outputDuration = trimEnd - trimStart;

if (outputDuration <= 0 || outputDuration > MAX_VIDEO_SECONDS) {
  throw new Error(
    `The selected video must be between 0 and ${MAX_VIDEO_SECONDS} seconds.`
  );
}

  if (outputDuration <= 0 || outputDuration > MAX_VIDEO_SECONDS) {
    throw new Error(
      `The selected video must be between 0 and ${MAX_VIDEO_SECONDS} seconds.`
    );
  }

  const isReel = options.publishType === "reel";
  const isMuted = options.muted === true;

  // Reels use a vertical 1080 x 1920 frame.
  // Posts retain their aspect ratio and fit within 1920 x 1920.
  const filter = isReel
    ? [
        "scale=1080:1920:force_original_aspect_ratio=decrease:force_divisible_by=2",
        "pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=black",
        "setsar=1",
      ].join(",")
    : [
        `scale=${MAX_VIDEO_DIMENSION}:${MAX_VIDEO_DIMENSION}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
        "setsar=1",
      ].join(",");

  const args = [
    "-hide_banner",
    "-y",
    "-i",
    inputPath,
    "-ss",
    String(trimStart),
    "-t",
    String(outputDuration),
    "-map",
    "0:v:0",
  ];

  if (!isMuted) {
    args.push("-map", "0:a:0?");
  }

  args.push(
    "-vf",
    filter,
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "22",
    "-maxrate",
    "6M",
    "-bufsize",
    "12M",
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30"
  );

  if (isMuted) {
    args.push("-an");
  } else {
    args.push("-c:a", "aac", "-b:a", "128k", "-ac", "2");
  }

  args.push("-movflags", "+faststart", outputPath);

await run(FFMPEG_PATH, args);
  const stats = await fs.stat(outputPath);

  if (!stats.size) {
    throw new Error("Video compression produced an empty file.");
  }

  return {
    ...metadata,
    duration: Number(outputDuration.toFixed(2)),
    outputPath,
    outputBytes: stats.size,
    contentType: "video/mp4",
  };
}

async function createThumbnail(inputPath, thumbnailPath, time = 1) {
  const seconds = Math.max(0, Number(time) || 0);

  await run(FFMPEG_PATH, [
    "-hide_banner",
    "-y",
    "-ss",
    String(seconds),
    "-i",
    inputPath,
    "-frames:v",
    "1",
    "-vf",
    "scale=720:1280:force_original_aspect_ratio=decrease",
    "-q:v",
    "3",
    thumbnailPath,
  ]);

  const stats = await fs.stat(thumbnailPath);

  if (!stats.size) {
    throw new Error("Could not create the video thumbnail.");
  }

  return thumbnailPath;
}

module.exports = {
  probeVideo,
  compressVideo,
  createThumbnail,
};
