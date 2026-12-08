
const CourseVideoJob = require("../models/CourseVideoJob");
const { processCourseVideo } = require("../utils/processCourseVideo");
const { deleteR2Object } = require("../utils/courseR2Upload");

let workerRunning = false;
let workerTimer = null;

async function processNextJob(Course) {
  if (workerRunning) return;

  workerRunning = true;

  try {
    const job = await CourseVideoJob.findOneAndUpdate(
      { status: "pending" },
      {
        $set: {
          status: "processing",
          startedAt: new Date(),
          error: "",
        },
        $inc: { attempts: 1 },
      },
      {
        returnDocument: "after",
        sort: { createdAt: 1 },
        runValidators: true,
      }
    );

    if (!job) return;

    const course = await Course.findById(job.courseId);

    if (!course) {
      await deleteR2Object(job.sourceKey).catch(() => {});
      job.status = "failed";
      job.error = "Course not found";
      await job.save();
      return;
    }

    course.videoProcessingStatus = "processing";
    course.videoProcessingError = "";
    await course.save();

    try {
      const result = await processCourseVideo({
        sourceKey: job.sourceKey,
        courseId: course._id.toString(),
      });

      // Save the compressed video's URL and R2 key
      course.videoUrl = result.videoUrl;
      course.r2VideoKey = result.r2VideoKey;
      course.videoProcessingStatus = "ready";
      course.videoProcessingError = "";

      await course.save();

      // Delete original video after compression succeeds
      await deleteR2Object(job.sourceKey);

      course.originalVideoKey = "";
      course.originalVideoUrl = "";
      await course.save();

      job.status = "completed";
      job.completedAt = new Date();
      job.error = "";
      await job.save();

      console.log("Course video processing completed:", course._id);
    } catch (err) {
      console.error("Course video processing failed:", err);

      course.videoProcessingStatus = "failed";
      course.videoProcessingError =
        err.message || "Video processing failed";
      await course.save();

      job.status = "failed";
      job.error = err.message || "Video processing failed";
      await job.save();
    }
  } catch (err) {
    console.error("Course video worker error:", err);
  } finally {
    workerRunning = false;
  }
}

function startCourseVideoWorker({ Course }) {
  if (!Course) {
    throw new Error(
      "Course model must be passed from server.js to the video worker"
    );
  }

  if (workerTimer) return workerTimer;

  console.log("Course video worker started.");

  workerTimer = setInterval(() => {
    processNextJob(Course);
  }, 5000);

  return workerTimer;
}

module.exports = { startCourseVideoWorker };
