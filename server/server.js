const dns = require('dns');
dns.setServers(['1.1.1.1', '8.8.8.8']); // Cloudflare & Google DNS
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
//const nodemailer = require("nodemailer");
const path = require("path");

const upload = require("./middleware/upload");
const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);
const multer = require("multer");




const statusUpload = require("./middleware/statusUpload");
const uploadStatusToR2 = require("./utils/uploadStatusToR2");

const {
  r2,
  testR2Connection,
  bucketName,
} = require("./r2");

const {
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");


const registerCourseR2UploadRoutes = require("./routes/courseR2Uploads");

const recommender = require("./recommender");

const http = require("http");
const { Server } = require("socket.io");



const MediaJob = require("./models/MediaJob");

const {
  createUploadUrl,
  verifyUploadedObject,
} = require("./utils/mediaUploadService");





const CourseUploadSession = require("./models/CourseUploadSession");

const {
  createPublicUrl,
} = require("./utils/courseR2Upload");




const uploadToR2 = require("./utils/uploadToR2");  

require("./workers/mediaWorker");

const {
  CHAT_IMAGE_MAX_BYTES,
  CHAT_VIDEO_MAX_BYTES,
  CHAT_AUDIO_MAX_BYTES,
  CHAT_DOCUMENT_MAX_BYTES,
  ALLOWED_TYPES,
  createChatMediaKey,
  startChatMultipartUpload,
  createChatPartUrl,
  completeChatMultipartUpload,
  abortChatMultipartUpload,
  deleteChatObject,
} = require("./utils/chatR2Multipart");

const INDIA_TIME_ZONE = "Asia/Kolkata";

const app = express();
const server = http.createServer(app);

// ✅ Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const allowedOrigins = [
  // Local development
  "http://localhost:5176",
  "http://localhost:5177",

  // Capacitor Android
  "https://localhost",

  // Main website
  "https://gronxtiy.com",
  "https://www.gronxtiy.com",

  // Admin
  "https://admin.gronxtiy.com",

  // Vercel
 "https://gronxtiy-3-0-update-lyart.vercel.app",



];

app.use(
  cors({
    origin: allowedOrigins,
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  })
);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});



io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join_course_notification_room", (userId) => {
    if (!userId) return;
    socket.join(`course_notify_${String(userId)}`);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});


// ✅ DB connection



mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
  })
  .catch((err) => {
    console.error("❌ MongoDB error:", err.message);
  });
  





  
app.use("/api/r2-test", require("./routes/r2TestUpload"));






function getMediaPublicUrl(key) {
  if (!key) return "";

  if (/^(https?:\/\/|data:)/i.test(key)) {
    return key;
  }

  const baseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (!baseUrl) {
    console.error("R2_PUBLIC_BASE_URL is missing");
    return "";
  }

  return `${baseUrl.replace(/\/$/, "")}/${key.replace(/^\/+/, "")}`;
}




















const sendEmail = async ({ to, subject, html }) => {


  const { data, error } = await resend.emails.send({
    from: "Gronxity <nikhilkota@gronxtiy.com>",
    to: [to],
    subject,
    html,
  });

  if (error) {
    console.error("❌ Resend Error:", error);
    throw new Error(error.message || "Failed to send email");
  }

  console.log("✅ Email sent:", data?.id);

  return data;
};



// ✅ Schema

const UserSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: { type: String, default: "student" },

    otp: String,
    otpExpiry: Date,
    isVerified: { type: Boolean, default: false },
    resetToken: String,
    resetTokenExpiry: Date,

    // profile basics
    headline: { type: String, default: "" },
    location: { type: String, default: "" },
    openTo: { type: String, default: "Open to Work" },
    profileType: { type: String, default: "Student" },
    mainSkills: { type: [String], default: [] },
    noticePeriod: { type: String, default: "Immediate" },
    yearsOfExperience: { type: String, default: "" },
     preferredLocations: { type: [String], default: [] },

    about: { type: String, default: "" },
    careerGoal: { type: String, default: "" },

    avatar: { type: String, default: "" },
    coverImage: { type: String, default: "" },

    introVideoUrl: { type: String, default: "" },
    introVideoDuration: { type: String, default: "" },
    introVideoViews: { type: Number, default: 0 },

    skills: { type: [String], default: [] },
    topSkill: { type: String, default: "" },
    bestArea: { type: String, default: "" },

    experience: [
      {
        id: { type: String, default: "" },
        role: { type: String, default: "" },
        company: { type: String, default: "" },
        period: { type: String, default: "" },
        description: { type: String, default: "" },
        tags: { type: [String], default: [] },
      },
    ],


    projects: [
  {
    id: { type: String, default: "" },
    title: { type: String, default: "" },
    techStack: { type: String, default: "" },
    period: { type: String, default: "" },
    description: { type: String, default: "" },
    link: { type: String, default: "" },
  }
],

    education: [
      {
        id: { type: String, default: "" },
        school: { type: String, default: "" },
        degree: { type: String, default: "" },
        period: { type: String, default: "" },
        grade: { type: String, default: "" },
      },
    ],

    reelsContent: [
  {
    id: { type: String, default: "" },
    title: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    type: { type: String, default: "reel" },
    views: { type: Number, default: 0 },
    duration: { type: String, default: "" },
  },
],


    recruiterProfileViews: [
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
    },
    viewedAt: {
      type: Date,
      default: Date.now,
    },
  },
],
    postsContent: [
      {
        id: { type: String, default: "" },
        title: { type: String, default: "" },
        thumbnail: { type: String, default: "" },
        type: { type: String, default: "post" },
        date: { type: String, default: "" },
      },
    ],




    achievements: [
      {
        id: { type: String, default: "" },
        title: { type: String, default: "" },
        thumbnail: { type: String, default: "" },
        type: { type: String, default: "achievement" },
        date: { type: String, default: "" },
      },
    ],

    savedPosts: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Post",
  },
],



courseProfile: {
  name: { type: String, default: "" },
  about: { type: String, default: "" },

  avatar: { type: String, default: "" },
  avatarPublicId: { type: String, default: "" },

  backgroundImage: { type: String, default: "" },
  backgroundImagePublicId: { type: String, default: "" },

  instagram: { type: String, default: "" },
  linkedin: { type: String, default: "" },
  telegram: { type: String, default: "" },

  customLink1Label: { type: String, default: "" },
  customLink1Url: { type: String, default: "" },

  customLink2Label: { type: String, default: "" },
  customLink2Url: { type: String, default: "" },
},


coursesContent: [
  {
    id: { type: String, default: "" },
    title: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    type: { type: String, default: "course" },
    views: { type: Number, default: 0 },
  },
],


savedCourses: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
  },
],


// Add this field
phoneNumber: {
  type: String,
  default: "",
  trim: true,
}, 






    // social
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    connections: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);
const UserModel = mongoose.model("User", UserSchema);



// ================= SCHEMA =================
const RecruiterSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  company: String,
  phone: { type: String, default: "", trim: true }, // ✅ added
  password: String,
   role: { type: String, default: "recruiter" }, // add this
  otp: String,
  otpExpiry: Date,
  isVerified: { type: Boolean, default: false }
}, { timestamps: true });

const Recruiter = mongoose.model("Recruiter", RecruiterSchema);






const authMiddleware = (req, res, next) => {
  console.log("========== AUTH CHECK ==========");
  console.log("Origin:", req.headers.origin);
  console.log(
    "Authorization header present:",
    Boolean(req.headers.authorization)
  );

  let token = null;

  // 1. Try Bearer token first
  const authHeader = req.headers.authorization || "";

  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
    console.log("Using Bearer token");
  }

  // 2. Existing student/recruiter cookie
  if (!token && req.cookies?.userToken) {
    token = req.cookies.userToken;
    console.log("Using userToken cookie");
  }

  // 3. Admin login cookie
  if (!token && req.cookies?.token) {
    token = req.cookies.token;
    console.log("Using token cookie");
  }

  // 4. No token received
  if (!token) {
    console.log("No token received");

    return res.status(401).json({
      message: "Not authenticated",
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret123"
    );

    console.log("Token verified. Role:", decoded.role);

    req.user = decoded;

    next();
  } catch (err) {
    console.log("JWT verification error:", err.message);

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};




const studentOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "student") {
    return res.status(403).json({
      message: "Only students allowed",
    });
  }
  next();
};

const recruiterOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "recruiter") {
    return res.status(403).json({
      message: "Only recruiters allowed",
    });
  }
  next();
};

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Only admin allowed",
    });
  }
  next();
};


// ==========================================
// CREATE DIRECT R2 UPLOAD URL
// POST /api/student/media/upload-url
// ==========================================
app.post(
  "/api/student/media/upload-url",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const userId = req.user.id || req.user._id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User ID is missing from the login token.",
        });
      }

      const { mediaType, contentType, size } = req.body;

      const result = await createUploadUrl({
        userId: String(userId),
        mediaType,
        contentType,
        size: Number(size),
      });

      return res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      console.error("Create media upload URL error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Could not create upload URL.",
      });
    }
  }
);



// ==========================================
// VERIFY R2 UPLOAD AND CREATE MEDIA JOB
// POST /api/student/media/complete
// ==========================================
app.post(
  "/api/student/media/complete",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const userId = req.user.id || req.user._id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User ID is missing from the login token.",
        });
      }

      const {
        uploadId,
        key,
        expectedSize,
        mediaType,
        content,
        visibility,
        postCategory,
        sharedToFeed,
        schedule,
        trimStart,
        trimEnd,
        selectedCoverTime,
        videoMuted,
      } = req.body;

      if (!uploadId || !key || !mediaType) {
        return res.status(400).json({
          success: false,
          message: "uploadId, key, and mediaType are required.",
        });
      }

      if (!["image", "video"].includes(mediaType)) {
  return res.status(400).json({
    success: false,
    message: "Invalid media type. Expected image or video.",
  });
}

      // Ensure the key belongs to this user and matches the upload ID.
       
// Ensure the key belongs to this user and matches the upload ID.
const filename = key.split("/").pop();

const expectedPrefixes = [
  `incoming/images/${userId}/`,
  `incoming/videos/${userId}/`,
  `incoming/reels/${userId}/`,
];

const validOwnerKey = expectedPrefixes.some((prefix) =>
  key.startsWith(prefix)
);

if (
  !validOwnerKey ||
  !filename ||
  !filename.startsWith(`${uploadId}.`)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid upload key or upload ID.",
  });
}


      // Make completion requests idempotent.
      const existingJob = await MediaJob.findOne({ uploadId });

      if (existingJob) {
        if (
          String(existingJob.userId) !== String(userId) ||
          existingJob.originalKey !== key
        ) {
          return res.status(409).json({
            success: false,
            message: "Upload ID is already in use.",
          });
        }

        return res.status(200).json({
          success: true,
          message: "This upload has already been submitted.",
          jobId: existingJob._id,
          status: existingJob.status,
        });
      }

      // Verify that the file actually exists in R2.
      const verified = await verifyUploadedObject({
        key,
        userId: String(userId),
        expectedSize:
          expectedSize === undefined ? undefined : Number(expectedSize),
      });

      const isImage = verified.mediaType === "image";
const isVideo = verified.mediaType === "video";

if (
  (mediaType === "image" && !isImage) ||
  (mediaType === "video" && !isVideo)
) {
  return res.status(400).json({
    success: false,
    message: "The uploaded file type does not match mediaType.",
  });
}
      const finalCategory = postCategory || (mediaType === "reel" ? "reel" : "post");

      if (!["post", "reel"].includes(finalCategory)) {
        return res.status(400).json({
          success: false,
          message: "Invalid post category.",
        });
      }

      const finalVisibility = visibility || "public";

      if (!["public", "private"].includes(finalVisibility)) {
        return res.status(400).json({
          success: false,
          message: "Invalid visibility.",
        });
      }

      let scheduledDate = null;

      if (schedule) {
        scheduledDate = new Date(schedule);

        if (Number.isNaN(scheduledDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid scheduled date.",
          });
        }
      }

      const job = await MediaJob.create({
        userId,
        uploadId,
        originalKey: key,
        mediaType: verified.mediaType,
        postCategory: finalCategory,
        content: typeof content === "string" ? content.trim() : "",
        visibility: finalVisibility,
        sharedToFeed: Boolean(sharedToFeed),
        schedule: scheduledDate,
        trimStart: Number(trimStart) || 0,
        trimEnd:
          trimEnd === null || trimEnd === undefined || trimEnd === ""
            ? null
            : Number(trimEnd),
        selectedCoverTime: Number(selectedCoverTime) || 1,
        videoMuted: Boolean(videoMuted),
        status: "uploaded",
      });

      return res.status(201).json({
        success: true,
        message: "Upload verified. Media processing has been queued.",
        jobId: job._id,
        status: job.status,
      });
    } catch (error) {
      console.error("Complete media upload error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Could not complete media upload.",
      });
    }
  }
);













registerCourseR2UploadRoutes(app, authMiddleware, studentOnly);














app.get("/api/recruiter/dashboard", authMiddleware, (req, res) => {

  if (req.user.role !== "recruiter")
    return res.status(403).json({ message: "Access denied" });

  res.json({ message: "Recruiter dashboard access granted" });

});


app.get("/api/student/dashboard", authMiddleware, (req, res) => {

  if (req.user.role !== "student")
    return res.status(403).json({ message: "Access denied" });

  res.json({ message: "Student dashboard access granted" });

});



app.get("/", (req, res) => {
  res.send("Server working ✅");
});






// ================= REGISTER =================
app.post("/register", async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // ================= VALIDATION =================
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        message: "All fields required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Passwords do not match",
      });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must contain uppercase, lowercase & special character",
      });
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // ================= CHECK RECRUITER =================
    const recruiterExists = await Recruiter.findOne({
      email: normalizedEmail,
    });

    if (recruiterExists) {
      return res.status(400).json({
        message: "This email already exists as recruiter",
      });
    }

    // ================= CHECK USER =================
    const exists = await UserModel.findOne({
      email: normalizedEmail,
    });

    if (exists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    // ================= HASH PASSWORD =================
    const hash = await bcrypt.hash(password, 10);

    // ================= GENERATE OTP =================
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // ================= CREATE STUDENT =================
    await UserModel.create({
      name,
      email: normalizedEmail,
      password: hash,
      role: "student",
      isVerified: false,
      otp,
      otpExpiry: Date.now() + 5 * 60 * 1000, // 5 minutes
    });

    // ================= SEND OTP USING RESEND =================
    await sendOTPEmail(normalizedEmail, otp);

    return res.json({
      message: "OTP sent successfully",
    });

  } catch (err) {
    console.error("❌ Register Error:", err);

    return res.status(500).json({
      message: "Registration failed",
      error: err.message,
    });
  }
});
















app.post("/api/student/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();

    const user = await UserModel.findOne({
      email: normalizedEmail,
      role: "student",
    });

    if (!user) {
      return res.status(400).json({
        message: "Student not found",
      });
    }

    if (user.otp !== otp) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    if (!user.otpExpiry || user.otpExpiry < Date.now()) {
      return res.status(400).json({
        message: "OTP expired",
      });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;

    await user.save();

    return res.json({
      message: "Student Registered Successfully ✅",
    });

  } catch (err) {
    console.error("❌ Verify OTP Error:", err);

    return res.status(500).json({
      message: err.message,
    });
  }
});



app.post("/api/student/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const user = await UserModel.findOne({
      email: normalizedEmail,
      role: "student",
    });

    if (!user) {
      return res.status(400).json({
        message: "Student not found",
      });
    }

    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    user.otp = otp;

    // OTP valid for 5 minutes
    user.otpExpiry = Date.now() + 5 * 60 * 1000;

    await user.save();

    // Send using Resend
    await sendOTPEmail(user.email, otp);

    return res.json({
      message: "OTP resent successfully",
    });

  } catch (err) {
    console.error("❌ Resend OTP Error:", err);

    return res.status(500).json({
      message: "Failed to resend OTP",
      error: err.message,
    });
  }
});





// ================= EMAIL TRANSPORTER =================
const sendOTPEmail = async (email, otp) => {
  const { data, error } = await resend.emails.send({

    from: "Gronxity <nikhilkota@gronxtiy.com>",

    to: [email],
    subject: "Your Gronxtiy Verification OTP",

    html: `
      <div style="
        font-family: Arial, sans-serif;
        max-width: 600px;
        margin: auto;
        padding: 30px;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
      ">

        <h2>Gronxtiy Email Verification</h2>

        <p>Your verification OTP is:</p>

        <h1 style="
          letter-spacing: 10px;
          font-size: 36px;
        ">
          ${otp}
        </h1>

        <p>
          This OTP is valid for
          <strong>5 minutes</strong>.
        </p>

        <p>
          If you did not request this OTP,
          please ignore this email.
        </p>

      </div>
    `,
  });

  if (error) {
    console.error("❌ Resend Error:", error);
    throw new Error(error.message || "Failed to send OTP email");
  }

  console.log("✅ OTP email sent successfully:", data?.id);

  return data;
};



// =====================================================
// ================= REGISTER + SEND OTP ===============
// =====================================================

// =====================================================
// ================= RECRUITER REGISTER =================
// =====================================================

app.post("/api/recruiter/register", async (req, res) => {
  try {
    const { name, email, company, password } = req.body;

    if (!name || !email || !company || !password) {
      return res.status(400).json({
        message: "All fields required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check student
    const studentExists = await UserModel.findOne({
      email: normalizedEmail,
    });

    if (studentExists) {
      return res.status(400).json({
        message: "This email already exists as student",
      });
    }

    // Check recruiter
    const existing = await Recruiter.findOne({
      email: normalizedEmail,
    });

    if (existing) {
      return res.status(400).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    await Recruiter.create({
      name,
      email: normalizedEmail,
      company,
      password: hashedPassword,
      isVerified: false,
      otp,
      otpExpiry: Date.now() + 5 * 60 * 1000,
    });

    // Send OTP using Resend
    await sendEmail({
      to: normalizedEmail,
      subject: "Your OTP for Recruiter Registration",
      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: auto;
          padding: 30px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
        ">

          <h2>Gronxtiy Recruiter Verification</h2>

          <p>Your verification OTP is:</p>

          <h1 style="
            font-size: 36px;
            letter-spacing: 10px;
          ">
            ${otp}
          </h1>

          <p>
            This OTP is valid for
            <strong>5 minutes</strong>.
          </p>

          <p>
            If you did not request this OTP,
            please ignore this email.
          </p>

        </div>
      `,
    });

    return res.json({
      message: "OTP sent successfully",
    });

  } catch (err) {
    console.error("❌ Recruiter Register Error:", err);

    return res.status(500).json({
      message: "Registration failed",
      error: err.message,
    });
  }
});




// ================= VERIFY OTP ========================

// ================= RECRUITER VERIFY OTP =================

app.post("/api/recruiter/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();

    const recruiter = await Recruiter.findOne({
      email: normalizedEmail,
    });

    if (!recruiter) {
      return res.status(400).json({
        message: "Recruiter not found",
      });
    }

    if (recruiter.otp !== otp) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    if (
      !recruiter.otpExpiry ||
      recruiter.otpExpiry < Date.now()
    ) {
      return res.status(400).json({
        message: "OTP expired",
      });
    }

    recruiter.isVerified = true;
    recruiter.otp = null;
    recruiter.otpExpiry = null;

    await recruiter.save();

    return res.json({
      message: "Recruiter Registered Successfully ✅",
    });

  } catch (err) {
    console.error("❌ Recruiter Verify Error:", err);

    return res.status(500).json({
      message: err.message,
    });
  }
});



// ================= RECRUITER RESEND OTP =================

app.post("/api/recruiter/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();

    const recruiter = await Recruiter.findOne({
      email: normalizedEmail,
    });

    if (!recruiter) {
      return res.status(400).json({
        message: "Recruiter not found",
      });
    }

    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    recruiter.otp = otp;
    recruiter.otpExpiry = Date.now() + 5 * 60 * 1000;

    await recruiter.save();

    await sendEmail({
      to: normalizedEmail,
      subject: "Your New Gronxtiy Recruiter OTP",
      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: auto;
          padding: 30px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
        ">

          <h2>Gronxtiy Recruiter Verification</h2>

          <p>Your new OTP is:</p>

          <h1 style="
            font-size: 36px;
            letter-spacing: 10px;
          ">
            ${otp}
          </h1>

          <p>
            This OTP is valid for
            <strong>5 minutes</strong>.
          </p>

        </div>
      `,
    });

    return res.json({
      message: "OTP Resent Successfully",
    });

  } catch (err) {
    console.error("❌ Recruiter Resend OTP Error:", err);

    return res.status(500).json({
      message: "Failed to resend OTP",
      error: err.message,
    });
  }
});


// ================= LOGIN =================
app.post("/login", async (req, res) => {
  try {
const email = req.body.email.trim().toLowerCase();
const password = req.body.password;
    let user = await Recruiter.findOne({ email });
    let role = null;

    if (user) {
      role = "recruiter";
    } else {
      user = await UserModel.findOne({ email });
      if (user) role = "student";
    }

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ message: "Password incorrect" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: `${role} not verified. Please verify OTP.` });
    }

    const token = jwt.sign(
      { id: user._id, role },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "1d" }
    );

    console.log("LOGIN ROLE =", role);
    console.log("LOGIN USER ID =", user._id);




res.cookie("userToken", token, {
  httpOnly: true,
  secure: true,
  sameSite: "none",
  path: "/",
  maxAge: 24 * 60 * 60 * 1000
});



    res.json({
      message: "Login success",
        token: token,
      role,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});





// ================= LOGOUT =================

app.post("/logout", (req, res) => {
  res.clearCookie("userToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });

  res.json({
    message: "Logged out successfully",
  });
});

















// ================= FORGOT PASSWORD =================

app.post("/forgotpassword", async (req, res) => {
  const { email } = req.body;

  try {
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail) {
      return res.json({
        Status: "Email required",
      });
    }

    // Check student
    let user = await UserModel.findOne({
      email: normalizedEmail,
    });

    let accountType = "student";

    // If not student, check recruiter
    if (!user) {
      user = await Recruiter.findOne({
        email: normalizedEmail,
      });

      accountType = "recruiter";
    }

    if (!user) {
      return res.json({
        Status: "User not found",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: accountType,
      },
      process.env.RESET_SECRET || "mysecret123",
      {
        expiresIn: "15m",
      }
    );

    user.resetToken = token;
    user.resetTokenExpiry =
      Date.now() + 15 * 60 * 1000;

    await user.save();

    const resetLink =
      `https://www.gronxtiy.com/resetpassword/` +
      `${user._id}/` +
      `${encodeURIComponent(token)}`;

    await sendEmail({
      to: normalizedEmail,
      subject: "Reset Your Gronxtiy Password",
      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: auto;
          padding: 30px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
        ">

          <h2>Gronxtiy Password Reset</h2>

          <p>
            We received a request to reset your password.
          </p>

          <p>
            Click the button below to create a new password:
          </p>

          <div style="margin: 25px 0;">
            <a
              href="${resetLink}"
              style="
                display: inline-block;
                padding: 12px 22px;
                background: #2563eb;
                color: white;
                text-decoration: none;
                border-radius: 8px;
              "
            >
              Reset Password
            </a>
          </div>

          <p>
            This link is valid for
            <strong>15 minutes</strong>.
          </p>

          <p>
            If you did not request this password reset,
            you can safely ignore this email.
          </p>

        </div>
      `,
    });

    return res.json({
      Status: "Success",
    });

  } catch (err) {
    console.error("❌ Forgot Password Error:", err);

    return res.json({
      Status: "Error sending mail",
      error: err.message,
    });
  }
});


// ================= RESET PASSWORD =================

app.post("/resetpassword/:id/:token", async (req, res) => {
  const { id } = req.params;
  const token = decodeURIComponent(req.params.token);
  const { password } = req.body;

  try {
    let user = await UserModel.findById(id);

    if (!user) {
      user = await Recruiter.findById(id);
    }

    if (!user) {
      return res.json({
        Status: "Invalid user",
      });
    }

    if (!user.resetToken) {
      return res.json({
        Status: "Token missing",
      });
    }

    if (
      !user.resetTokenExpiry ||
      user.resetTokenExpiry < Date.now()
    ) {
      return res.json({
        Status: "Token expired",
      });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.json({
        Status:
          "Password must be 8 characters, include uppercase, lowercase & special character",
      });
    }

    // Verify token
    jwt.verify(
      token,
      process.env.RESET_SECRET || "mysecret123"
    );

    const hash = await bcrypt.hash(password, 10);

    user.password = hash;
    user.resetToken = null;
    user.resetTokenExpiry = null;

    await user.save();

    return res.json({
      Status: "Success",
    });

  } catch (err) {
    console.error("❌ RESET ERROR:", err);

    return res.json({
      Status: "Error resetting password",
    });
  }
});

















const JobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    department: {
      type: String,
      required: true,
      trim: true
    },
    location: {
      type: String,
      required: true,
      trim: true
    },
    jobType: {
      type: String,
      required: true,
      enum: ["Full-time", "Part-time", "Contract", "Internship"]
    },
    experienceLevel: {
      type: String,
      required: true
    },
    educationLevels: {
      type: [String],
      required: true,
      default: []
    },
    salaryRange: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: true
    },
    responsibilities: {
      type: [String],
      default: []
    },
    qualifications: {
      type: [String],
      default: []
    },
    benefits: {
      type: [String],
      default: []
    },
    skills: {
      type: [String],
      default: []
    },
    imageUrl: {
      type: String,
      default: ""
    },
    imageFile: {
      type: String,
      default: ""
    },
    status: {
      type: String,
       enum: ["draft", "published", "closed"],
  default: "draft"

    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true

      
    }
  },
  { timestamps: true }
);

const Job = mongoose.model("Job", JobSchema);

// ================= HELPER =================
function parseJsonArray(value) {
  try {
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

// ================= CREATE JOB ROUTE =================
app.post(
  "/api/recruiter/create-job",
  authMiddleware,
  upload.single("jobImage"),
  async (req, res) => {
    try {
      if (req.user.role !== "recruiter") {
        return res.status(403).json({ message: "Only recruiters can create jobs" });
      }

      const recruiter = await Recruiter.findById(req.user.id);

      if (!recruiter) {
        return res.status(404).json({ message: "Recruiter not found" });
      }

      const {
        title,
        department,
        location,
        jobType,
        experienceLevel,
        salaryRange,
        description,
        imageUrl,
        status
      } = req.body;

      const educationLevels = parseJsonArray(req.body.educationLevels);
      const responsibilities = parseJsonArray(req.body.responsibilities);
      const qualifications = parseJsonArray(req.body.qualifications);
      const benefits = parseJsonArray(req.body.benefits);
      const skills = parseJsonArray(req.body.skills);

      if (
        !title ||
        !department ||
        !location ||
        !jobType ||
        !experienceLevel ||
        !salaryRange ||
        !description
      ) {
        return res.status(400).json({
          message: "Please fill all required fields"
        });
      }

      if (!educationLevels.length) {
        return res.status(400).json({
          message: "Please select at least one education level"
        });
      }

      const uploadedFilePath = req.file
        ? `https://gronxtiy-backend.onrender.com/uploads/${req.file.filename}`
        : "";


        console.log("req.user =", req.user);


      const job = await Job.create({
        title,
        department,
        location,
        jobType,
        experienceLevel,
        educationLevels,
        salaryRange,
        description,
        responsibilities,
        qualifications,
        benefits,
        skills,
        imageUrl: imageUrl || "",
        imageFile: uploadedFilePath,
        status: status || "draft",
        recruiterId: recruiter._id
      });
  console.log("saved job =", job);

      recommender.onJobUpsert(job);

      res.status(201).json({
        message:
          job.status === "published"
            ? "Job published successfully"
            : "Draft saved successfully",
        job
      });
    } catch (err) {
      console.error("Create job error:", err);
      res.status(500).json({
        message: err.message || "Server error"
      });
    }
  }
);

// ================= RECRUITER MY JOBS =================
app.get("/api/recruiter/my-jobs", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters allowed" });
    }

    const recruiter = await Recruiter.findById(req.user.id);
    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const jobs = await Job.find({ recruiterId: recruiter._id }).sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    console.error("My jobs error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});




// ================= GET ALL JOBS =================
app.get("/api/student/jobs", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students allowed" });
    }

    const jobs = await Job.find({ status: "published" })
      .populate("recruiterId", "name company email")
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    console.error("Fetch jobs error:", err);
    res.status(500).json({ message: err.message });
  }
});







// ================= GET SINGLE JOB FOR EDIT =================
app.get("/api/recruiter/job/:id", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters allowed" });
    }

    const recruiter = await Recruiter.findById(req.user.id);
    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const job = await Job.findOne({
      _id: req.params.id,
      recruiterId: recruiter._id,
    });

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    res.json(job);
  } catch (err) {
    console.error("Get single job error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});





// ================= UPDATE JOB ROUTE =================
app.put(
  "/api/recruiter/job/:id",
  authMiddleware,
  upload.single("jobImage"),
  async (req, res) => {
    try {
      if (req.user.role !== "recruiter") {
        return res.status(403).json({ message: "Only recruiters can update jobs" });
      }

      const recruiter = await Recruiter.findById(req.user.id);
      if (!recruiter) {
        return res.status(404).json({ message: "Recruiter not found" });
      }

      const existingJob = await Job.findOne({
        _id: req.params.id,
        recruiterId: recruiter._id,
      });

      if (!existingJob) {
        return res.status(404).json({ message: "Job not found" });
      }

      const {
        title,
        department,
        location,
        jobType,
        experienceLevel,
        salaryRange,
        description,
        imageUrl,
        status
      } = req.body;

      const educationLevels = parseJsonArray(req.body.educationLevels);
      const responsibilities = parseJsonArray(req.body.responsibilities);
      const qualifications = parseJsonArray(req.body.qualifications);
      const benefits = parseJsonArray(req.body.benefits);
      const skills = parseJsonArray(req.body.skills);

      if (
        !title ||
        !department ||
        !location ||
        !jobType ||
        !experienceLevel ||
        !salaryRange ||
        !description
      ) {
        return res.status(400).json({ message: "Please fill all required fields" });
      }

      if (!educationLevels.length) {
        return res.status(400).json({
          message: "Please select at least one education level"
        });
      }

      let uploadedFilePath = existingJob.imageFile;

      if (req.file) {
        uploadedFilePath = `https://gronxtiy-backend.onrender.com/uploads/${req.file.filename}`;
      }

      existingJob.title = title;
      existingJob.department = department;
      existingJob.location = location;
      existingJob.jobType = jobType;
      existingJob.experienceLevel = experienceLevel;
      existingJob.educationLevels = educationLevels;
      existingJob.salaryRange = salaryRange;
      existingJob.description = description;
      existingJob.responsibilities = responsibilities;
      existingJob.qualifications = qualifications;
      existingJob.benefits = benefits;
      existingJob.skills = skills;
      existingJob.imageUrl = imageUrl || "";
      existingJob.imageFile = uploadedFilePath;
      existingJob.status = status || existingJob.status;

      await existingJob.save();

      recommender.onJobUpsert(existingJob);

      res.json({
        message: "Job updated successfully",
        job: existingJob
      });
    } catch (err) {
      console.error("Update job error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);



// ================= DELETE JOB ROUTE =================
app.delete("/api/recruiter/job/:id", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters allowed" });
    }

    const recruiter = await Recruiter.findById(req.user.id);
    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const deletedJob = await Job.findOneAndDelete({
      _id: req.params.id,
      recruiterId: recruiter._id,
    });

    if (!deletedJob) {
      return res.status(404).json({ message: "Job not found" });
    }

    recommender.onJobDelete(deletedJob._id);

    res.json({ message: "Job deleted successfully" });
  } catch (err) {
    console.error("Delete job error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



const JobApplicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["applied", "reviewing", "shortlisted", "rejected", "selected"],
      default: "applied",
    },

    atsResumeHtml: {
      type: String,
      default: "",
    },

    studentSnapshot: {
      name: String,
      email: String,
      phone: String, // ✅ Add this
      headline: String,
      location: String,
      about: String,
      careerGoal: String,
      avatar: String,
      coverImage: String,
      introVideoUrl: String,
      introVideoDuration: String,
      introVideoViews: Number,
      mainSkills: [String],
      skills: [String],
      topSkill: String,
      bestArea: String,
      noticePeriod: String,
      yearsOfExperience: String,
      preferredLocations: [String],
      experience: { type: Array, default: [] },
      education: { type: Array, default: [] },
      projects: { type: Array, default: [] },
    },
  },
  { timestamps: true }
);

JobApplicationSchema.index({ jobId: 1, studentId: 1 }, { unique: true });

const JobApplication = mongoose.model("JobApplication", JobApplicationSchema);




// =====================================================
// GRONXTIY RECRUITER-STUDENT MESSAGING + INTERVIEW + CALL
// All models are defined in server.js
// =====================================================

// ================= CONVERSATION SCHEMA =================

const RecruiterStudentConversationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
    },

    lastMessage: {
      type: String,
      default: "",
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },

    deletedByStudent: {
      type: Boolean,
      default: false,
    },

    deletedByRecruiter: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

RecruiterStudentConversationSchema.index(
  { studentId: 1, recruiterId: 1 },
  { unique: true }
);

const RecruiterStudentConversation =
  mongoose.models.RecruiterStudentConversation ||
  mongoose.model(
    "RecruiterStudentConversation",
    RecruiterStudentConversationSchema
  );


// ================= MESSAGE SCHEMA =================

const RecruiterStudentMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecruiterStudentConversation",
      required: true,
      index: true,
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "senderModel",
    },

    senderModel: {
      type: String,
      enum: ["User", "Recruiter"],
      required: true,
    },

    senderRole: {
      type: String,
      enum: ["student", "recruiter"],
      required: true,
    },

    messageType: {
      type: String,
      enum: ["text", "image", "video", "audio", "document", "call"],
      default: "text",
    },

    text: {
      type: String,
      default: "",
      maxlength: 5000,
    },

    image: { type: String, default: "" },
    video: { type: String, default: "" },
    audio: { type: String, default: "" },
    document: { type: String, default: "" },

    mediaKey: {
  type: String,
  default: "",
},

mediaSize: {
  type: Number,
  default: 0,
},

mediaMimeType: {
  type: String,
  default: "",
},

fileName: {
  type: String,
  default: "",
},

    read: {
      type: Boolean,
      default: false,
    },

    deletedFor: [{
      type: mongoose.Schema.Types.ObjectId,
    }],
  },
  { timestamps: true }
);

RecruiterStudentMessageSchema.index({
  conversationId: 1,
  createdAt: 1,
});

const RecruiterStudentMessage =
  mongoose.models.RecruiterStudentMessage ||
  mongoose.model(
    "RecruiterStudentMessage",
    RecruiterStudentMessageSchema
  );


// ================= INTERVIEW INVITATION SCHEMA =================

const InterviewInvitationSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobApplication",
      required: true,
      unique: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
    },

    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    type: {
      type: String,
      enum: ["venue", "phone", "walk-in"],
      required: true,
    },

    date: {
      type: String,
      default: "",
    },

    timeMode: {
      type: String,
      enum: ["single", "range"],
      default: "single",
    },

    time: {
      type: String,
      default: "",
    },

    startTime: {
      type: String,
      default: "",
    },

    endTime: {
      type: String,
      default: "",
    },

    link: {
      type: String,
      default: "",
    },

    notes: {
      type: String,
      default: "",
      maxlength: 3000,
    },

    callType: {
      type: String,
      enum: ["gronxtiy", "company"],
      default: "gronxtiy",
    },

    status: {
      type: String,
      enum: ["scheduled", "cancelled", "completed"],
      default: "scheduled",
    },
  },
  { timestamps: true }
);

const InterviewInvitation =
  mongoose.models.InterviewInvitation ||
  mongoose.model("InterviewInvitation", InterviewInvitationSchema);
  


// ================= CALL SESSION SCHEMA =================

const CallSessionSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecruiterStudentConversation",
      required: true,
    },

    callerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    callerRole: {
      type: String,
      enum: ["student", "recruiter"],
      required: true,
    },

    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    receiverRole: {
      type: String,
      enum: ["student", "recruiter"],
      required: true,
    },

    callType: {
      type: String,
      enum: ["audio", "video"],
      default: "audio",
    },

    status: {
      type: String,
      enum: ["ringing", "accepted", "rejected", "ended", "missed"],
      default: "ringing",
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    acceptedAt: Date,
    endedAt: Date,
    duration: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const CallSession =
  mongoose.models.CallSession ||
  mongoose.model("CallSession", CallSessionSchema);






// =====================================================
// RECRUITER-STUDENT CHAT API
// =====================================================

async function getChatConversation(conversationId, user) {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    return null;
  }

  const filter = { _id: conversationId };

  if (user.role === "student") {
    filter.studentId = user.id;
  } else if (user.role === "recruiter") {
    filter.recruiterId = user.id;
  } else {
    return null;
  }

  return RecruiterStudentConversation.findOne(filter);
}


// ================= CREATE CONVERSATION =================

app.post(
  "/api/recruiter-student-chat/create",
  authMiddleware,
  async (req, res) => {
    try {
      let studentId;
      let recruiterId;

      if (req.user.role === "student") {
        studentId = req.user.id;
        recruiterId = req.body.recruiterId;
      } else if (req.user.role === "recruiter") {
        recruiterId = req.user.id;
        studentId = req.body.studentId;
      } else {
        return res.status(403).json({ message: "Access denied" });
      }

      if (
        !mongoose.Types.ObjectId.isValid(studentId) ||
        !mongoose.Types.ObjectId.isValid(recruiterId)
      ) {
        return res.status(400).json({
          message: "Valid student and recruiter IDs are required.",
        });
      }

      const [student, recruiter] = await Promise.all([
        UserModel.findById(studentId),
        Recruiter.findById(recruiterId),
      ]);

      if (!student || !recruiter) {
        return res.status(404).json({
          message: "Student or recruiter not found.",
        });
      }

      const conversation =
        await RecruiterStudentConversation.findOneAndUpdate(
          { studentId, recruiterId },
          {
            $set: {
              deletedByStudent: false,
              deletedByRecruiter: false,
            },
            $setOnInsert: {
              studentId,
              recruiterId,
              lastMessageAt: new Date(),
            },
          },
          {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
          }
        );

      const populated = await RecruiterStudentConversation
        .findById(conversation._id)
        .populate("studentId", "name email avatar")
        .populate("recruiterId", "name email company");

      return res.json({
        success: true,
        conversation: populated,
      });
    } catch (err) {
      console.error("Create chat conversation:", err);

      return res.status(500).json({
        message: "Could not create conversation.",
      });
    }
  }
);


// ================= GET CONVERSATIONS =================

app.get(
  "/api/recruiter-student-chat/conversations",
  authMiddleware,
  async (req, res) => {
    try {
      let filter = {};

      if (req.user.role === "student") {
        filter = {
          studentId: req.user.id,
          deletedByStudent: false,
        };
      } else if (req.user.role === "recruiter") {
        filter = {
          recruiterId: req.user.id,
          deletedByRecruiter: false,
        };
      } else {
        return res.status(403).json({ message: "Access denied" });
      }

      const conversations = await RecruiterStudentConversation
        .find(filter)
        .populate("studentId", "name email avatar")
        .populate("recruiterId", "name email company")
        .sort({ lastMessageAt: -1 });

      return res.json({
        conversations,
      });
    } catch (err) {
      console.error("Load conversations:", err);

      return res.status(500).json({
        message: "Could not load conversations.",
      });
    }
  }
);


// ================= GET MESSAGES =================

app.get(
  "/api/recruiter-student-chat/:conversationId/messages",
  authMiddleware,
  async (req, res) => {
    try {
      const conversation = await getChatConversation(
        req.params.conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found or access denied.",
        });
      }

      const messages = await RecruiterStudentMessage
        .find({
          conversationId: conversation._id,
          deletedFor: { $ne: req.user.id },
        })
        .sort({ createdAt: 1 });

      return res.json({ messages });
    } catch (err) {
      console.error("Load chat messages:", err);

      return res.status(500).json({
        message: "Could not load messages.",
      });
    }
  }
);


// ================= SEND TEXT MESSAGE =================

app.post(
  "/api/recruiter-student-chat/:conversationId/message",
  authMiddleware,
  async (req, res) => {
    try {
      const text = String(req.body.text || "").trim();

      if (!text) {
        return res.status(400).json({
          message: "Message cannot be empty.",
        });
      }

      if (text.length > 5000) {
        return res.status(400).json({
          message: "Message cannot exceed 5000 characters.",
        });
      }

      const conversation = await getChatConversation(
        req.params.conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found or access denied.",
        });
      }

      const senderRole = req.user.role;

      const message = await RecruiterStudentMessage.create({
        conversationId: conversation._id,
        senderId: req.user.id,
        senderModel:
          senderRole === "student" ? "User" : "Recruiter",
        senderRole,
        messageType: "text",
        text,
      });

      conversation.lastMessage = text;
      conversation.lastMessageAt = new Date();

      await conversation.save();


// ADD THE FIX HERE
const chatMessage = message.toObject();

const payload = {
  conversationId: String(conversation._id),
  message: chatMessage,
  chatMessage,
};



      io.to(`conversation:${conversation._id}`).emit(
        "recruiter_student_new_message",
        payload
      );

      io.to(`conversation:${conversation._id}`).emit(
        "recruiter_student_conversation_updated",
        { conversationId: String(conversation._id) }
      );

      return res.status(201).json({
        success: true,
        chatMessage: message,
      });
    } catch (err) {
      console.error("Send chat message:", err);

      return res.status(500).json({
        message: "Could not send message.",
      });
    }
  }
);



// ======================================================
// CHAT MEDIA UPLOAD CONFIGURATION
// ======================================================

const CHAT_MEDIA_PART_SIZE = 10 * 1024 * 1024; // 10 MB

function getChatMediaLimit(mediaType) {
  switch (mediaType) {
    case "image":
      return CHAT_IMAGE_MAX_BYTES;
    case "video":
      return CHAT_VIDEO_MAX_BYTES;
    case "audio":
      return CHAT_AUDIO_MAX_BYTES;
    case "document":
      return CHAT_DOCUMENT_MAX_BYTES;
    default:
      return 0;
  }
}

function getChatMediaCategory(contentType) {
  if (contentType.startsWith("image/")) return "image";
  if (contentType.startsWith("video/")) return "video";
  if (contentType.startsWith("audio/")) return "audio";
  if (contentType === "application/pdf") return "document";
  return "";
}

function getChatUserId(req) {
  return String(req.user?.id || req.user?._id || "");
}

function validateChatMediaKey(key, userId) {
  const prefix = `gronxtiy/chat-media/${userId}/`;

  if (
    typeof key !== "string" ||
    !key.startsWith(prefix) ||
    key.includes("..")
  ) {
    throw new Error("Invalid chat media key");
  }
}

// ======================================================
// START CHAT MEDIA UPLOAD
// POST /api/recruiter-student-chat/:conversationId/media-upload/start
// ======================================================

app.post(
  "/api/recruiter-student-chat/:conversationId/media-upload/start",
  authMiddleware,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { fileName, contentType, fileSize, mediaType } = req.body;

      const userId = getChatUserId(req);

      const conversation = await getChatConversation(
        conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
      }

      const mimeType = String(contentType || "")
        .toLowerCase()
        .split(";")[0]
        .trim();

      const detectedType = getChatMediaCategory(mimeType);
      const requestedType = mediaType || detectedType;
      const maxBytes = getChatMediaLimit(requestedType);

      if (
        !userId ||
        !fileName ||
        !mimeType ||
        !ALLOWED_TYPES.includes(mimeType) ||
        !detectedType ||
        detectedType !== requestedType
      ) {
        return res.status(400).json({
          success: false,
          message: "Unsupported chat file type",
        });
      }

      const size = Number(fileSize);

      if (
        !Number.isFinite(size) ||
        size <= 0 ||
        size > maxBytes
      ) {
        return res.status(400).json({
          success: false,
          message: `File exceeds the allowed ${requestedType} upload size`,
        });
      }

      const key = createChatMediaKey(userId, mimeType);

      const uploadId = await startChatMultipartUpload(
        key,
        mimeType
      );

      return res.json({
        success: true,
        key,
        uploadId,
        partSize: CHAT_MEDIA_PART_SIZE,
      });
    } catch (error) {
      console.error("Chat media upload start error:", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Could not start media upload",
      });
    }
  }
);

// ======================================================
// CREATE SIGNED URL FOR EACH UPLOAD PART
// POST /api/recruiter-student-chat/:conversationId/media-upload/part-url
// ======================================================

app.post(
  "/api/recruiter-student-chat/:conversationId/media-upload/part-url",
  authMiddleware,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { key, uploadId, partNumber } = req.body;

      const userId = getChatUserId(req);

      const conversation = await getChatConversation(
        conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
      }

      validateChatMediaKey(key, userId);

      if (!uploadId) {
        return res.status(400).json({
          success: false,
          message: "Upload ID is required",
        });
      }

      const number = Number(partNumber);

      if (
        !Number.isInteger(number) ||
        number < 1 ||
        number > 10000
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid part number",
        });
      }

      const url = await createChatPartUrl(
        key,
        uploadId,
        number
      );

      return res.json({
        success: true,
        url,
      });
    } catch (error) {
      console.error("Chat media part URL error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Could not create upload URL",
      });
    }
  }
);

// ======================================================
// COMPLETE CHAT MEDIA UPLOAD AND CREATE MESSAGE
// POST /api/recruiter-student-chat/:conversationId/media-upload/complete
// ======================================================

app.post(
  "/api/recruiter-student-chat/:conversationId/media-upload/complete",
  authMiddleware,
  async (req, res) => {
    let completedKey = "";

    try {
      const { conversationId } = req.params;

      const {
        key,
        uploadId,
        parts,
        fileName,
        contentType,
        fileSize,
        mediaType,
      } = req.body;

      const userId = getChatUserId(req);

      const conversation = await getChatConversation(
        conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
      }

      validateChatMediaKey(key, userId);

      const mimeType = String(contentType || "")
        .toLowerCase()
        .split(";")[0]
        .trim();

      const detectedType = getChatMediaCategory(mimeType);
      const requestedType = mediaType || detectedType;
      const maxBytes = getChatMediaLimit(requestedType);

      if (
        !uploadId ||
        !fileName ||
        !ALLOWED_TYPES.includes(mimeType) ||
        detectedType !== requestedType ||
        !Array.isArray(parts) ||
        !parts.length
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid media upload details",
        });
      }

      const declaredSize = Number(fileSize);

      if (
        !Number.isFinite(declaredSize) ||
        declaredSize <= 0 ||
        declaredSize > maxBytes
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid file size",
        });
      }

      const uploaded = await completeChatMultipartUpload(
        key,
        uploadId,
        parts
      );

      completedKey = uploaded.key;

      // Verify the actual uploaded object, not only the
      // file size reported by the browser.
      if (
        uploaded.size <= 0 ||
        uploaded.size > maxBytes ||
        uploaded.contentType !== mimeType
      ) {
        await deleteChatObject(key);
        completedKey = "";

        return res.status(400).json({
          success: false,
          message: "Uploaded file failed validation",
        });
      }

      const senderRole = req.user.role;

      if (!["student", "recruiter"].includes(senderRole)) {
        await deleteChatObject(key);
        completedKey = "";

        return res.status(403).json({
          success: false,
          message: "Invalid chat sender",
        });
      }

      const senderModel =
        senderRole === "recruiter" ? "Recruiter" : "User";

      const safeFileName = String(fileName)
        .replace(/[\\/:*?"<>|]/g, "_")
        .slice(0, 200);

      const mediaLabel = {
        image: "📷 Photo",
        video: "🎥 Video",
        audio: "🎤 Audio",
        document: "📄 Document",
      }[requestedType];

      const message = await RecruiterStudentMessage.create({
        conversationId,
        senderId: userId,
        senderModel,
        senderRole,
        messageType: requestedType,
        text: "",
        image: requestedType === "image" ? uploaded.url : "",
        video: requestedType === "video" ? uploaded.url : "",
        audio: requestedType === "audio" ? uploaded.url : "",
        document: requestedType === "document" ? uploaded.url : "",
        mediaKey: uploaded.key,
        mediaSize: uploaded.size,
        mediaMimeType: uploaded.contentType,
        fileName: safeFileName,
        read: false,
      });

      const lastMessage =
        requestedType === "document"
          ? `${mediaLabel}: ${safeFileName}`
          : mediaLabel;

      conversation.lastMessage = lastMessage;
      conversation.lastMessageAt = new Date();
      await conversation.save();

      const chatMessage = message.toObject
        ? message.toObject()
        : message;

      const studentId = String(
        conversation.studentId?._id || conversation.studentId
      );

      const recruiterId = String(
        conversation.recruiterId?._id || conversation.recruiterId
      );

      // Notify both participants and the open conversation.
      const payload = {
        conversationId: String(conversation._id),
        message: chatMessage,
        chatMessage,
      };

      io.to(`conversation:${conversationId}`).emit(
        "recruiter_student_new_message",
        payload
      );

      io.to(`user:student:${studentId}`).emit(
        "recruiter_student_new_message",
        payload
      );

      io.to(`user:recruiter:${recruiterId}`).emit(
        "recruiter_student_new_message",
        payload
      );

      const updatePayload = {
        conversationId: String(conversation._id),
      };

      io.to(`user:student:${studentId}`).emit(
        "recruiter_student_conversation_updated",
        updatePayload
      );

      io.to(`user:recruiter:${recruiterId}`).emit(
        "recruiter_student_conversation_updated",
        updatePayload
      );

      return res.status(201).json({
        success: true,
        message: "Media uploaded successfully",
        chatMessage,
        messageData: chatMessage,
        newMessage: chatMessage,
      });
    } catch (error) {
      console.error("Chat media upload complete error:", error);

      // Avoid leaving an uploaded object behind if message
      // creation fails after R2 upload completion.
      if (completedKey) {
        try {
          await deleteChatObject(completedKey);
        } catch (deleteError) {
          console.error("Chat media cleanup error:", deleteError);
        }
      }

      return res.status(500).json({
        success: false,
        message: error.message || "Could not complete media upload",
      });
    }
  }
);

// ======================================================
// ABORT CHAT MEDIA UPLOAD
// POST /api/recruiter-student-chat/:conversationId/media-upload/abort
// ======================================================

app.post(
  "/api/recruiter-student-chat/:conversationId/media-upload/abort",
  authMiddleware,
  async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { key, uploadId } = req.body;

      const userId = getChatUserId(req);

      const conversation = await getChatConversation(
        conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
      }

      validateChatMediaKey(key, userId);

      if (!uploadId) {
        return res.status(400).json({
          success: false,
          message: "Upload ID is required",
        });
      }

      await abortChatMultipartUpload(key, uploadId);

      return res.json({
        success: true,
        message: "Upload cancelled",
      });
    } catch (error) {
      console.error("Chat media upload abort error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Could not cancel upload",
      });
    }
  }
);




































































































// ================= DELETE / HIDE CONVERSATION =================

app.delete(
  "/api/recruiter-student-chat/:conversationId",
  authMiddleware,
  async (req, res) => {
    try {
      const conversation = await getChatConversation(
        req.params.conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found.",
        });
      }

      if (req.user.role === "student") {
        conversation.deletedByStudent = true;
      } else {
        conversation.deletedByRecruiter = true;
      }

      await conversation.save();

      return res.json({
        success: true,
        message: "Conversation hidden successfully.",
      });
    } catch (err) {
      console.error("Delete conversation:", err);

      return res.status(500).json({
        message: "Could not delete conversation.",
      });
    }
  }
);


// ================= CLEAR CHAT FOR BOTH =================

app.delete(
  "/api/recruiter-student-chat/:conversationId/clear",
  authMiddleware,
  async (req, res) => {
    try {
      const conversation = await getChatConversation(
        req.params.conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found.",
        });
      }

      await RecruiterStudentMessage.deleteMany({
        conversationId: conversation._id,
      });

      conversation.lastMessage = "";
      conversation.lastMessageAt = new Date();

      await conversation.save();

      io.to(`conversation:${conversation._id}`).emit(
        "recruiter_student_chat_cleared",
        { conversationId: String(conversation._id) }
      );

      return res.json({
        success: true,
        message: "Chat cleared for both participants.",
      });
    } catch (err) {
      console.error("Clear chat:", err);

      return res.status(500).json({
        message: "Could not clear chat.",
      });
    }
  }
);




// =====================================================
// INTERVIEW INVITATION API
// =====================================================

function formatInterviewInvitationMessage(schedule, studentName) {
  const typeLabels = {
    venue: "Venue Interview",
    phone: "Phone Interview",
    "walk-in": "Walk-in Interview",
  };

  let message =
    `Hello ${studentName || "there"},\n\n` +
    "Your interview has been scheduled.\n\n" +
    `Interview Type: ${typeLabels[schedule.type]}\n`;

  if (schedule.type === "phone") {
    message +=
      `Call Method: ${
        schedule.callType === "company"
          ? "Company Call"
          : "Gronxtiy Call"
      }\n`;
  } else {
    if (schedule.date) {
      message += `Date: ${schedule.date}\n`;
    }

    if (schedule.timeMode === "range") {
      if (schedule.startTime) {
        message += `Start Time: ${schedule.startTime}\n`;
      }

      if (schedule.endTime) {
        message += `End Time: ${schedule.endTime}\n`;
      }
    } else if (schedule.time) {
      message += `Time: ${schedule.time}\n`;
    }

    if (schedule.type === "venue" && schedule.link) {
      message += `Meeting Link: ${schedule.link}\n`;
    }
  }

  if (schedule.notes) {
    message += `\nAdditional Information:\n${schedule.notes}\n`;
  }

  message += "\nPlease contact us if you have any questions.";

  return message;
}


app.post(
  "/api/recruiter/application/:applicationId/interview-invitation",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      const applicationId = req.params.applicationId;

      if (!mongoose.Types.ObjectId.isValid(applicationId)) {
        return res.status(400).json({
          message: "Invalid application ID.",
        });
      }

      const recruiter = await Recruiter.findById(req.user.id);

      if (!recruiter) {
        return res.status(404).json({
          message: "Recruiter not found.",
        });
      }

      const application = await JobApplication.findOne({
        _id: applicationId,
        recruiterId: recruiter._id,
      });

      if (!application) {
        return res.status(404).json({
          message: "Application not found or access denied.",
        });
      }

      const {
        type,
        date = "",
        timeMode = "single",
        time = "",
        startTime = "",
        endTime = "",
        link = "",
        notes = "",
        callType = "gronxtiy",
      } = req.body;

      if (!["venue", "phone", "walk-in"].includes(type)) {
        return res.status(400).json({
          message: "Invalid interview type.",
        });
      }

      if (!["single", "range"].includes(timeMode)) {
        return res.status(400).json({
          message: "Invalid time mode.",
        });
      }

      if (
        type === "phone" &&
        !["gronxtiy", "company"].includes(callType)
      ) {
        return res.status(400).json({
          message: "Invalid phone interview method.",
        });
      }

      if (String(notes).length > 3000) {
        return res.status(400).json({
          message: "Interview notes are too long.",
        });
      }

      const schedule = {
        type,
        date: String(date),
        timeMode,
        time: String(time),
        startTime: String(startTime),
        endTime: String(endTime),
        link: String(link),
        notes: String(notes),
        callType: type === "phone" ? callType : "gronxtiy",
      };

      const invitation =
        await InterviewInvitation.findOneAndUpdate(
          { applicationId: application._id },
          {
            $set: {
              ...schedule,
              applicationId: application._id,
              studentId: application.studentId,
              recruiterId: recruiter._id,
              jobId: application.jobId,
              status: "scheduled",
            },
          },
          {
            new: true,
            upsert: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        );

      // Find or create the student-recruiter conversation.
      const conversation =
        await RecruiterStudentConversation.findOneAndUpdate(
          {
            studentId: application.studentId,
            recruiterId: recruiter._id,
          },
          {
            $set: {
              deletedByStudent: false,
              deletedByRecruiter: false,
            },
            $setOnInsert: {
              studentId: application.studentId,
              recruiterId: recruiter._id,
              lastMessageAt: new Date(),
            },
          },
          {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
          }
        );

      const messageText = formatInterviewInvitationMessage(
        schedule,
        application.studentSnapshot?.name
      );

      const chatMessage = await RecruiterStudentMessage.create({
        conversationId: conversation._id,
        senderId: recruiter._id,
        senderModel: "Recruiter",
        senderRole: "recruiter",
        messageType: "text",
        text: messageText,
      });

      conversation.lastMessage = messageText;
      conversation.lastMessageAt = new Date();

      await conversation.save();

      const payload = {
        conversationId: String(conversation._id),
        chatMessage,
      };

      // Update an open student chat immediately.
      io.to(`conversation:${conversation._id}`).emit(
        "recruiter_student_new_message",
        payload
      );

      // Also notify the student's personal socket room.
      io.to(`user:student:${application.studentId}`).emit(
        "recruiter_student_new_message",
        payload
      );

      io.to(`user:student:${application.studentId}`).emit(
        "recruiter_student_conversation_updated",
        {
          conversationId: String(conversation._id),
        }
      );


      // Refresh the recruiter's Messages list as well.
io.to(`user:recruiter:${recruiter._id}`).emit(
  "recruiter_student_conversation_updated",
  {
    conversationId: String(conversation._id),
  }
);



      return res.status(201).json({
        success: true,
        message: "Interview invitation saved and sent to the student.",
        invitation,
        chatMessage,
        conversationId: conversation._id,
      });
    } catch (err) {
      console.error("Save interview invitation:", err);

      return res.status(500).json({
        message: "Could not save interview invitation.",
      });
    }
  }
);


// ================= GET INTERVIEW INVITATION =================

app.get(
  "/api/recruiter/application/:applicationId/interview-invitation",
  authMiddleware,
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.applicationId)) {
        return res.status(400).json({
          message: "Invalid application ID.",
        });
      }

      const application = await JobApplication.findById(
        req.params.applicationId
      );

      if (!application) {
        return res.status(404).json({
          message: "Application not found.",
        });
      }

      const isRecruiter =
        req.user.role === "recruiter" &&
        String(application.recruiterId) === String(req.user.id);

      const isStudent =
        req.user.role === "student" &&
        String(application.studentId) === String(req.user.id);

      if (!isRecruiter && !isStudent) {
        return res.status(403).json({
          message: "Access denied.",
        });
      }

      const invitation = await InterviewInvitation.findOne({
        applicationId: application._id,
      });

      return res.json({
        invitation: invitation || null,
      });
    } catch (err) {
      console.error("Get interview invitation:", err);

      return res.status(500).json({
        message: "Could not load interview invitation.",
      });
    }
  }
);




// =====================================================
// AUTHENTICATE SOCKET CONNECTIONS
// =====================================================

io.use((socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(
        /^Bearer /i,
        ""
      );

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret123"
    );

    if (
      !decoded.id ||
      !["student", "recruiter"].includes(decoded.role)
    ) {
      return next(new Error("Invalid user"));
    }

    socket.data.user = {
      id: String(decoded.id),
      role: decoded.role,
    };

    next();
  } catch (err) {
    next(new Error("Invalid or expired token"));
  }
});


// =====================================================
// PRIVATE CHAT ROOMS + WEBRTC SIGNALING
// =====================================================

io.on("connection", (socket) => {
  const user = socket.data.user;

  if (!user) return;

  // Automatically join the authenticated user's room.
  socket.join(`user:${user.role}:${user.id}`);

  // Join a conversation only if the user is a participant.
  socket.on(
    "join_recruiter_student_conversation",
    async (payload) => {
      try {
        const conversation = await getChatConversation(
          payload?.conversationId,
          user
        );

        if (!conversation) {
          socket.emit("recruiter_student_conversation_error", {
            message: "Conversation not found or access denied.",
          });
          return;
        }

        socket.join(`conversation:${conversation._id}`);

        socket.emit("recruiter_student_room_joined", {
          success: true,
          conversationId: String(conversation._id),
        });
      } catch (err) {
        socket.emit("recruiter_student_conversation_error", {
          message: "Could not join conversation.",
        });
      }
    }
  );

  // Join the general authenticated chat room.
  socket.on("join_recruiter_student_room", () => {
    socket.join(`user:${user.role}:${user.id}`);
  });

  // Relay WebRTC signaling only between call participants.
  const relayCallSignal = async (eventName, payload) => {
    try {
      const callId = payload?.callId;

      if (!mongoose.Types.ObjectId.isValid(callId)) return;

      const call = await CallSession.findById(callId);

      if (!call) return;

      const caller =
        String(call.callerId) === user.id &&
        call.callerRole === user.role;

      const receiver =
        String(call.receiverId) === user.id &&
        call.receiverRole === user.role;

      if (!caller && !receiver) return;

      const otherId = caller
        ? call.receiverId
        : call.callerId;

      const otherRole = caller
        ? call.receiverRole
        : call.callerRole;

      if (call.status !== "accepted") return;

      io.to(`user:${otherRole}:${otherId}`).emit(
        eventName,
        {
          callId: String(call._id),
          from: user.id,
          data: payload.data,
        }
      );
    } catch (err) {
      console.error("Call signaling error:", err);
    }
  };

  socket.on("recruiter_student_call_offer", (payload) => {
    relayCallSignal("recruiter_student_call_offer", payload);
  });

  socket.on("recruiter_student_call_answer", (payload) => {
    relayCallSignal("recruiter_student_call_answer", payload);
  });

  socket.on("recruiter_student_ice_candidate", (payload) => {
    relayCallSignal("recruiter_student_ice_candidate", payload);
  });
});


// =====================================================
// CALL SESSION HELPERS
// =====================================================

async function getCallForUser(callId, user) {
  if (!mongoose.Types.ObjectId.isValid(callId)) {
    return null;
  }

  const call = await CallSession.findById(callId);

  if (!call) return null;

  const isCaller =
    String(call.callerId) === user.id &&
    call.callerRole === user.role;

  const isReceiver =
    String(call.receiverId) === user.id &&
    call.receiverRole === user.role;

  return isCaller || isReceiver ? call : null;
}


// ================= START CALL =================

app.post(
  "/api/recruiter-student-chat/:conversationId/call",
  authMiddleware,
  async (req, res) => {
    try {
      const conversation = await getChatConversation(
        req.params.conversationId,
        req.user
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found.",
        });
      }

      const callType = req.body.callType || "audio";

      if (!["audio", "video"].includes(callType)) {
        return res.status(400).json({
          message: "Invalid call type.",
        });
      }

      const existingCall = await CallSession.findOne({
        conversationId: conversation._id,
        status: { $in: ["ringing", "accepted"] },
      });

      if (existingCall) {
        return res.status(409).json({
          message: "There is already an active call.",
        });
      }

      const isRecruiter = req.user.role === "recruiter";

      const call = await CallSession.create({
        conversationId: conversation._id,
        callerId: req.user.id,
        callerRole: req.user.role,
        receiverId: isRecruiter
          ? conversation.studentId
          : conversation.recruiterId,
        receiverRole: isRecruiter ? "student" : "recruiter",
        callType,
        status: "ringing",
      });

      const caller = isRecruiter
        ? await Recruiter.findById(req.user.id).select("name company")
        : await UserModel.findById(req.user.id).select("name");

      const receiverRoom = `user:${call.receiverRole}:${call.receiverId}`;

console.log("CALL NOTIFICATION SENDING:", {
  receiverRoom,
  receiverId: String(call.receiverId),
  receiverRole: call.receiverRole,
  callId: String(call._id),
});

io.to(receiverRoom).emit("recruiter_student_incoming_call", {
  call,
  caller: caller?.toObject() || {},
  conversationId: String(conversation._id),
});

console.log("CALL NOTIFICATION EMITTED:", receiverRoom);






// ==========================================
// 30-SECOND RECRUITER CALL TIMEOUT
// ==========================================

setTimeout(async () => {
  try {
    // Only mark the call missed if it is STILL ringing.
    // This also prevents a race with accepting or ending.
    const missedCall = await CallSession.findOneAndUpdate(
      {
        _id: call._id,
        status: "ringing",
      },
      {
        $set: {
          status: "missed",
          endedAt: new Date(),
        },
      },
      { new: true }
    );

    // Already accepted, rejected, ended, or otherwise changed.
    if (!missedCall) return;

    // Create a missed-call chat message only when
    // a recruiter called a student.
    if (
      missedCall.callerRole === "recruiter" &&
      missedCall.receiverRole === "student"
    ) {
      const companyName = String(
        caller?.company || caller?.name || "the company"
      ).trim();

      const missedText =
        `You missed a call from ${companyName}.`;

      const missedMessage =
        await RecruiterStudentMessage.create({
          conversationId: conversation._id,
          senderId: missedCall.callerId,
          senderModel: "Recruiter",
          senderRole: "recruiter",
          messageType: "call",
          text: missedText,
        });

      conversation.lastMessage = missedText;
      conversation.lastMessageAt = new Date();

      await conversation.save();

      const chatMessage = missedMessage.toObject();

      const payload = {
        conversationId: String(conversation._id),
        message: chatMessage,
        chatMessage,
      };

      // Notify the conversation room.
      io.to(`conversation:${conversation._id}`).emit(
        "recruiter_student_new_message",
        payload
      );

      // Update the student's conversation list.
      io.to(
        `user:student:${missedCall.receiverId}`
      ).emit(
        "recruiter_student_conversation_updated",
        {
          conversationId: String(conversation._id),
        }
      );

      // Update the recruiter's conversation list too.
      io.to(
        `user:recruiter:${missedCall.callerId}`
      ).emit(
        "recruiter_student_conversation_updated",
        {
          conversationId: String(conversation._id),
        }
      );
    }

    // Inform both participants that the call was missed.
    io.to(
      `user:${missedCall.callerRole}:${missedCall.callerId}`
    ).emit("recruiter_student_call_missed", {
      callId: String(missedCall._id),
    });

    io.to(
      `user:${missedCall.receiverRole}:${missedCall.receiverId}`
    ).emit("recruiter_student_call_missed", {
      callId: String(missedCall._id),
    });

    console.log(
      "Recruiter-student call marked missed:",
      String(missedCall._id)
    );

  } catch (err) {
    console.error("Missed call timeout error:", err);
  }
}, 30 * 1000);

      return res.status(201).json({
        success: true,
        call,
      });
    } catch (err) {
      console.error("Start call:", err);

      return res.status(500).json({
        message: "Could not start call.",
      });
    }
  }
);


// ================= ACCEPT CALL =================

// ================= ACCEPT CALL =================

app.post(
  "/api/recruiter-student-chat/call/:callId/accept",
  authMiddleware,
  async (req, res) => {
    try {
      const existingCall = await getCallForUser(
        req.params.callId,
        req.user
      );

      if (
        !existingCall ||
        String(existingCall.receiverId) !== String(req.user.id) ||
        existingCall.receiverRole !== req.user.role
      ) {
        return res.status(403).json({
          message: "You cannot accept this call.",
        });
      }

      // Atomic update: the call must still be ringing.
      const call = await CallSession.findOneAndUpdate(
        {
          _id: existingCall._id,
          receiverId: req.user.id,
          receiverRole: req.user.role,
          status: "ringing",
        },
        {
          $set: {
            status: "accepted",
            acceptedAt: new Date(),
          },
        },
        { new: true }
      );

      if (!call) {
        return res.status(400).json({
          message: "This call is no longer ringing.",
        });
      }

      const callerRoom = `user:${call.callerRole}:${call.callerId}`;

      io.to(callerRoom).emit(
        "recruiter_student_call_accepted",
        {
          callId: String(call._id),
        }
      );

      return res.json({
        success: true,
        call,
      });
    } catch (err) {
      console.error("Accept call:", err);

      return res.status(500).json({
        message: "Could not accept call.",
      });
    }
  }
);


// ================= REJECT CALL =================

app.post(
  "/api/recruiter-student-chat/call/:callId/reject",
  authMiddleware,
  async (req, res) => {
    try {
      const call = await getCallForUser(
        req.params.callId,
        req.user
      );

      if (!call || String(call.receiverId) !== String(req.user.id) ||
          call.receiverRole !== req.user.role) {
        return res.status(403).json({
          message: "You cannot reject this call.",
        });
      }

const rejectedCall = await CallSession.findOneAndUpdate(
  {
    _id: call._id,
    receiverId: req.user.id,
    receiverRole: req.user.role,
    status: "ringing",
  },
  {
    $set: {
      status: "rejected",
      endedAt: new Date(),
    },
  },
  { new: true }
);

if (!rejectedCall) {
  return res.status(400).json({
    message: "This call is no longer ringing.",
  });
}
io.to(`user:${rejectedCall.callerRole}:${rejectedCall.callerId}`).emit(
  "recruiter_student_call_rejected",
  { callId: String(rejectedCall._id) }
);

return res.json({
  success: true,
  call: rejectedCall,
});
    } catch (err) {
      console.error("Reject call:", err);

      return res.status(500).json({
        message: "Could not reject call.",
      });
    }
  }
);


// ================= END CALL =================

app.post(
  "/api/recruiter-student-chat/call/:callId/end",
  authMiddleware,
  async (req, res) => {
    try {
      const call = await getCallForUser(
        req.params.callId,
        req.user
      );

      if (!call) {
        return res.status(404).json({
          message: "Call not found or access denied.",
        });
      }

      if (!["ringing", "accepted"].includes(call.status)) {
        return res.json({
          success: true,
          call,
        });
      }

      const endedAt = new Date();

      call.status = "ended";
      call.endedAt = endedAt;

      if (call.acceptedAt) {
        call.duration = Math.max(
          0,
          Math.floor(
            (endedAt.getTime() - call.acceptedAt.getTime()) / 1000
          )
        );
      }

      await call.save();


const callerRoom =
  `user:${call.callerRole}:${call.callerId}`;

const receiverRoom =
  `user:${call.receiverRole}:${call.receiverId}`;

// Notify both participants, including other active sessions.
io.to(callerRoom)
  .to(receiverRoom)
  .emit("recruiter_student_call_ended", {
    callId: String(call._id),
    duration: call.duration,
  });

      return res.json({
        success: true,
        call,
      });
    } catch (err) {
      console.error("End call:", err);

      return res.status(500).json({
        message: "Could not end call.",
      });
    }
  }
);






// ================= RECOMMENDER MOUNT =================
// Registers /api/recommender/* routes and kicks off initial indexing
// of published jobs + student profiles in the background.
recommender.mount(app, {
  authMiddleware,
  UserModel,
  Job,
  JobApplication,
});







app.get("/api/recruiter/job/:jobId/applications", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters allowed" });
    }

    const recruiter = await Recruiter.findById(req.user.id);
    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const job = await Job.findOne({
      _id: req.params.jobId,
      recruiterId: recruiter._id,
    });

    if (!job) {
      return res.status(404).json({ message: "Job not found or access denied" });
    }

    
const applications = await JobApplication.find({ jobId: job._id })
  .populate("studentId", "name email phone phoneNumber")
  .sort({ createdAt: -1 });

const formattedApplications = applications.map((application) => {
  const app = application.toObject();
  const student = app.studentId || {};
  const snapshot = app.studentSnapshot || {};

  return {
    ...app,
    studentSnapshot: {
      ...snapshot,
      phone:
        snapshot.phone ||
        student.phone ||
        student.phoneNumber ||
        "",
    },
  };
});

return res.json(formattedApplications);



  } catch (err) {
    console.error("Fetch applications error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


app.put(
  "/api/recruiter/application/:applicationId/status",
  authMiddleware,
  async (req, res) => {
    try {
      if (req.user.role !== "recruiter") {
        return res.status(403).json({ message: "Only recruiters allowed" });
      }

      const { status } = req.body;

      const allowedStatuses = [
        "applied",
        "reviewing",
        "shortlisted",
        "rejected",
        "selected",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status value" });
      }

      const recruiter = await Recruiter.findById(req.user.id);
      if (!recruiter) {
        return res.status(404).json({ message: "Recruiter not found" });
      }

      const application = await JobApplication.findById(req.params.applicationId);
      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }

      const job = await Job.findOne({
        _id: application.jobId,
        recruiterId: recruiter._id,
      });

      if (!job) {
        return res.status(403).json({ message: "Access denied" });
      }

      application.status = status;
      await application.save();



      // Create a Messages conversation when the candidate is selected.
if (status === "selected") {
  try {
    const conversation =
      await RecruiterStudentConversation.findOneAndUpdate(
        {
          studentId: application.studentId,
          recruiterId: recruiter._id,
        },
        {
          $set: {
            deletedByStudent: false,
            deletedByRecruiter: false,
          },
          $setOnInsert: {
            studentId: application.studentId,
            recruiterId: recruiter._id,
            lastMessageAt: new Date(),
            lastMessage: "",
          },
        },
        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true,
        }
      );

    // Refresh the recruiter's Messages list.
    io.to(`user:recruiter:${recruiter._id}`).emit(
      "recruiter_student_conversation_updated",
      {
        conversationId: String(conversation._id),
      }
    );

    // Notify the student too.
    io.to(`user:student:${application.studentId}`).emit(
      "recruiter_student_conversation_updated",
      {
        conversationId: String(conversation._id),
      }
    );
  } catch (chatError) {
    console.error("Create selected candidate conversation:", chatError);
  }
}



      await createNotification({
  receiverId: application.studentId,
  receiverModel: "User",
  senderId: recruiter._id,
  senderModel: "Recruiter",
  type: "application_status",
  title: "Application updated",
  message: `Your application status changed to ${status}`,
  applicationId: application._id,
});



      return res.json({
        message: `Application marked as ${status}`,
        application,
      });
    } catch (err) {
      console.error("Update application status error:", err);
      return res.status(500).json({ message: err.message || "Server error" });
    }
  }
);




app.get("/api/recruiter/dashboard-stats", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ message: "Only recruiters allowed" });
    }

    const recruiter = await Recruiter.findById(req.user.id);
    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const jobs = await Job.find({ recruiterId: req.user.id }).lean();
    const jobIds = jobs.map((j) => j._id);

    const [
      totalApplications,
      shortlisted,
      reviewing,
      rejected,
      selected,
      recentRaw,
    ] = await Promise.all([
      JobApplication.countDocuments({ jobId: { $in: jobIds } }),
      JobApplication.countDocuments({ jobId: { $in: jobIds }, status: "shortlisted" }),
      JobApplication.countDocuments({ jobId: { $in: jobIds }, status: "reviewing" }),
      JobApplication.countDocuments({ jobId: { $in: jobIds }, status: "rejected" }),
      JobApplication.countDocuments({ jobId: { $in: jobIds }, status: "selected" }),
      JobApplication.find({ jobId: { $in: jobIds } })
        .populate("jobId", "title department location")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const recentApplications = recentRaw.map((app) => ({
      _id: app._id,
      status: app.status,
      appliedAt: app.createdAt,
      jobTitle: app.jobId?.title || "",
      jobDepartment: app.jobId?.department || "",
      jobLocation: app.jobId?.location || "",
      studentSnapshot: app.studentSnapshot || {},
    }));

    return res.json({
      totalApplications,
      shortlisted,
      reviewing,
      rejected,
      selected,
      hired: selected,
      aiMatches: totalApplications,
      totalJobs: jobs.length,
      publishedJobs: jobs.filter((j) => j.status === "published").length,
      recentApplications,
    });
  } catch (err) {
    console.error("Dashboard stats error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

app.get("/api/student/my-applications", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students allowed" });
    }

    const applications = await JobApplication.find({ studentId: req.user.id })
      .populate({
        path: "jobId",
        populate: {
          path: "recruiterId",
          select: "name company email",
        },
      })
      .sort({ createdAt: -1 });

    const formatted = applications
      .filter((app) => app.jobId)
      .map((app) => ({
        _id: app._id,
        status: app.status,
        appliedAt: app.createdAt,
        atsResumeHtml: app.atsResumeHtml || "",
        studentSnapshot: app.studentSnapshot || {},

        job: {
          _id: app.jobId._id,
          title: app.jobId.title || "",
          department: app.jobId.department || "",
          location: app.jobId.location || "",
          salaryRange: app.jobId.salaryRange || "",
          jobType: app.jobId.jobType || "",
          experienceLevel: app.jobId.experienceLevel || "",
          educationLevels: app.jobId.educationLevels || [],
          skills: app.jobId.skills || [],
          description: app.jobId.description || "",
          responsibilities: app.jobId.responsibilities || [],
          qualifications: app.jobId.qualifications || [],
          benefits: app.jobId.benefits || [],
          imageUrl: app.jobId.imageUrl || "",
          imageFile: app.jobId.imageFile || "",
          recruiter: {
            name: app.jobId.recruiterId?.name || "",
            company: app.jobId.recruiterId?.company || "Company Name",
            email: app.jobId.recruiterId?.email || "",
          },
        },
      }));

    return res.json(formatted);
  } catch (err) {
    console.error("Fetch student applications error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});





app.get(
  "/api/recruiter/analytics",
  authMiddleware,
  async (req, res) => {
    try {
      // ==================================================
      // 1. CHECK RECRUITER
      // ==================================================

      if (req.user.role !== "recruiter") {
        return res.status(403).json({
          message: "Only recruiters allowed",
        });
      }

      const recruiter = await Recruiter.findById(req.user.id);

      if (!recruiter) {
        return res.status(404).json({
          message: "Recruiter not found",
        });
      }

      // ==================================================
      // 2. GET RECRUITER JOBS
      // ==================================================

      const jobs = await Job.find({
        recruiterId: req.user.id,
      }).lean();

      const jobIds = jobs.map((job) => job._id);

      // ==================================================
      // 3. IF NO JOBS
      // ==================================================

      if (jobIds.length === 0) {
        return res.json({
          totalApplications: 0,
          totalJobs: 0,
          publishedJobs: 0,

          shortlisted: 0,
          reviewing: 0,
          rejected: 0,
          selected: 0,
          hired: 0,

          aiMatches: 0,

          timeToHire: {
            average: null,
            fastest: null,
            slowest: null,
            totalHiresWithDates: 0,
          },

          applicationsOverTime: [],
          sourceBreakdown: [],
          sourcePerformance: [],
          departmentBreakdown: [],
          recentApplications: [],
        });
      }

      // ==================================================
      // 4. GET ALL APPLICATIONS
      // ==================================================

      const applications = await JobApplication.find({
        jobId: {
          $in: jobIds,
        },
      })
        .populate(
          "jobId",
          "title department location"
        )
        .sort({
          createdAt: 1,
        })
        .lean();

      // ==================================================
      // 5. HELPER
      // ==================================================

      const isHired = (application) => {
        return (
          application.status === "selected" ||
          application.status === "hired"
        );
      };

      // ==================================================
      // 6. BASIC COUNTS
      // ==================================================

      const totalApplications =
        applications.length;

      const totalJobs =
        jobs.length;

      const publishedJobs =
        jobs.filter(
          (job) =>
            job.status === "published"
        ).length;

      const shortlisted =
        applications.filter(
          (application) =>
            application.status ===
            "shortlisted"
        ).length;

      const reviewing =
        applications.filter(
          (application) =>
            application.status ===
            "reviewing"
        ).length;

      const rejected =
        applications.filter(
          (application) =>
            application.status ===
            "rejected"
        ).length;

      const selected =
        applications.filter(
          (application) =>
            isHired(application)
        ).length;

      const hired = selected;

      // ==================================================
      // 7. APPLICATIONS OVER TIME
      // ==================================================

      const monthlyData = {};

      applications.forEach((application) => {
        const applicationDate =
          application.createdAt ||
          application.appliedAt;

        if (!applicationDate) {
          return;
        }

        const date =
          new Date(applicationDate);

        if (
          Number.isNaN(
            date.getTime()
          )
        ) {
          return;
        }

        const year =
          date.getFullYear();

        const month =
          date.getMonth();

        const key =
          `${year}-${String(
            month + 1
          ).padStart(2, "0")}`;

        if (!monthlyData[key]) {
          monthlyData[key] = {
            month:
              date.toLocaleString(
                "en-US",
                {
                  month: "short",
                  year: "numeric",
                }
              ),

            applications: 0,

            hired: 0,

            sortDate:
              new Date(
                year,
                month,
                1
              ).getTime(),
          };
        }

        monthlyData[key]
          .applications += 1;

        if (
          isHired(application)
        ) {
          monthlyData[key]
            .hired += 1;
        }
      });

      const applicationsOverTime =
        Object.values(
          monthlyData
        )
          .sort(
            (a, b) =>
              a.sortDate -
              b.sortDate
          )
          .map((item) => ({
            month:
              item.month,

            applications:
              Number(
                item.applications
              ),

            hired:
              Number(
                item.hired
              ),
          }));

      // ==================================================
      // 8. APPLICATION SOURCE
      // ==================================================

      const sourceCounts = {};

      applications.forEach(
        (application) => {
          const source =
            application.source ||
            application.applicationSource ||
            application.jobSource ||
            application.studentSnapshot
              ?.source ||
            "Direct Application";

          const sourceName =
            String(source).trim();

          if (!sourceName) {
            return;
          }

          sourceCounts[
            sourceName
          ] =
            (sourceCounts[
              sourceName
            ] || 0) + 1;
        }
      );

      const sourceTotal =
        Object.values(
          sourceCounts
        ).reduce(
          (sum, value) =>
            sum + value,
          0
        );

      const sourceBreakdown =
        Object.entries(
          sourceCounts
        )
          .map(
            ([source, count]) => ({
              source,

              count:
                Number(count),

              percentage:
                sourceTotal > 0
                  ? Number(
                      (
                        (count /
                          sourceTotal) *
                        100
                      ).toFixed(1)
                    )
                  : 0,
            })
          )
          .sort(
            (a, b) =>
              b.count -
              a.count
          );

      // ==================================================
      // 9. SOURCE PERFORMANCE
      // ==================================================

      const sourcePerformanceMap =
        {};

      applications.forEach(
        (application) => {
          const source =
            application.source ||
            application.applicationSource ||
            application.jobSource ||
            application.studentSnapshot
              ?.source ||
            "Direct Application";

          const sourceName =
            String(source).trim();

          if (!sourceName) {
            return;
          }

          if (
            !sourcePerformanceMap[
              sourceName
            ]
          ) {
            sourcePerformanceMap[
              sourceName
            ] = {
              source:
                sourceName,

              applications: 0,

              hired: 0,
            };
          }

          sourcePerformanceMap[
            sourceName
          ].applications += 1;

          if (
            isHired(application)
          ) {
            sourcePerformanceMap[
              sourceName
            ].hired += 1;
          }
        }
      );

      const sourcePerformance =
        Object.values(
          sourcePerformanceMap
        )
          .map((item) => ({
            source:
              item.source,

            applications:
              Number(
                item.applications
              ),

            hired:
              Number(
                item.hired
              ),

            conversionRate:
              item.applications >
              0
                ? Number(
                    (
                      (item.hired /
                        item.applications) *
                      100
                    ).toFixed(1)
                  )
                : 0,
          }))
          .sort(
            (a, b) =>
              b.applications -
              a.applications
          );

      // ==================================================
      // 10. DEPARTMENT BREAKDOWN
      // ==================================================

      const departmentMap = {};

      applications.forEach(
        (application) => {
          const department =
            application.jobId
              ?.department ||
            application.department ||
            "Other";

          const departmentName =
            String(
              department
            ).trim() ||
            "Other";

          if (
            !departmentMap[
              departmentName
            ]
          ) {
            departmentMap[
              departmentName
            ] = {
              department:
                departmentName,

              applications: 0,

              hired: 0,
            };
          }

          departmentMap[
            departmentName
          ].applications += 1;

          if (
            isHired(application)
          ) {
            departmentMap[
              departmentName
            ].hired += 1;
          }
        }
      );

      const departmentBreakdown =
        Object.values(
          departmentMap
        ).sort(
          (a, b) =>
            b.applications -
            a.applications
        );

      // ==================================================
      // 11. TIME TO HIRE
      // ==================================================

      const timeToHireValues = [];

      applications.forEach(
        (application) => {
          if (
            !isHired(application)
          ) {
            return;
          }

          const appliedDate =
            application.createdAt ||
            application.appliedAt;

          const hiredDate =
            application.selectedAt ||
            application.hiredAt ||
            application.hiringDate ||
            application.updatedAt;

          if (
            !appliedDate ||
            !hiredDate
          ) {
            return;
          }

          const start =
            new Date(
              appliedDate
            );

          const end =
            new Date(
              hiredDate
            );

          if (
            Number.isNaN(
              start.getTime()
            ) ||
            Number.isNaN(
              end.getTime()
            )
          ) {
            return;
          }

          const days =
            (
              end.getTime() -
              start.getTime()
            ) /
            (
              1000 *
              60 *
              60 *
              24
            );

          if (days >= 0) {
            timeToHireValues.push(
              days
            );
          }
        }
      );

      let timeToHire = {
        average: null,
        fastest: null,
        slowest: null,
        totalHiresWithDates: 0,
      };

      if (
        timeToHireValues.length >
        0
      ) {
        const average =
          timeToHireValues.reduce(
            (sum, value) =>
              sum + value,
            0
          ) /
          timeToHireValues.length;

        timeToHire = {
          average:
            Math.round(
              average
            ),

          fastest:
            Math.round(
              Math.min(
                ...timeToHireValues
              )
            ),

          slowest:
            Math.round(
              Math.max(
                ...timeToHireValues
              )
            ),

          totalHiresWithDates:
            timeToHireValues.length,
        };
      }

      // ==================================================
      // 12. RECENT APPLICATIONS
      // ==================================================

      const recentApplications =
        applications
          .slice()
          .sort(
            (a, b) =>
              new Date(
                b.createdAt ||
                b.appliedAt
              ) -
              new Date(
                a.createdAt ||
                a.appliedAt
              )
          )
          .slice(0, 10)
          .map(
            (application) => ({
              _id:
                application._id,

              status:
                application.status,

              appliedAt:
                application.createdAt ||
                application.appliedAt,

              jobTitle:
                application.jobId
                  ?.title || "",

              jobDepartment:
                application.jobId
                  ?.department ||
                application.department ||
                "",

              jobLocation:
                application.jobId
                  ?.location || "",

              studentSnapshot:
                application.studentSnapshot ||
                {},
            })
          );

      // ==================================================
      // 13. AI MATCHES
      // ==================================================
      //
      // Until the actual AI-match field is confirmed,
      // use total applications.
      //
      // This prevents the dashboard from showing
      // undefined/null.
      //

      const aiMatches =
        totalApplications;

      // ==================================================
      // 14. FINAL RESPONSE
      // ==================================================

      const analytics = {
        totalApplications,

        totalJobs,

        publishedJobs,

        shortlisted,

        reviewing,

        rejected,

        selected,

        hired,

        aiMatches,

        timeToHire,

        applicationsOverTime,

        sourceBreakdown,

        sourcePerformance,

        departmentBreakdown,

        recentApplications,
      };

      // ==================================================
      // 15. DEBUG LOG
      // ==================================================

      console.log(
        "\n======================================"
      );

      console.log(
        "RECRUITER ANALYTICS"
      );

      console.log(
        "Recruiter:",
        req.user.id
      );

      console.log(
        "Total Jobs:",
        totalJobs
      );

      console.log(
        "Published Jobs:",
        publishedJobs
      );

      console.log(
        "Total Applications:",
        totalApplications
      );

      console.log(
        "Shortlisted:",
        shortlisted
      );

      console.log(
        "Reviewing:",
        reviewing
      );

      console.log(
        "Rejected:",
        rejected
      );

      console.log(
        "Hired:",
        hired
      );

      console.log(
        "Applications Over Time:",
        JSON.stringify(
          applicationsOverTime,
          null,
          2
        )
      );

      console.log(
        "Source Breakdown:",
        JSON.stringify(
          sourceBreakdown,
          null,
          2
        )
      );

      console.log(
        "Department Breakdown:",
        JSON.stringify(
          departmentBreakdown,
          null,
          2
        )
      );

      console.log(
        "Time To Hire:",
        JSON.stringify(
          timeToHire,
          null,
          2
        )
      );

      console.log(
        "======================================\n"
      );

      return res.json(
        analytics
      );
    } catch (error) {
      console.error(
        "Recruiter analytics error:",
        error
      );

      return res.status(500).json({
        message:
          error.message ||
          "Failed to load recruiter analytics",
      });
    }
  }
);
















// ================= RECRUITER SETTINGS =================




// GET recruiter settings/profile
app.get("/api/recruiter/settings", authMiddleware, recruiterOnly, async (req, res) => {
  try {
    const recruiter = await Recruiter.findById(req.user.id).select("-password -otp -otpExpiry");

    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    return res.json({
      recruiter: {
        _id: recruiter._id,
        name: recruiter.name || "",
        email: recruiter.email || "",
        company: recruiter.company || "",
        phone: recruiter.phone || "",
      },
    });
  } catch (err) {
    console.error("Get recruiter settings error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// UPDATE recruiter company / email / phone
app.put("/api/recruiter/settings", authMiddleware, recruiterOnly, async (req, res) => {
  try {
    const { company, email, phone } = req.body;

    const recruiter = await Recruiter.findById(req.user.id);

    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    // email validation + uniqueness
    if (email && email.trim() !== recruiter.email) {
      const cleanedEmail = email.trim().toLowerCase();

      const emailExistsInRecruiter = await Recruiter.findOne({
        email: cleanedEmail,
        _id: { $ne: recruiter._id },
      });

      if (emailExistsInRecruiter) {
        return res.status(400).json({ message: "Email already exists as recruiter" });
      }

      const emailExistsInStudent = await UserModel.findOne({ email: cleanedEmail });
      if (emailExistsInStudent) {
        return res.status(400).json({ message: "This email already exists as student" });
      }

      recruiter.email = cleanedEmail;
    }

    if (company !== undefined) {
      recruiter.company = company.trim();
    }

    if (phone !== undefined) {
      recruiter.phone = phone.trim();
    }

    await recruiter.save();

    return res.json({
      message: "Recruiter settings updated successfully",
      recruiter: {
        _id: recruiter._id,
        name: recruiter.name || "",
        email: recruiter.email || "",
        company: recruiter.company || "",
        phone: recruiter.phone || "",
      },
    });
  } catch (err) {
    console.error("Update recruiter settings error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// CHANGE recruiter password
app.put("/api/recruiter/change-password", authMiddleware, recruiterOnly, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "Current password, new password and confirm password are required",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message: "Password must contain uppercase, lowercase & special character",
      });
    }

    const recruiter = await Recruiter.findById(req.user.id);

    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, recruiter.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    recruiter.password = hashedPassword;

    await recruiter.save();

    return res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("Recruiter change password error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});























const FriendRequestSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected"],
    default: "pending"
  }
}, { timestamps: true });

const FriendRequest = mongoose.model("FriendRequest", FriendRequestSchema);

















const getProfileMediaUrl = (value) => {
  if (!value) return "";

  // Return the value if it is already a URL.
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  // Convert R2 object key into public URL.
  return createPublicUrl(value);
};








const buildProfileResponse = (user, postsContent = [], reelsContent = []) => {
  return {
    _id: user._id,
    name: user.name || "",
    headline: user.headline || "",
    location: user.location || "",
    openTo: user.openTo || "Open to Work",
    profileType: user.profileType || "Student",
    mainSkills: Array.isArray(user.mainSkills) ? user.mainSkills : [],
    noticePeriod: user.noticePeriod || "Immediate",
    yearsOfExperience: user.yearsOfExperience || "",
    preferredLocations: Array.isArray(user.preferredLocations) ? user.preferredLocations : [],
    connections: Array.isArray(user.connections) ? user.connections.length : 0,
    followers: Array.isArray(user.followers) ? user.followers.length : 0,
    recruiterViews: Array.isArray(user.recruiterProfileViews)
      ? user.recruiterProfileViews.length
      : 0,
    about: user.about || "",
    careerGoal: user.careerGoal || "",
    avatar: getProfileMediaUrl(user.avatar),
    coverImage: getProfileMediaUrl(user.coverImage),
    introVideoUrl: getProfileMediaUrl(user.introVideoUrl),
    introVideoViews: user.introVideoViews || 0,
    skills: Array.isArray(user.skills) ? user.skills : [],
    topSkill: user.topSkill || "",
    bestArea: user.bestArea || "",
    experience: Array.isArray(user.experience) ? user.experience : [],
    projects: Array.isArray(user.projects) ? user.projects : [],
    education: Array.isArray(user.education) ? user.education : [],

    // Actual published content from Post collection
    reelsContent,
    postsContent,

    // Achievements remain in User collection
    achievements: Array.isArray(user.achievements) ? user.achievements : [],
  };
};

app.get(
  "/api/student/profile/me",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const user = await UserModel.findById(req.user.id).select(
        "-password -otp -resetToken -resetTokenExpiry"
      );

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      const publishedContent = await Post.find({
        userId: user._id,
        postCategory: { $in: ["post", "reel"] },
      }).sort({ createdAt: -1 });

      const postsContent = [];
      const reelsContent = [];

      publishedContent.forEach((post) => {
        const item = post.toObject();

        const formattedItem = {
          ...item,
          id: String(item._id),
          title: item.content || "",
          content: item.content || "",
          imageUrl: getMediaPublicUrl(item.imageUrl),
          videoUrl: getMediaPublicUrl(item.videoUrl),
          thumbnail: getMediaPublicUrl(item.thumbnail),
          profileImage: getMediaPublicUrl(item.profileImage),
          type: item.postCategory === "reel" ? "reel" : "post",
        };

        if (item.postCategory === "reel") {
          reelsContent.push(formattedItem);
        } else {
          postsContent.push(formattedItem);
        }
      });

      return res.json({
        profile: buildProfileResponse(
          user,
          postsContent,
          reelsContent
        ),
      });
    } catch (err) {
      console.error("Get my profile error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);





app.put("/api/student/profile/me", authMiddleware, studentOnly, async (req, res) => {
  try {
    const {
      name,
      headline,
      location,
      openTo,
      profileType,
      mainSkills,
      noticePeriod,
      yearsOfExperience,
      preferredLocations,
      about,
      careerGoal,
      skills,
      topSkill,
      bestArea,
      experience,
      projects,
      education,
      achievements,
    } = req.body;

    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    user.name = name ?? user.name;
    user.headline = headline ?? "";
    user.location = location ?? "";
    user.openTo = openTo ?? "Open to Work";
    user.profileType = profileType ?? "Student";
    user.mainSkills = Array.isArray(mainSkills) ? mainSkills.slice(0, 6) : [];
    user.noticePeriod = noticePeriod ?? "Immediate";
    user.yearsOfExperience = yearsOfExperience ?? "";
    user.preferredLocations = Array.isArray(preferredLocations)
      ? preferredLocations.slice(0, 3)
      : [];
    user.about = about ?? "";
    user.careerGoal = careerGoal ?? "";
    user.skills = Array.isArray(skills) ? skills : [];
    user.topSkill = topSkill ?? "";
    user.bestArea = bestArea ?? "";
    user.experience = Array.isArray(experience) ? experience : [];
    user.projects = Array.isArray(projects) ? projects : [];
    user.education = Array.isArray(education) ? education : [];

    // Achievements remain stored in the User document.
    user.achievements = Array.isArray(achievements)
      ? achievements
      : [];

    await user.save();

    recommender.onUserUpsert(user);

    // Get actual published posts and reels from the Post collection.
    const publishedContent = await Post.find({
      userId: user._id,
      postCategory: { $in: ["post", "reel"] },
    }).sort({ createdAt: -1 });

    const postsContent = [];
    const reelsContent = [];

    publishedContent.forEach((post) => {
      const item = post.toObject();

      const formattedItem = {
        ...item,
        id: String(item._id),
        title: item.content || "",
        content: item.content || "",
        imageUrl: getMediaPublicUrl(item.imageUrl),
        videoUrl: getMediaPublicUrl(item.videoUrl),
        thumbnail: getMediaPublicUrl(item.thumbnail),
        profileImage: getMediaPublicUrl(item.profileImage),
        type: item.postCategory === "reel" ? "reel" : "post",
      };

      if (item.postCategory === "reel") {
        reelsContent.push(formattedItem);
      } else {
        postsContent.push(formattedItem);
      }
    });

    return res.json({
      message: "Profile updated successfully",
      profile: buildProfileResponse(user, postsContent, reelsContent),
    });
  } catch (err) {
    console.error("Update profile/me error:", err);
    return res.status(500).json({
      message: err.message || "Server error",
    });
  }
});



app.post(
  "/api/recruiter/view-student-profile/:studentId",
  authMiddleware,
  async (req, res) => {
    try {
      if (!req.user || req.user.role !== "recruiter") {
        return res.status(403).json({ message: "Only recruiters allowed" });
      }

      const student = await UserModel.findById(req.params.studentId);

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      if (!Array.isArray(student.recruiterProfileViews)) {
        student.recruiterProfileViews = [];
      }

      const alreadyViewed = student.recruiterProfileViews.some(
        (item) => String(item.recruiterId) === String(req.user.id)
      );

      if (!alreadyViewed) {
        student.recruiterProfileViews.push({
          recruiterId: req.user.id,
          viewedAt: new Date(),
        });

        await student.save();
      }

      return res.json({
        message: "Profile view tracked successfully",
        recruiterViews: student.recruiterProfileViews.length,
      });
    } catch (err) {
      console.error("Track recruiter profile view error:", err);
      return res.status(500).json({ message: err.message || "Server error" });
    }
  }
);







































/*app.get("/api/student/profile/:id", authMiddleware, studentOnly, async (req, res) => {
  try {
    cById(req.params.id).select(
      "-password -otp -resetToken -resetTokenExpiry"
    );

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.json({
      message: "Student profile fetched successfully",
      profile: buildProfileResponse(user),
    });
  } catch (err) {
    console.error("Get profile by id error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});*/ 




// GET STUDENT PROFILE BY ID (for recruiter view)




// GET STUDENT PROFILE BY ID







/*app.get("/api/student/profile/:id", authMiddleware, async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id).select(
      "-password -otp -resetToken -resetTokenExpiry"
    );

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.json({
      profile: {
        _id: user._id,
        name: user.name || "",
        headline: user.headline || "",
        location: user.location || "",
        openTo: user.openTo || "Open to Work",
        profileType: user.profileType || "Student",
        mainSkills: user.mainSkills || [],
        noticePeriod: user.noticePeriod || "Immediate",
        yearsOfExperience: user.yearsOfExperience || "",
        preferredLocations: user.preferredLocations || [],
        connections: user.connections?.length || 0,
        followers: user.followers?.length || 0,
        recruiterViews: user.recruiterProfileViews?.length || 0,

        about: user.about || "",
        careerGoal: user.careerGoal || "",

        // Convert R2 keys into public URLs
        avatar: getMediaPublicUrl(user.avatar),
        coverImage: getMediaPublicUrl(user.coverImage),
        introVideoUrl: getMediaPublicUrl(user.introVideoUrl),

        introVideoDuration: user.introVideoDuration || "",
        introVideoViews: user.introVideoViews || 0,

        skills: user.skills || [],
        topSkill: user.topSkill || "",
        bestArea: user.bestArea || "",
        experience: user.experience || [],
        projects: user.projects || [],
        education: user.education || [],
        reelsContent: user.reelsContent || [],
        postsContent: user.postsContent || [],
        achievements: user.achievements || [],
      },
    });
  } catch (err) {
    console.error("Get student profile error:", err);
    res.status(500).json({
      message: err.message || "Server error",
    });
  }
});*/



















































// GET STUDENT PROFILE BY ID
app.get(
  "/api/student/profile/:id",
  authMiddleware,
  async (req, res) => {
    try {
      const user = await UserModel.findById(req.params.id).select(
        "-password -otp -resetToken -resetTokenExpiry"
      );

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      // Fetch actual published posts and reels
      const publishedContent = await Post.find({
        userId: user._id,
        $or: [
          { postCategory: "post" },
          { postCategory: "reel" },
        ],
      }).sort({ createdAt: -1 });

      const postsContent = [];
      const reelsContent = [];

      publishedContent.forEach((post) => {
        const item = post.toObject();

        const formattedItem = {
          ...item,
          id: String(item._id),
          title: item.content || "",
          content: item.content || "",
          imageUrl: getMediaPublicUrl(item.imageUrl),
          videoUrl: getMediaPublicUrl(item.videoUrl),
          thumbnail: getMediaPublicUrl(item.thumbnail),
          profileImage: getMediaPublicUrl(item.profileImage),
          type: item.postCategory === "reel" ? "reel" : "post",
        };

        if (item.postCategory === "reel") {
          reelsContent.push(formattedItem);
        } else {
          postsContent.push(formattedItem);
        }
      });

      return res.json({
        profile: {
          _id: user._id,
          name: user.name || "",
          headline: user.headline || "",
          location: user.location || "",
          openTo: user.openTo || "Open to Work",
          profileType: user.profileType || "Student",
          mainSkills: user.mainSkills || [],
          noticePeriod: user.noticePeriod || "Immediate",
          yearsOfExperience: user.yearsOfExperience || "",
          preferredLocations: user.preferredLocations || [],
          connections: user.connections?.length || 0,
          followers: user.followers?.length || 0,
          recruiterViews: user.recruiterProfileViews?.length || 0,

          about: user.about || "",
          careerGoal: user.careerGoal || "",

          avatar: getMediaPublicUrl(user.avatar),
          coverImage: getMediaPublicUrl(user.coverImage),
          introVideoUrl: getMediaPublicUrl(user.introVideoUrl),

          introVideoDuration: user.introVideoDuration || "",
          introVideoViews: user.introVideoViews || 0,

          skills: user.skills || [],
          topSkill: user.topSkill || "",
          bestArea: user.bestArea || "",
          experience: user.experience || [],
          projects: user.projects || [],
          education: user.education || [],

          // Actual published content
          reelsContent,
          postsContent,

          // Keep existing achievements
          achievements: user.achievements || [],
        },
      });
    } catch (err) {
      console.error("Get student profile error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);



app.post("/api/student/apply/:jobId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { atsResumeHtml } = req.body;

    const student = await UserModel.findById(req.user.id).select("-password");
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const job = await Job.findById(req.params.jobId).populate("recruiterId");
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.status !== "published") {
      return res.status(400).json({ message: "This job is not open for applications" });
    }

    const alreadyApplied = await JobApplication.findOne({
      jobId: job._id,
      studentId: student._id,
    });

    if (alreadyApplied) {
      return res.status(400).json({ message: "You already applied for this job" });
    }

    const application = await JobApplication.create({
      jobId: job._id,
      recruiterId: job.recruiterId._id,
      studentId: student._id,
      atsResumeHtml: atsResumeHtml || "",
      studentSnapshot: {
        name: student.name || "",
        email: student.email || "",
        phone:
      student.phone ||
      student.phoneNumber ||
      "",
        headline: student.headline || "",
        location: student.location || "",
        about: student.about || "",
        careerGoal: student.careerGoal || "",
        avatar: getMediaPublicUrl(student.avatar),
coverImage: getMediaPublicUrl(student.coverImage),
introVideoUrl: getMediaPublicUrl(student.introVideoUrl),
        introVideoDuration: student.introVideoDuration || "",
        introVideoViews: student.introVideoViews || 0,
        mainSkills: Array.isArray(student.mainSkills) ? student.mainSkills : [],
        skills: Array.isArray(student.skills) ? student.skills : [],
        topSkill: student.topSkill || "",
        bestArea: student.bestArea || "",
        noticePeriod: student.noticePeriod || "Immediate",
        yearsOfExperience: student.yearsOfExperience || "",
        preferredLocations: Array.isArray(student.preferredLocations) ? student.preferredLocations : [],
        experience: Array.isArray(student.experience) ? student.experience : [],
        education: Array.isArray(student.education) ? student.education : [],
        projects: Array.isArray(student.projects) ? student.projects : [],
      },
    });

    return res.status(201).json({
      message: "Applied successfully",
      application,
    });
  } catch (err) {
    console.error("Apply job error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});




















app.post("/api/student/request/:receiverId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = req.params.receiverId;

    if (senderId === receiverId) {
      return res.status(400).json({ message: "You cannot send request to yourself" });
    }

    const sender = await UserModel.findById(senderId);
    const receiver = await UserModel.findById(receiverId);

    if (!sender || !receiver) {
      return res.status(404).json({ message: "Student not found" });
    }

    const alreadyConnected = sender.connections.some(
      (id) => id.toString() === receiverId
    );

    if (alreadyConnected) {
      return res.status(400).json({ message: "Already connected" });
    }

    const existingRequest = await FriendRequest.findOne({
      sender: senderId,
      receiver: receiverId,
      status: "pending"
    });

    if (existingRequest) {
      return res.status(400).json({ message: "Request already sent" });
    }

    const reversePending = await FriendRequest.findOne({
      sender: receiverId,
      receiver: senderId,
      status: "pending"
    });

    if (reversePending) {
      return res.status(400).json({ message: "This user already sent you a request" });
    }

    const request = await FriendRequest.create({
      sender: senderId,
      receiver: receiverId
    });

    await createNotification({
  receiverId: receiver._id,
  receiverModel: "User",
  senderId: sender._id,
  senderModel: "User",
  type: "friend_request",
  title: "New connection request",
  message: `${sender.name || "Someone"} sent you a connection request`,
  requestId: request._id,
});

    res.status(201).json({
      message: "Friend request sent successfully",
      request
    });
  } catch (err) {
    console.error("Send request error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.get("/api/student/requests/incoming", authMiddleware, studentOnly, async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      receiver: req.user.id,
      status: "pending"
    })
      .populate("sender", "name email profileImage headline")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    console.error("Incoming requests error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.get("/api/student/requests/outgoing", authMiddleware, studentOnly, async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      sender: req.user.id,
      status: "pending"
    })
      .populate("receiver", "name email profileImage headline")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    console.error("Outgoing requests error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



app.put("/api/student/request/accept/:requestId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.receiver.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed to accept this request" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({ message: "Request already handled" });
    }

    request.status = "accepted";
    await request.save();

    const sender = await UserModel.findById(request.sender);
    const receiver = await UserModel.findById(request.receiver);

    if (!sender || !receiver) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!sender.connections.includes(receiver._id)) {
      sender.connections.push(receiver._id);
    }

    if (!receiver.connections.includes(sender._id)) {
      receiver.connections.push(sender._id);
    }

    if (!sender.following.some((id) => String(id) === String(receiver._id))) {
  sender.following.push(receiver._id);
}

if (!receiver.followers.some((id) => String(id) === String(sender._id))) {
  receiver.followers.push(sender._id);
}

if (!receiver.following.some((id) => String(id) === String(sender._id))) {
  receiver.following.push(sender._id);
}

if (!sender.followers.some((id) => String(id) === String(receiver._id))) {
  sender.followers.push(receiver._id);
}



    await sender.save();
    await receiver.save();

    let conversation = await Conversation.findOne({
      members: { $all: [sender._id, receiver._id], $size: 2 }
    });

    if (!conversation) {
      conversation = await Conversation.create({
        members: [sender._id, receiver._id],
        isAcceptedConnection: true,
            blockedBy: null,
    deletedFor: [],
    lastMessage: "",
    lastMessageType: "text",
    lastMessageSender: null,
    lastMessageAt: new Date(),

      });
    }

    res.json({
      message: "Friend request accepted",
      conversation
    });
  } catch (err) {
    console.error("Accept request error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



app.put("/api/student/request/reject/:requestId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.receiver.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed to reject this request" });
    }

    if (request.status !== "pending") {
      return res.status(400).json({ message: "Request already handled" });
    }

    request.status = "rejected";
    await request.save();

    res.json({ message: "Friend request rejected" });
  } catch (err) {
    console.error("Reject request error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.get("/api/student/connections", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id)
      .populate("connections", "name email profileImage headline");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json(user.connections);
  } catch (err) {
    console.error("Connections error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



app.delete("/api/student/connection/:studentId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.studentId;

    if (String(myId) === String(otherId)) {
      return res.status(400).json({ message: "You cannot remove yourself" });
    }

    const me = await UserModel.findById(myId);
    const other = await UserModel.findById(otherId);

    if (!me || !other) {
      return res.status(404).json({ message: "Student not found" });
    }

    me.connections = (me.connections || []).filter(
      (id) => String(id) !== String(otherId)
    );
    other.connections = (other.connections || []).filter(
      (id) => String(id) !== String(myId)
    );

    me.following = (me.following || []).filter(
      (id) => String(id) !== String(otherId)
    );
    other.followers = (other.followers || []).filter(
      (id) => String(id) !== String(myId)
    );

    me.followers = (me.followers || []).filter(
      (id) => String(id) !== String(otherId)
    );
    other.following = (other.following || []).filter(
      (id) => String(id) !== String(myId)
    );

    await me.save();
    await other.save();

    await FriendRequest.deleteMany({
      $or: [
        { sender: myId, receiver: otherId },
        { sender: otherId, receiver: myId },
      ],
    });

    return res.json({ message: "Connection removed successfully" });
  } catch (err) {
    console.error("Remove connection error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});






app.get("/api/student/search", authMiddleware, studentOnly, async (req, res) => {
  try {
    const query = req.query.query?.trim() || "";

    const currentUser = await UserModel.findById(req.user.id).select("connections");
    if (!currentUser) {
      return res.status(404).json({ message: "Student not found" });
    }

    let filter = {
      role: "student",
      _id: { $ne: req.user.id }
    };

    if (query) {
      filter.name = { $regex: query, $options: "i" };
    }

    const students = await UserModel.find(filter)
      .select("name avatar profileImage headline location college skills connections")
      .sort({ createdAt: -1 });

    const outgoingRequests = await FriendRequest.find({
      sender: req.user.id,
      status: "pending"
    }).select("receiver");

    const outgoingReceiverIds = outgoingRequests.map((item) => String(item.receiver));
    const myConnectionIds = (currentUser.connections || []).map((id) => String(id));

    const formattedStudents = students.map((student) => ({
      _id: student._id,
      name: student.name || "",
      avatar: student.avatar || "",
      profileImage: student.profileImage || "",
      headline: student.headline || "",
      location: student.location || "",
      college: student.college || "",
      skills: student.skills || [],
      isConnected: myConnectionIds.includes(String(student._id)),
      isRequested: outgoingReceiverIds.includes(String(student._id)),
    }));

    res.json(formattedStudents);
  } catch (err) {
    console.error("Search students error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



// ================= FOLLOWING LIST =================
app.get("/api/student/following", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id)
      .populate("following", "name email avatar headline location");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.json({
      count: user.following?.length || 0,
      following: user.following || [],
    });
  } catch (err) {
    console.error("Following list error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// ================= FOLLOWERS LIST =================
app.get("/api/student/followers", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id)
      .populate("followers", "name email avatar headline location");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.json({
      count: user.followers?.length || 0,
      followers: user.followers || [],
    });
  } catch (err) {
    console.error("Followers list error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// ================= UNFOLLOW / REMOVE FOLLOWING =================
app.delete("/api/student/following/:studentId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.studentId;

    const me = await UserModel.findById(myId);
    const other = await UserModel.findById(otherId);

    if (!me || !other) {
      return res.status(404).json({ message: "Student not found" });
    }

    me.following = (me.following || []).filter(
      (id) => String(id) !== String(otherId)
    );

    other.followers = (other.followers || []).filter(
      (id) => String(id) !== String(myId)
    );

    await me.save();
    await other.save();

    return res.json({ message: "Unfollowed successfully" });
  } catch (err) {
    console.error("Unfollow error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// ================= REMOVE FOLLOWER =================
app.delete("/api/student/follower/:studentId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const myId = req.user.id;
    const otherId = req.params.studentId;

    const me = await UserModel.findById(myId);
    const other = await UserModel.findById(otherId);

    if (!me || !other) {
      return res.status(404).json({ message: "Student not found" });
    }

    me.followers = (me.followers || []).filter(
      (id) => String(id) !== String(otherId)
    );

    other.following = (other.following || []).filter(
      (id) => String(id) !== String(myId)
    );

    await me.save();
    await other.save();

    return res.json({ message: "Follower removed successfully" });
  } catch (err) {
    console.error("Remove follower error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


// ================= conversation =================//


const ReplySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    text: {
      type: String,
      required: true,
      trim: true,
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);
















const CommentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    text: {
      type: String,
      required: true,
      trim: true,
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    replies: [ReplySchema],
  },
  {
    timestamps: true,
  }
);



// Extract hashtags from free text. Preserves the original case of the first
// occurrence so the UI can display `#ReactJS` even when matching is case-insensitive.
/*function extractHashtags(text) {
  if (!text || typeof text !== "string") return [];
  const matches = text.match(/#[A-Za-z0-9_]{2,50}/g) || [];
  const seen = new Set();
  const out = [];
  for (const m of matches) {
    const key = m.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(m);
    }
  }
  return out;
}*/


function extractHashtags(text) {
  if (!text || typeof text !== "string") return [];

  const matches = text.match(/#[A-Za-z0-9_]{2,50}/g) || [];

  const seen = new Set();
  const out = [];

  for (const m of matches) {
    const tag = m.toLowerCase();

    if (!seen.has(tag)) {
      seen.add(tag);
      out.push(tag);   // <-- store lowercase
    }
  }

  return out;
} 




function formatPostCount(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M posts`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K posts`;
  return `${n} post${n === 1 ? "" : "s"}`;
}








































































const PostSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    author: {
      type: String,
      default: "",
    },
    profileImage: {
      type: String,
      default: "",
    },
    content: {
      type: String,
      default: "",
    },

    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },


    postType: {
      type: String,
      enum: ["text", "image", "video"],
      default: "text",
    },

    // NEW
postCategory: {
  type: String,
  enum: ["post", "reel"],
  default: "post",
},


    imageUrl: {
      type: String,
      default: "",
    },
    videoUrl: {
      type: String,
      default: "",
    },
    thumbnail: {
      type: String,
      default: "",
    },
    duration: {
      type: String,
      default: "",
    },

    cloudinaryPublicId: {
      type: String,
      default: "",
    },
    cloudinaryResourceType: {
      type: String,
      enum: ["image", "video", ""],
      default: "",
    },

    schedule: {
      type: Date,
      default: null,
    },
    
    // Cloudflare R2 media keys
    r2MediaKey: {
      type: String,
      default: "",
    },

    r2ThumbnailKey: {
      type: String,
      default: "",
    },

    r2CoverKey: {
      type: String,
      default: "",
    },

    // True when a reel should also appear in the Posts feed
    sharedToFeed: {
      type: Boolean,
      default: false,
    },

    // Prevent duplicate publishing if the worker retries a job
    mediaJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MediaJob",
      default: null,
    },


    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    comments: [CommentSchema],

    // Hashtags extracted from `content`. Stored with original case; matched
    // case-insensitively by the trending aggregation. Indexed for fast lookup.
    tags: {
      type: [String],
      default: [],
      index: true,
    },
  },
  { timestamps: true }
);

const Post = mongoose.model("Post", PostSchema);

// ---- Trending topics: in-memory cache + one-time backfill ----
// We recompute the trending aggregation at most once every TRENDING_TTL_MS, and
// also bust the cache whenever a new tagged post is created so freshly used
// hashtags surface quickly. For multi-instance deployments this should move to
// Redis, but in-process is sufficient for current scale.
const TRENDING_TTL_MS = 5 * 60 * 1000;
const TRENDING_WINDOW_DAYS = 7;
let trendingCache = { data: null, computedAt: 0 };

function invalidateTrendingCache() {
  trendingCache = { data: null, computedAt: 0 };
}

async function backfillPostTags() {
  try {
    const candidates = await Post.find({
      $and: [
        { $or: [{ tags: { $exists: false } }, { tags: { $size: 0 } }] },
        { content: { $regex: /#[A-Za-z0-9_]{2,50}/ } },
      ],
    }).select("_id content");

    if (!candidates.length) {
      console.log("[trending] No posts need hashtag backfill.");
      return;
    }

    console.log(`[trending] Backfilling hashtags for ${candidates.length} post(s)...`);
    let updated = 0;
    for (const p of candidates) {
      const tags = extractHashtags(p.content);
      if (tags.length > 0) {
        await Post.updateOne({ _id: p._id }, { $set: { tags } });
        updated++;
      }
    }
    console.log(`[trending] Hashtag backfill complete. Updated ${updated} post(s).`);
    invalidateTrendingCache();
  } catch (err) {
    console.error("[trending] Backfill error:", err.message);
  }
}

// Run backfill once Mongo is connected. If already connected at this point
// (model was just created, connection promise already resolved), schedule it
// immediately; otherwise wait for the next `connected` event.
if (mongoose.connection.readyState === 1) {
  setImmediate(backfillPostTags);
} else {
  mongoose.connection.once("connected", () => {
    setImmediate(backfillPostTags);
  });
}




// ================= STUDENT POSTS =================

app.post(
  "/api/student/posts",
  authMiddleware,
  studentOnly,
  upload.single("media"),
  async (req, res) => {
    try {
      const { content, schedule , visibility } = req.body;

      const user = await UserModel.findById(req.user.id);

      if (!user) {
        return res.status(404).json({ message: "Student not found" });
      }

      const cleanContent = content?.trim() || "";

      if (!cleanContent && !req.file) {
        return res.status(400).json({
          message: "Post content or media is required",
        });
      }

      let detectedPostType = "text";
      let imageUrl = "";
      let videoUrl = "";
      let thumbnail = "";
      let duration = "";
      let cloudinaryPublicId = "";
      let cloudinaryResourceType = "";

if (req.file) {

   return res.status(400).json({
    message:
      "Media uploads must use the new R2 upload flow. Please refresh the app and try again.",
  });
  const isVideo = req.file.mimetype.startsWith("video/");
  const isImage = req.file.mimetype.startsWith("image/");

  

  if (!isVideo && !isImage) {
    return res.status(400).json({
      message: "Only image or video files are allowed",
    });
  }

  const uploadResult = await uploadToCloudinary(
    req.file.buffer,
    "gronxtiy/posts",
    isVideo ? "video" : "image"
  );

  cloudinaryPublicId = uploadResult.public_id || "";
  cloudinaryResourceType = isVideo ? "video" : "image";

  if (isImage) {
    detectedPostType = "image";
    imageUrl = uploadResult.secure_url;
    thumbnail = uploadResult.secure_url;
  }

  if (isVideo) {
    detectedPostType = "video";
    videoUrl = uploadResult.secure_url;
    thumbnail = uploadResult.secure_url;
  }
}

      const tags = extractHashtags(cleanContent);

      const newPost = await Post.create({
        userId: user._id,
        author: user.name || "Student",
        profileImage: user.avatar || "",
        content: cleanContent,
        visibility: visibility || "public",
        postType: detectedPostType,
        postCategory: "post",
        imageUrl,
        videoUrl,
        thumbnail,
        duration,
        cloudinaryPublicId,
        cloudinaryResourceType,
        schedule: schedule ? new Date(schedule) : null,
        likes: [],
        comments: [],
        tags,
      });

      if (tags.length > 0) {
        invalidateTrendingCache();
      }

      if (!Array.isArray(user.postsContent)) {
        user.postsContent = [];
      }

      

      if (!Array.isArray(user.reelsContent)) {
        user.reelsContent = [];
      }

    if (!Array.isArray(user.reelsContent)) {
  user.reelsContent = [];
}

if (newPost.postType === "image") {
  user.postsContent.unshift({
    id: newPost._id.toString(),
    title: newPost.content || "Image Post",
    thumbnail: newPost.imageUrl || newPost.thumbnail || "",
    type: "post",
    date: new Date().toLocaleDateString(),
  });
}

if (newPost.postType === "video") {
  user.postsContent.unshift({
    id: newPost._id.toString(),
    title: newPost.content || "Video Post",
    thumbnail: newPost.thumbnail || newPost.videoUrl || "",
    type: "post",
    date: new Date().toLocaleDateString(),
  });
}

if (newPost.postType === "text") {
  user.postsContent.unshift({
    id: newPost._id.toString(),
    title: newPost.content || "Text Post",
    thumbnail: "",
    type: "post",
    date: new Date().toLocaleDateString(),
  });
}

      await user.save();

      res.status(201).json({
        message: "Post created successfully",
        post: newPost,
      });
    } catch (err) {
      console.error("Create student post error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

// get all feed posts
/*app.get("/api/student/posts", authMiddleware, studentOnly, async (req, res) => {
  try {



    const user = await UserModel.findById(req.user.id)
  .select("savedPosts following connections");

const savedIds = (user?.savedPosts || []).map((id) => id.toString());

const allowedUsers = [
  ...(user.following || []).map((id) => id.toString()),
  ...(user.connections || []).map((id) => id.toString()),
  req.user.id,
];

let filter = {};

if (feed === "All") {
  // Everyone's public posts only
  filter = {
    visibility: "public",
  };
} else {
  // For You
  filter = {
    $or: [
      {
        visibility: "public",
      },
      {
        visibility: "private",
        userId: { $in: allowedUsers },
      },
    ],
  };
}

const posts = await Post.find(filter).sort({ createdAt: -1 });








    const formattedPosts = posts.map((post) => {
      const postObj = post.toObject();

      return {
        ...postObj,
        likesCount: post.likes?.length || 0,
        commentsCount: post.comments?.length || 0,
        isLiked: post.likes?.some((id) => id.toString() === req.user.id) || false,
        isSaved: savedIds.includes(post._id.toString()),
      };
    });

    res.json(formattedPosts);
  } catch (err) {
    console.error("Fetch student posts error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});*/ 






















































// ================= GET FEED POSTS =================
app.get(
  "/api/student/posts",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const feed = req.query.feed || "For You";

      const user = await UserModel.findById(req.user.id).select(
        "savedPosts following connections"
      );

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const savedIds = (user.savedPosts || []).map((id) =>
        id.toString()
      );

      const networkUsers = [
        ...(user.following || []).map((id) => id.toString()),
        ...(user.connections || []).map((id) => id.toString()),
        req.user.id.toString(),
      ];

      let filter = {};

      if (feed === "All") {
        filter = {
          visibility: "public",
          $or: [
            { postCategory: "post" },
            {
              postCategory: "reel",
              sharedToFeed: true,
            },
          ],
        };
      } else {
        filter = {
          userId: { $in: networkUsers },
          $or: [
            { postCategory: "post" },
            {
              postCategory: "reel",
              sharedToFeed: true,
            },
          ],
        };
      }

      const posts = await Post.find(filter)
        .populate("userId", "name avatar profileImage")
        .sort({ createdAt: -1 });

      const formattedPosts = posts.map((post) => {
        const postObj = post.toObject();

        const userProfile = post.userId;

        return {
          ...postObj,

          // Convert R2 object keys into public URLs
          imageUrl: getMediaPublicUrl(post.imageUrl),
          videoUrl: getMediaPublicUrl(post.videoUrl),
          thumbnail: getMediaPublicUrl(post.thumbnail),

          // Profile picture
          profileImage:
            getMediaPublicUrl(post.profileImage) ||
            getMediaPublicUrl(userProfile?.avatar) ||
            userProfile?.profileImage ||
            "",

          author:
            post.author ||
            userProfile?.name ||
            "",

          likesCount: post.likes?.length || 0,
          commentsCount: post.comments?.length || 0,

          isLiked:
            post.likes?.some(
              (id) => id.toString() === req.user.id
            ) || false,

          isSaved: savedIds.includes(post._id.toString()),
        };
      });

      console.log("Student homepage posts:", formattedPosts.length);

      return res.json(formattedPosts);
    } catch (err) {
      console.error("Fetch student posts error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);










































































// Trending hashtags surfaced on the student home page right sidebar.
// Aggregates posts created within the last TRENDING_WINDOW_DAYS, groups by
// lowercased tag (so #ReactJS and #reactjs merge), then ranks by a simple
// engagement score: posts * 1 + likes * 2 + comments * 3.
app.get(
  "/api/student/trending-topics",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const now = Date.now();
      const limit = Math.min(parseInt(req.query.limit, 10) || 8, 20);

      if (
        trendingCache.data &&
        now - trendingCache.computedAt < TRENDING_TTL_MS
      ) {
        return res.json(trendingCache.data.slice(0, limit));
      }

      const cutoff = new Date(now - TRENDING_WINDOW_DAYS * 24 * 60 * 60 * 1000);

      const raw = await Post.aggregate([
        {
          $match: {
            createdAt: { $gte: cutoff },
            tags: { $exists: true, $ne: [] },
          },
        },
        { $unwind: "$tags" },
        {
          $group: {
            _id: { $toLower: "$tags" },
            displayTag: { $first: "$tags" },
            postCount: { $sum: 1 },
            totalLikes: {
              $sum: { $size: { $ifNull: ["$likes", []] } },
            },
            totalComments: {
              $sum: { $size: { $ifNull: ["$comments", []] } },
            },
          },
        },
        {
          $addFields: {
            engagementScore: {
              $add: [
                "$postCount",
                { $multiply: ["$totalLikes", 2] },
                { $multiply: ["$totalComments", 3] },
              ],
            },
          },
        },
        { $sort: { engagementScore: -1, postCount: -1, _id: 1 } },
        { $limit: 20 },
      ]);

      const formatted = raw.map((row, idx) => ({
        id: idx + 1,
        tag: row.displayTag,
        posts: formatPostCount(row.postCount),
        postCount: row.postCount,
        engagementScore: row.engagementScore,
      }));

      trendingCache = { data: formatted, computedAt: now };

      res.json(formatted.slice(0, limit));
    } catch (err) {
      console.error("Trending topics error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);



app.delete("/api/student/posts/:postId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findOne({
  _id: postId,
  userId: req.user.id,
  postCategory: "post",
});

    if (!post) {
      return res.status(404).json({ message: "Post not found or access denied" });
    }

    // delete cloudinary media if exists
    if (post.cloudinaryPublicId) {
      try {
        await cloudinary.uploader.destroy(post.cloudinaryPublicId, {
          resource_type: post.cloudinaryResourceType || "image",
        });
      } catch (cloudErr) {
        console.error("Cloudinary delete error:", cloudErr);
      }
    }

    await Post.deleteOne({ _id: postId });

    const user = await UserModel.findById(req.user.id);
    if (user) {
      user.postsContent = (user.postsContent || []).filter(
        (item) => String(item.id) !== String(postId)
      );

      user.reelsContent = (user.reelsContent || []).filter(
        (item) => String(item.id) !== String(postId)
      );

      await user.save();
    }

    return res.json({ message: "Post and media deleted successfully" });
  } catch (err) {
    console.error("Delete post error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});






app.post(
  "/api/student/reels",
  authMiddleware,
  studentOnly,
  upload.fields([
    { name: "media", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  async (req, res) => {
    console.log("🔥 REEL ROUTE REACHED");

    try {
      console.log("1️⃣ req.body:", req.body);
      console.log("2️⃣ req.files:", req.files);

      const {
        content,
        schedule,
        sharedToFeed,
        trimStart,
        trimEnd,
        selectedCoverTime,
        cropX,
        cropY,
        cropZoom,
        cropAspect,
        videoMuted,
      } = req.body;

      // ============================================
      // GET FILES FROM MULTER
      // ============================================

      const mediaFile = req.files?.media?.[0];
      const coverFile = req.files?.cover?.[0];

      console.log(
        "3️⃣ MEDIA FILE:",
        mediaFile
          ? {
              originalname: mediaFile.originalname,
              mimetype: mediaFile.mimetype,
              size: mediaFile.size,
            }
          : "NO MEDIA"
      );

      console.log(
        "4️⃣ COVER FILE:",
        coverFile
          ? {
              originalname: coverFile.originalname,
              mimetype: coverFile.mimetype,
              size: coverFile.size,
            }
          : "NO COVER"
      );

      // ============================================
      // FIND USER
      // ============================================

      const user = await UserModel.findById(req.user.id);

      console.log("5️⃣ USER FOUND:", !!user);

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      // ============================================
      // CLEAN CONTENT
      // ============================================

      const cleanContent = content?.trim() || "";

      // ============================================
      // CHECK CONTENT / MEDIA
      // ============================================

      if (!cleanContent && !mediaFile) {
        return res.status(400).json({
          message: "Reel content or media is required",
        });
      }

      // ============================================
      // DEFAULT VALUES
      // ============================================

      let detectedPostType = "text";

      let imageUrl = "";
      let videoUrl = "";
      let thumbnail = "";

      let duration = "";

      let cloudinaryPublicId = "";
      let cloudinaryResourceType = "";

      // ============================================
      // UPLOAD MAIN MEDIA
      // ============================================

      if (mediaFile) {
        const isVideo = mediaFile.mimetype.startsWith("video/");
        const isImage = mediaFile.mimetype.startsWith("image/");

        console.log("6️⃣ IS VIDEO:", isVideo);
        console.log("7️⃣ IS IMAGE:", isImage);

        if (!isVideo && !isImage) {
          return res.status(400).json({
            message: "Only image or video files are allowed",
          });
        }

        console.log("8️⃣ UPLOADING MEDIA TO CLOUDINARY...");

        const uploadResult = await uploadToCloudinary(
          mediaFile.buffer,
          "gronxtiy/reels",
          isVideo ? "video" : "image"
        );

        console.log("9️⃣ CLOUDINARY RESULT:", uploadResult);

        if (!uploadResult?.secure_url) {
          return res.status(500).json({
            message: "Media upload failed",
          });
        }

        cloudinaryPublicId = uploadResult.public_id || "";

        cloudinaryResourceType = isVideo
          ? "video"
          : "image";

        // ============================================
        // IMAGE REEL
        // ============================================

        if (isImage) {
          detectedPostType = "image";

          imageUrl = uploadResult.secure_url;

          thumbnail = uploadResult.secure_url;
        }

        // ============================================
        // VIDEO REEL
        // ============================================

        if (isVideo) {
          detectedPostType = "video";

          videoUrl = uploadResult.secure_url;

          // Temporary thumbnail
          thumbnail = uploadResult.secure_url;

          // Save trim information if available
          if (trimStart && trimEnd) {
            duration = `${trimStart}-${trimEnd}`;
          }
        }
      }

      // ============================================
      // UPLOAD VIDEO COVER
      // ============================================

      if (coverFile) {
        try {
          console.log("🔟 UPLOADING COVER TO CLOUDINARY...");

          const coverUpload = await uploadToCloudinary(
            coverFile.buffer,
            "gronxtiy/reels/covers",
            "image"
          );

          console.log(
            "1️⃣1️⃣ COVER CLOUDINARY RESULT:",
            coverUpload
          );

          if (coverUpload?.secure_url) {
            thumbnail = coverUpload.secure_url;
          }
        } catch (coverError) {
          console.error(
            "❌ COVER UPLOAD ERROR:",
            coverError
          );

          // Do not fail the complete reel just because cover failed
        }
      }

      // ============================================
      // CREATE REEL
      // ============================================

      console.log("1️⃣2️⃣ CREATING REEL...");
const newReel = await Post.create({
  // Required by your Post schema
  userId: user._id,

  // User reference
  user: user._id,

  author: user._id,

  content: cleanContent,

  postCategory: "reel",

  postType: detectedPostType,

  image: imageUrl,

  imageUrl: imageUrl,

  video: videoUrl,

  videoUrl: videoUrl,

  thumbnail: thumbnail,

  duration: duration,

  cloudinaryPublicId: cloudinaryPublicId,

  cloudinaryResourceType: cloudinaryResourceType,

  sharedToFeed:
    sharedToFeed === "true" ||
    sharedToFeed === true,

  visibility: "public",

  scheduledFor:
    schedule && schedule !== ""
      ? new Date(schedule)
      : null,

  trimStart: trimStart || "",

  trimEnd: trimEnd || "",

  selectedCoverTime:
    selectedCoverTime || "",

  cropX: cropX || "",

  cropY: cropY || "",

  cropZoom: cropZoom || "",

  cropAspect: cropAspect || "",

  videoMuted:
    videoMuted === "true" ||
    videoMuted === true,

  likes: [],

  comments: [],

  createdAt: new Date(),

  updatedAt: new Date(),
});














      console.log(
        "1️⃣3️⃣ REEL CREATED:",
        newReel._id
      );

      // ============================================
      // ADD REEL TO USER PROFILE
      // ============================================

      if (!user.reelsContent) {
        user.reelsContent = [];
      }

      user.reelsContent.unshift({
        reelId: newReel._id,

        postId: newReel._id,

        content: cleanContent,

        videoUrl: videoUrl,

        imageUrl: imageUrl,

        thumbnail: thumbnail,

        createdAt: new Date(),
      });

      await user.save();

      console.log("1️⃣4️⃣ USER UPDATED");

      // ============================================
      // RESPONSE
      // ============================================

      return res.status(201).json({
        success: true,

        message: "Reel created successfully",

        reel: newReel,
      });
    } catch (err) {
      console.error(
        "❌ CREATE REEL ERROR:",
        err
      );

      console.error(
        "❌ ERROR MESSAGE:",
        err.message
      );

      console.error(
        "❌ ERROR STACK:",
        err.stack
      );

      return res.status(500).json({
        success: false,

        message:
          err.message ||
          "Failed to create reel",
      });
    }
  }
);















// ================= GET ALL REELS =================


app.get("/api/student/reels", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id).select("savedPosts");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    const savedIds = (user.savedPosts || []).map((id) => id.toString());

    const reels = await Post.find({
  postCategory: "reel",
}).sort({ createdAt: -1 });

    const formattedReels = reels.map((reel) => {
      const reelObj = reel.toObject();

      return {
        ...reelObj,
        likesCount: reel.likes?.length || 0,
        commentsCount: reel.comments?.length || 0,
        isLiked: reel.likes?.some((id) => id.toString() === req.user.id) || false,
        isSaved: savedIds.includes(reel._id.toString()),
      };
    });

    res.json(formattedReels);
  } catch (err) {
    console.error("Fetch student reels error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



// ======================= this reel see only other not see our own reel =============//

/*app.get("/api/student/reels", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id).select("savedPosts");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    const savedIds = (user.savedPosts || []).map((id) => id.toString());

    const reels = await Post.find({
      userId: { $ne: req.user.id },
      $or: [
        { videoUrl: { $ne: "" } },
        { imageUrl: { $ne: "" } }
      ]
    }).sort({ createdAt: -1 });

    const formattedReels = reels.map((reel) => {
      const reelObj = reel.toObject();

      return {
        ...reelObj,
        likesCount: reel.likes?.length || 0,
        commentsCount: reel.comments?.length || 0,
        isLiked:
          reel.likes?.some((id) => id.toString() === req.user.id) || false,
        isSaved: savedIds.includes(reel._id.toString()),
      };
    });

    res.json(formattedReels);
  } catch (err) {
    console.error("Fetch student reels error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});*/














// ================= DELETE REEL =================


app.delete("/api/student/reels/:reelId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { reelId } = req.params;

    const user = await UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    const reel = await Post.findOne({
  _id: reelId,
  userId: req.user.id,
  postCategory: "reel",
});
    if (!reel) {
      return res.status(404).json({ message: "Reel not found or access denied" });
    }

    if (reel.cloudinaryPublicId) {
      try {
        await cloudinary.uploader.destroy(reel.cloudinaryPublicId, {
          resource_type: reel.cloudinaryResourceType || "image",
        });
      } catch (cloudErr) {
        console.error("Cloudinary reel delete error:", cloudErr);
      }
    }

    await Post.deleteOne({ _id: reelId });

    user.reelsContent = (user.reelsContent || []).filter(
      (item) => String(item.id) !== String(reelId)
    );

    await user.save();

    return res.json({ message: "Reel and media deleted successfully" });
  } catch (err) {
    console.error("Delete reel error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});






























































































app.put("/api/student/posts/:postId/like", authMiddleware, studentOnly, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const alreadyLiked = post.likes.some(
      (id) => id.toString() === req.user.id
    );

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        (id) => id.toString() !== req.user.id
      );
    } else {
      post.likes.push(req.user.id);
    }

    await post.save();

    if (!alreadyLiked && String(post.userId) !== String(req.user.id)) {
  const sender = await UserModel.findById(req.user.id).select("name");

  await createNotification({
    receiverId: post.userId,
    receiverModel: "User",
    senderId: req.user.id,
    senderModel: "User",
    type: "post_like",
    title: "New like",
    message: `${sender?.name || "Someone"} liked your post`,
    postId: post._id,
  });
}



    res.json({
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: post.likes.length,
      isLiked: !alreadyLiked,
    });
  } catch (err) {
    console.error("Like post error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.post("/api/student/posts/:postId/comments", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const user = await UserModel.findById(req.user.id);
    const post = await Post.findById(req.params.postId);

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.comments.unshift({
      userId: user._id,
      name: user.name || "Student",
      profileImage: user.avatar || "",
      text: text.trim(),
      likes: [],
      replies: [],
    });

    await post.save();

    if (String(post.userId) !== String(user._id)) {
  const latestComment = post.comments[0];

  await createNotification({
    receiverId: post.userId,
    receiverModel: "User",
    senderId: user._id,
    senderModel: "User",
    type: "post_comment",
    title: "New comment",
    message: `${user.name || "Someone"} commented on your post`,
    postId: post._id,
    commentId: latestComment?._id || null,
  });
}

    res.status(201).json({
      message: "Comment added successfully",
      comments: post.comments,
    });
  } catch (err) {
    console.error("Add comment error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});










app.post(
  "/api/student/posts/:postId/comments/:commentId/replies",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const { text } = req.body;

      if (!text || !text.trim()) {
        return res.status(400).json({
          message: "Reply text is required",
        });
      }

      const user = await UserModel.findById(req.user.id);
      const post = await Post.findById(req.params.postId);

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      if (!post) {
        return res.status(404).json({
          message: "Post not found",
        });
      }

      const comment = post.comments.id(req.params.commentId);

      if (!comment) {
        return res.status(404).json({
          message: "Comment not found",
        });
      }

      comment.replies.push({
        userId: user._id,
        name: user.name || "Student",
        profileImage: user.avatar || "",
        text: text.trim(),
        likes: [],
      });

      await post.save();

      if (String(comment.userId) !== String(user._id)) {
        await createNotification({
          receiverId: comment.userId,
          receiverModel: "User",
          senderId: user._id,
          senderModel: "User",
          type: "comment_reply",
          title: "New reply",
          message: `${user.name || "Someone"} replied to your comment`,
          postId: post._id,
          commentId: comment._id,
        });
      }

      res.status(201).json({
        message: "Reply added successfully",
        comments: post.comments,
      });
    } catch (err) {
      console.error("Add reply error:", err);

      res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);

















app.put("/api/student/posts/:postId/comments/:commentId/like", authMiddleware, studentOnly, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const alreadyLiked = comment.likes.some(
      (id) => id.toString() === req.user.id
    );

    if (alreadyLiked) {
      comment.likes = comment.likes.filter(
        (id) => id.toString() !== req.user.id
      );
    } else {
      comment.likes.push(req.user.id);
    }

    await post.save();

    if (!alreadyLiked && String(comment.userId) !== String(req.user.id)) {
  const sender = await UserModel.findById(req.user.id).select("name");

  await createNotification({
    receiverId: comment.userId,
    receiverModel: "User",
    senderId: req.user.id,
    senderModel: "User",
    type: "comment_like",
    title: "Comment liked",
    message: `${sender?.name || "Someone"} liked your comment`,
    postId: post._id,
    commentId: comment._id,
  });
}

    res.json({
      message: alreadyLiked ? "Comment unliked" : "Comment liked",
      commentLikesCount: comment.likes.length,
      isLiked: !alreadyLiked,
    });
  } catch (err) {
    console.error("Like comment error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});




// =====================================================
// LIKE / UNLIKE REPLY
// =====================================================

app.put(
  "/api/student/posts/:postId/comments/:commentId/replies/:replyId/like",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const post = await Post.findById(req.params.postId);

      if (!post) {
        return res.status(404).json({
          message: "Post not found",
        });
      }

      const comment = post.comments.id(req.params.commentId);

      if (!comment) {
        return res.status(404).json({
          message: "Comment not found",
        });
      }

      const reply = comment.replies.id(req.params.replyId);

      if (!reply) {
        return res.status(404).json({
          message: "Reply not found",
        });
      }

      // Make sure old replies have likes array
      if (!Array.isArray(reply.likes)) {
        reply.likes = [];
      }

      const alreadyLiked = reply.likes.some(
        (id) => id.toString() === req.user.id.toString()
      );

      if (alreadyLiked) {
        reply.likes = reply.likes.filter(
          (id) => id.toString() !== req.user.id.toString()
        );
      } else {
        reply.likes.push(req.user.id);
      }

      await post.save();

      res.json({
        message: alreadyLiked
          ? "Reply unliked"
          : "Reply liked",

        isLiked: !alreadyLiked,

        replyLikesCount: reply.likes.length,
      });
    } catch (err) {
      console.error("Like reply error:", err);

      res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);















app.get("/api/student/posts/:postId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
      .populate("userId", "name avatar")
      .populate("comments.userId", "name avatar")
      .populate("comments.replies.userId", "name avatar");

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.json({
      post: {
        _id: post._id,
        author: post.author || "",
        profileImage: post.profileImage || "",
        content: post.content || "",
        postType: post.postType || "text",
        imageUrl: post.imageUrl || "",
        videoUrl: post.videoUrl || "",
        thumbnail: post.thumbnail || "",
        duration: post.duration || "",
        likes: post.likes || [],
        likesCount: post.likes?.length || 0,
        comments: post.comments || [],
        createdAt: post.createdAt,
      },
    });
  } catch (err) {
    console.error("Fetch single post error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});









// get only video posts
app.get("/api/student/videos", authMiddleware, studentOnly, async (req, res) => {
  try {
    const videos = await Post.find({
      videoUrl: { $exists: true, $ne: "" }
    }).sort({ createdAt: -1 });

    res.json(videos);
  } catch (err) {
    console.error("Fetch student videos error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});




app.put("/api/student/posts/:id/save", authMiddleware, studentOnly, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Post or reel not found" });
    }

    if (!Array.isArray(user.savedPosts)) {
      user.savedPosts = [];
    }

    const alreadySaved = user.savedPosts.some(
      (id) => id.toString() === postId.toString()
    );

    if (alreadySaved) {
      user.savedPosts = user.savedPosts.filter(
        (id) => id.toString() !== postId.toString()
      );
    } else {
      user.savedPosts.push(postId);
    }

    await user.save();

    return res.json({
      message: alreadySaved ? "Removed from saved" : "Saved successfully",
      isSaved: !alreadySaved,
      savedPosts: user.savedPosts,
    });
  } catch (error) {
    console.log("Save post/reel error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

app.get("/api/student/saved-posts", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id).populate("savedPosts");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const savedItems = (user.savedPosts || []).map((item) => {
      const obj = item.toObject();

      const isReel = (user.reelsContent || []).some(
        (reel) => String(reel.id) === String(item._id)
      );

      return {
        ...obj,
        itemType: isReel ? "reel" : "post",
      };
    });

    return res.json(savedItems);
  } catch (error) {
    console.log("Fetch saved posts error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});



app.get("/api/student/saved-posts", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("savedPosts");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user.savedPosts || []);
  } catch (error) {
    console.log("Fetch saved posts error:", error);
    res.status(500).json({ message: "Server error" });
  }
});




// ================= STATUS SCHEMA =================
const StatusSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    author: {
      type: String,
      default: "",
    },
    profileImage: {
      type: String,
      default: "",
    },

    mediaType: {
      type: String,
      enum: ["image", "video"],
      required: true,
    },

    imageUrl: {
      type: String,
      default: "",
    },
    videoUrl: {
      type: String,
      default: "",
    },

    // Cloudflare R2 object key
r2Key: {
  type: String,
  default: "",
},

    cloudinaryPublicId: {
      type: String,
      default: "",
    },
    cloudinaryResourceType: {
      type: String,
      enum: ["image", "video", ""],
      default: "",
    },

    caption: {
      type: String,
      default: "",
    },

    viewers: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        name: {
          type: String,
          default: "",
        },
        profileImage: {
          type: String,
          default: "",
        },
        viewedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    reactions: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        name: {
          type: String,
          default: "",
        },
        profileImage: {
          type: String,
          default: "",
        },
        emoji: {
          type: String,
          default: "❤️",
        },
        reactedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    replies: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        name: {
          type: String,
          default: "",
        },
        profileImage: {
          type: String,
          default: "",
        },
        text: {
          type: String,
          default: "",
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    expiresAt: {
  type: Date,
  required: true,
  index: true,
},

  },
  { timestamps: true }
);

const Status = mongoose.model("Status", StatusSchema);


// ================= CREATE STATUS =================

// ================= CREATE STATUS USING CLOUDFLARE R2 =================
app.post(
  "/api/student/status",
  authMiddleware,
  studentOnly,
  statusUpload.single("statusMedia"),
  async (req, res) => {
    let uploadedMedia = null;

    try {
      const caption = req.body?.caption || "";

      const student = await UserModel.findById(req.user.id);

      if (!student) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          message: "Image or video file is required",
        });
      }

      const mimeType = req.file.mimetype || "";
      const isImage = mimeType.startsWith("image/");
      const isVideo = mimeType.startsWith("video/");

      if (!isImage && !isVideo) {
        return res.status(400).json({
          message: "Only image and video files are allowed",
        });
      }

      // Upload the disk-based file to Cloudflare R2.
      uploadedMedia = await uploadStatusToR2(req.file);

      if (!uploadedMedia?.key || !uploadedMedia?.url) {
        throw new Error(
          "R2 upload completed without a usable public media URL. Check R2_PUBLIC_BASE_URL."
        );
      }

      const status = await Status.create({
        userId: student._id,
        author: student.name || "Student",
        profileImage: student.avatar || "",

        mediaType: isImage ? "image" : "video",
        imageUrl: isImage ? uploadedMedia.url : "",
        videoUrl: isVideo ? uploadedMedia.url : "",

        r2Key: uploadedMedia.key,

        // New R2 uploads do not need Cloudinary identifiers.
        cloudinaryPublicId: "",
        cloudinaryResourceType: "",

        caption,
        viewers: [],
        reactions: [],
        replies: [],

        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      return res.status(201).json({
        message: "Status posted successfully",
        status,
      });
    } catch (err) {
      console.error("Create R2 status error:", err);

      // Remove an uploaded R2 object if saving the status failed.
      if (uploadedMedia?.key) {
        try {
          await r2.send(
            new DeleteObjectCommand({
              Bucket: process.env.R2_BUCKET_NAME,
              Key: uploadedMedia.key,
            })
          );
        } catch (deleteError) {
          console.error(
            "R2 rollback failed:",
            deleteError.message
          );
        }
      }

      return res.status(500).json({
        message: "Status upload failed. Please try again.",
      });
    } finally {
      // Delete the temporary disk file after processing.
      if (req.file?.path) {
        const fs = require("fs");

        fs.promises.unlink(req.file.path).catch((err) => {
          if (err.code !== "ENOENT") {
            console.error(
              "Temporary status file cleanup failed:",
              err.message
            );
          }
        });
      }
    }
  }
);

// ================= GET ALL ACTIVE STATUS =================


// ================= GET ALL ACTIVE STUDENT STATUSES =================
app.get(
  "/api/student/status",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const statuses = await Status.find({
        expiresAt: { $gt: new Date() },
      })
        .populate("userId", "name avatar profileImage")
        .sort({ createdAt: -1 });

      const formattedStatuses = statuses.map((status) => {
        const statusObj = status.toObject();
        const userProfile = status.userId;

        const profileImage =
          getMediaPublicUrl(statusObj.profileImage) ||
          getMediaPublicUrl(userProfile?.avatar) ||
          userProfile?.profileImage ||
          "";

        return {
          ...statusObj,

          // Keep userId as an ID for frontend grouping
          userId: userProfile?._id || statusObj.userId,

          // Profile picture
          profileImage,
          publicImageUrl: profileImage,

          author:
            statusObj.author ||
            userProfile?.name ||
            "Student",

          // Convert status media into public URLs
          imageUrl: getMediaPublicUrl(statusObj.imageUrl),
          videoUrl: getMediaPublicUrl(statusObj.videoUrl),
        };
      });

      return res.json(formattedStatuses);
    } catch (err) {
      console.error("Fetch status error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);

// ================= GET MY STATUS ONLY =================
app.get("/api/student/status/me", authMiddleware, studentOnly, async (req, res) => {
  try {
    const now = new Date();

    const myStatuses = await Status.find({
      userId: req.user.id,
      expiresAt: { $gt: now },
    }).sort({ createdAt: -1 });

    res.json(myStatuses);
  } catch (err) {
    console.error("Fetch my status error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ================= DELETE STATUS =================
// ================= DELETE STATUS =================
app.delete(
  "/api/student/status/:id",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const status = await Status.findOne({
        _id: req.params.id,
        userId: req.user.id,
      });

      if (!status) {
        return res.status(404).json({
          message: "Status not found",
        });
      }

      // Delete new R2 media first.
      if (status.r2Key) {
        await r2.send(
          new DeleteObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: status.r2Key,
          })
        );
      } else if (status.cloudinaryPublicId) {
        // Backward compatibility for old Cloudinary statuses.
        await cloudinary.uploader.destroy(
          status.cloudinaryPublicId,
          {
            resource_type:
              status.cloudinaryResourceType || "image",
          }
        );
      }

      await Status.deleteOne({ _id: status._id });

      return res.json({
        message: "Status deleted permanently",
      });
    } catch (err) {
      console.error("Delete status error:", err);

      return res.status(500).json({
        message: "Failed to delete status media",
      });
    }
  }
);



app.post("/api/student/status/:statusId/view", authMiddleware, studentOnly, async (req, res) => {
  try {
    const status = await Status.findById(req.params.statusId);
    if (!status) {
      return res.status(404).json({ message: "Status not found" });
    }

    const student = await UserModel.findById(req.user.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // owner should never be counted in own views
    if (String(status.userId) === String(student._id)) {
      return res.json({
        message: "Own status view ignored",
        viewersCount: status.viewers?.length || 0,
      });
    }

    if (!Array.isArray(status.viewers)) {
      status.viewers = [];
    }

    const alreadyViewed = status.viewers.some(
      (item) => String(item.userId) === String(student._id)
    );

    if (!alreadyViewed) {
      status.viewers.push({
        userId: student._id,
        name: student.name || "",
        profileImage: student.avatar || "",
        viewedAt: new Date(),
      });

      await status.save();
    }

    res.json({
      message: "View tracked successfully",
      viewersCount: status.viewers.length,
    });
  } catch (err) {
    console.error("Status view error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



app.post("/api/student/status/:statusId/react", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { emoji } = req.body;

    const status = await Status.findById(req.params.statusId);
    if (!status) {
      return res.status(404).json({ message: "Status not found" });
    }

    const student = await UserModel.findById(req.user.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const existingReactionIndex = status.reactions.findIndex(
      (item) => String(item.userId) === String(student._id)
    );

    if (existingReactionIndex !== -1) {
      status.reactions[existingReactionIndex].emoji = emoji || "❤️";
      status.reactions[existingReactionIndex].reactedAt = new Date();
    } else {
      status.reactions.push({
        userId: student._id,
        name: student.name || "",
        profileImage: student.avatar || "",
        emoji: emoji || "❤️",
        reactedAt: new Date(),
      });
    }

    await status.save();

    res.json({
      message: "Reaction sent successfully",
      reactions: status.reactions,
    });
  } catch (err) {
    console.error("Status reaction error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

app.post("/api/student/status/:statusId/reply", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Reply text is required" });
    }

    const status = await Status.findById(req.params.statusId);
    if (!status) {
      return res.status(404).json({ message: "Status not found" });
    }

    const sender = await UserModel.findById(req.user.id);
    const owner = await UserModel.findById(status.userId);

    if (!sender || !owner) {
      return res.status(404).json({ message: "User not found" });
    }

   {/* status.replies.push({
      userId: sender._id,
      name: sender.name || "",
      profileImage: sender.avatar || "",
      text: text.trim(),
      createdAt: new Date(),
    }); */}

    await status.save();

    let conversation = await Conversation.findOne({
      members: { $all: [sender._id, owner._id], $size: 2 },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        members: [sender._id, owner._id],
        isAcceptedConnection: true,
        lastMessage: "",
      });
    }

    const chatText = `Reply to your status: ${text.trim()}`;

    const chatMessage = await Message.create({
      conversationId: conversation._id,
      sender: sender._id,
      receiver: owner._id,
      text: chatText,
      image: "",
      video: "",
      audio: "",
      sticker: "",
      thumbnail: "",
      duration: "",
      messageType: "text",
      seenBy: [sender._id],
    });

    conversation.lastMessage = chatText;
    conversation.lastMessageType = "text";
    conversation.lastMessageSender = sender._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    res.status(201).json({
      message: "Reply sent successfully",
      reply: status.replies[status.replies.length - 1],
      chatMessage,
    });
  } catch (err) {
    console.error("Status reply error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});




app.get("/api/student/my-status", authMiddleware, studentOnly, async (req, res) => {
  try {
    const myStatuses = await Status.find({
      userId: req.user.id,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.json(myStatuses);
  } catch (err) {
    console.error("Fetch my status error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});








// ================ Admin =====================//



const AdminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, required: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, default: "admin" },
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Admin = mongoose.model("Admin", AdminSchema);

// ================= ADMIN ONLY =================
// ================= ADMIN REGISTER DISABLED =================

app.post("/api/admin/register", async (req, res) => {
  return res.status(403).json({
    message: "Admin registration is disabled",
  });
});


// ================= ADMIN LOGIN =================

app.post("/api/admin/login", async (req, res) => {
  try {
    let { email, password } = req.body;

    email = email?.trim().toLowerCase();

    // Fixed admin credentials
    if (
      email !== "adminsai@gronxtiy.com" ||
      password !== "Sai@1234"
    ) {
      return res.status(401).json({
        message: "Invalid admin credentials",
      });
    }

    let admin = await Admin.findOne({
      email: "adminsai@gronxtiy.com",
    });

    // Create admin account if it doesn't exist
    if (!admin) {
      admin = await Admin.create({
        name: "Gronxtiy Admin",
        email: "adminsai@gronxtiy.com",
        password: "Sai@1234",
        role: "admin",
        isVerified: true,
      });
    } else if (admin.password !== "Sai@1234") {
      // Update old password/hash to plain text once
      admin.password = "Sai@1234";
      admin.role = "admin";
      admin.isVerified = true;
      await admin.save();
    }

    const token = jwt.sign(
      {
        id: admin._id,
        email: admin.email,
        role: "admin",
      },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "1d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.json({
      message: "Admin login successful",
      token,
      role: "admin",
      user: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: "admin",
      },
    });

  } catch (err) {
    console.error("Admin login error:", err);

    return res.status(500).json({
      message: err.message || "Server error",
    });
  }
});




















// ================= ADMIN DASHBOARD =================
app.get("/api/admin/dashboard", authMiddleware, adminOnly, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id).select("-password");

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    return res.json({
      message: "Admin dashboard access granted",
      admin,
    });
  } catch (err) {
    console.error("Admin dashboard error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// ================= ADMIN PROFILE =================
app.get("/api/admin/me", authMiddleware, adminOnly, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id).select("-password");

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    return res.json(admin);
  } catch (err) {
    console.error("Admin me error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

// ================= ADMIN LOGOUT =================
app.post("/api/admin/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
  });

  return res.json({ message: "Logged out successfully" });
});

// ================= TEST =================


app.get("/", (req, res) => {
  res.send("Server working ✅");
});



// ================== notication ========================/

const  NotificationSchema = new mongoose.Schema(

  {
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "receiverModel",
      required: true,
    },
    receiverModel: {
      type: String,
      enum: ["User", "Recruiter"],
      required: true,
      default: "User",
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "senderModel",
      default: null,
    },
    senderModel: {
      type: String,
      enum: ["User", "Recruiter"],
      default: "User",
    },

    type: {
      type: String,
      enum: [
        "friend_request",
        "post_like",
        "post_comment",
        "comment_like",
        "comment_reply",
        "application_status",
      ],
      required: true,
    },

    title: {
      type: String,
      default: "",
      trim: true,
    },

    message: {
      type: String,
      default: "",
      trim: true,
    },

    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      default: null,
    },

    commentId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobApplication",
      default: null,
    },

    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FriendRequest",
      default: null,
    },

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Notification = mongoose.model("Notification", NotificationSchema);



async function createNotification({
  receiverId,
  receiverModel = "User",
  senderId = null,
  senderModel = "User",
  type,
  title,
  message,
  postId = null,
  commentId = null,
  applicationId = null,
  requestId = null,
}) {
  try {
    if (!receiverId || !type) return null;

    const notification = await Notification.create({
      receiverId,
      receiverModel,
      senderId,
      senderModel,
      type,
      title,
      message,
      postId,
      commentId,
      applicationId,
      requestId,
    });

    const populatedNotification = await Notification.findById(notification._id)
      .populate("senderId", "name email avatar company")
.populate("postId")
.lean();

    io.to(String(receiverId)).emit("new_notification", populatedNotification);

    return populatedNotification;
  } catch (error) {
    console.error("Create notification error:", error);
    return null;
  }
}


app.get("/api/notifications", authMiddleware, async (req, res) => {
  try {
    const receiverModel = req.user.role === "recruiter" ? "Recruiter" : "User";

    const notifications = await Notification.find({
  receiverId: req.user.id,
  receiverModel,
})
.populate("senderId", "name email avatar company")
.populate("postId")
.sort({ createdAt: -1 });

    res.json(notifications);
  } catch (err) {
    console.error("Fetch notifications error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

app.get("/api/notifications/unread-count", authMiddleware, async (req, res) => {
  try {
    const receiverModel = req.user.role === "recruiter" ? "Recruiter" : "User";

    const count = await Notification.countDocuments({
      receiverId: req.user.id,
      receiverModel,
      isRead: false,
    });

    res.json({ unreadCount: count });
  } catch (err) {
    console.error("Unread notification count error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

app.put("/api/notifications/:id/read", authMiddleware, async (req, res) => {
  try {
    const receiverModel = req.user.role === "recruiter" ? "Recruiter" : "User";

    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        receiverId: req.user.id,
        receiverModel,
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({
      message: "Notification marked as read",
      notification,
    });
  } catch (err) {
    console.error("Mark notification read error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

app.put("/api/notifications/read-all", authMiddleware, async (req, res) => {
  try {
    const receiverModel = req.user.role === "recruiter" ? "Recruiter" : "User";

    await Notification.updateMany(
      {
        receiverId: req.user.id,
        receiverModel,
        isRead: false,
      },
      { isRead: true }
    );

    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    console.error("Read all notifications error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

app.delete("/api/notifications/:id", authMiddleware, async (req, res) => {
  try {
    const receiverModel = req.user.role === "recruiter" ? "Recruiter" : "User";

    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      receiverId: req.user.id,
      receiverModel,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({ message: "Notification deleted successfully" });
  } catch (err) {
    console.error("Delete notification error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});




// ================= ADMIN MANAGEMENT APIs =================

// ===== GET ALL STUDENTS =====
app.get("/api/admin/students", authMiddleware, adminOnly, async (req, res) => {
  try {
    const students = await UserModel.find()
      .select("-password -otp -otpExpiry -resetToken -resetTokenExpiry")
      .sort({ createdAt: -1 });

    res.json({
      message: "Students fetched successfully",
      students,
    });
  } catch (err) {
    console.error("Get students error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== GET SINGLE STUDENT =====
app.get("/api/admin/students/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const student = await UserModel.findById(req.params.id)
      .select("-password -otp -otpExpiry -resetToken -resetTokenExpiry");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json({
      message: "Student fetched successfully",
      student,
    });
  } catch (err) {
    console.error("Get single student error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== DELETE STUDENT =====
app.delete("/api/admin/students/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const student = await UserModel.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // delete related data
    await Post.deleteMany({ userId: student._id });
    await Status.deleteMany({ userId: student._id });
    await FriendRequest.deleteMany({
      $or: [{ sender: student._id }, { receiver: student._id }]
    });
    await Conversation.deleteMany({
      members: student._id
    });
    await Message.deleteMany({
      sender: student._id
    });

    await UserModel.findByIdAndDelete(req.params.id);

    res.json({ message: "Student deleted successfully" });
  } catch (err) {
    console.error("Delete student error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


// ===== GET ALL RECRUITERS =====
app.get("/api/admin/recruiters", authMiddleware, adminOnly, async (req, res) => {
  try {
    const recruiters = await Recruiter.find()
      .select("-password -otp -otpExpiry")
      .sort({ createdAt: -1 });

    res.json({
      message: "Recruiters fetched successfully",
      recruiters,
    });
  } catch (err) {
    console.error("Get recruiters error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== GET SINGLE RECRUITER =====
app.get("/api/admin/recruiters/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const recruiter = await Recruiter.findById(req.params.id)
      .select("-password -otp -otpExpiry");

    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    const jobs = await Job.find({ recruiterId: recruiter._id }).sort({ createdAt: -1 });

    res.json({
      message: "Recruiter fetched successfully",
      recruiter,
      jobs,
    });
  } catch (err) {
    console.error("Get single recruiter error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== DELETE RECRUITER =====
app.delete("/api/admin/recruiters/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const recruiter = await Recruiter.findById(req.params.id);

    if (!recruiter) {
      return res.status(404).json({ message: "Recruiter not found" });
    }

    // delete related jobs
    await Job.deleteMany({ recruiterId: recruiter._id });

    await Recruiter.findByIdAndDelete(req.params.id);

    res.json({ message: "Recruiter deleted successfully" });
  } catch (err) {
    console.error("Delete recruiter error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


// ===== GET ALL JOBS =====
app.get("/api/admin/jobs", authMiddleware, adminOnly, async (req, res) => {
  try {
    const jobs = await Job.find()
      .populate("recruiterId", "name email company")
      .sort({ createdAt: -1 });

    res.json({
      message: "Jobs fetched successfully",
      jobs,
    });
  } catch (err) {
    console.error("Get jobs error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== GET SINGLE JOB =====
app.get("/api/admin/jobs/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate("recruiterId", "name email company");

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    res.json({
      message: "Job fetched successfully",
      job,
    });
  } catch (err) {
    console.error("Get single job error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== DELETE JOB =====
app.delete("/api/admin/jobs/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    await Job.findByIdAndDelete(req.params.id);

    recommender.onJobDelete(req.params.id);

    res.json({ message: "Job deleted successfully" });
  } catch (err) {
    console.error("Delete job error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});
























// ================= ADMIN DASHBOARD ANALYTICS =================

app.get(
  "/api/admin/analytics",
  authMiddleware,
  adminOnly,
  async (req, res) => {
    try {
      // Last 6 calendar months, including current month
      const now = new Date();
      const startDate = new Date(
        now.getFullYear(),
        now.getMonth() - 5,
        1
      );

      // Prepare month labels
      const months = [];

      for (let i = 5; i >= 0; i--) {
        const date = new Date(
          now.getFullYear(),
          now.getMonth() - i,
          1
        );

        const key =
          `${date.getFullYear()}-${String(
            date.getMonth() + 1
          ).padStart(2, "0")}`;

        months.push({
          key,
          month: date.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
          }),
        });
      }

      // Fetch totals and monthly statistics
      const [
        totalStudents,
        totalRecruiters,
        totalJobs,
        studentMonthly,
        recruiterMonthly,
        jobMonthly,
      ] = await Promise.all([
        UserModel.countDocuments(),
        Recruiter.countDocuments(),
        Job.countDocuments(),

        UserModel.aggregate([
          { $match: { createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                year: { $year: "$createdAt" },
                month: { $month: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
        ]),

        Recruiter.aggregate([
          { $match: { createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                year: { $year: "$createdAt" },
                month: { $month: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
        ]),

        Job.aggregate([
          { $match: { createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                year: { $year: "$createdAt" },
                month: { $month: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

      // Convert aggregation results into month-key maps
      const toMonthMap = (results) => {
        const map = {};

        results.forEach((item) => {
          const key =
            `${item._id.year}-${String(
              item._id.month
            ).padStart(2, "0")}`;

          map[key] = item.count;
        });

        return map;
      };

      const studentsMap = toMonthMap(studentMonthly);
      const recruitersMap = toMonthMap(recruiterMonthly);
      const jobsMap = toMonthMap(jobMonthly);

      // Include months with zero registrations
      const monthlyGrowth = months.map((item) => ({
        month: item.month,
        students: studentsMap[item.key] || 0,
        recruiters: recruitersMap[item.key] || 0,
        jobs: jobsMap[item.key] || 0,
      }));

      res.json({
        success: true,

        totals: {
          students: totalStudents,
          recruiters: totalRecruiters,
          jobs: totalJobs,
          members: totalStudents + totalRecruiters,
        },

        monthlyGrowth,
      });

    } catch (err) {
      console.error("Admin analytics error:", err);

      res.status(500).json({
        success: false,
        message: "Failed to load admin analytics",
      });
    }
  }
);











//=========================== course =================================/

{/*
const CourseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ["Python", "AI", "ML", "AI and ML", "Java", "JavaScript", "React", "Node.js", "MongoDB"],
    },
    mediaType: {
      type: String,
      enum: ["image", "video"],
      required: true,
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    videoUrl: {
      type: String,
      default: "",
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Course = mongoose.model("Course", CourseSchema);



// ===== CREATE COURSE =====
app.post("/api/admin/courses", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { title, description, category, imageUrl, videoUrl } = req.body;

    if (!title || !category) {
      return res.status(400).json({ message: "Title and category are required" });
    }

    const cleanImageUrl = imageUrl?.trim() || "";
    const cleanVideoUrl = videoUrl?.trim() || "";

    if (!cleanImageUrl && !cleanVideoUrl) {
      return res.status(400).json({ message: "Please provide image URL or video URL" });
    }

    if (cleanImageUrl && cleanVideoUrl) {
      return res.status(400).json({ message: "Only one media allowed: image or video" });
    }

    const mediaType = cleanImageUrl ? "image" : "video";

    const course = await Course.create({
      title: title.trim(),
      description: description?.trim() || "",
      category,
      mediaType,
      imageUrl: mediaType === "image" ? cleanImageUrl : "",
      videoUrl: mediaType === "video" ? cleanVideoUrl : "",
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: "Course created successfully",
      course,
    });
  } catch (err) {
    console.error("Create course error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


// ===== GET ALL COURSES =====
app.get("/api/admin/courses", authMiddleware, adminOnly, async (req, res) => {
  try {
    const courses = await Course.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.json({
      message: "Courses fetched successfully",
      courses,
    });
  } catch (err) {
    console.error("Get courses error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


// ===== GET SINGLE COURSE =====
app.get("/api/admin/courses/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate("createdBy", "name email");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    res.json({
      message: "Course fetched successfully",
      course,
    });
  } catch (err) {
    console.error("Get single course error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== UPDATE COURSE =====
app.put("/api/admin/courses/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { title, description, category, imageUrl, videoUrl, isActive } = req.body;

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const cleanImageUrl = imageUrl?.trim() || "";
    const cleanVideoUrl = videoUrl?.trim() || "";

    if (!title || !category) {
      return res.status(400).json({ message: "Title and category are required" });
    }

    if (!cleanImageUrl && !cleanVideoUrl) {
      return res.status(400).json({ message: "Please provide image URL or video URL" });
    }

    if (cleanImageUrl && cleanVideoUrl) {
      return res.status(400).json({ message: "Only one media allowed: image or video" });
    }

    const mediaType = cleanImageUrl ? "image" : "video";

    course.title = title.trim();
    course.description = description?.trim() || "";
    course.category = category;
    course.mediaType = mediaType;
    course.imageUrl = mediaType === "image" ? cleanImageUrl : "";
    course.videoUrl = mediaType === "video" ? cleanVideoUrl : "";
    course.isActive = typeof isActive === "boolean" ? isActive : course.isActive;

    await course.save();

    res.json({
      message: "Course updated successfully",
      course,
    });
  } catch (err) {
    console.error("Update course error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


// ===== DELETE COURSE =====
app.delete("/api/admin/courses/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    await Course.findByIdAndDelete(req.params.id);

    res.json({ message: "Course deleted successfully" });
  } catch (err) {
    console.error("Delete course error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// ===== GET COURSES FOR STUDENTS =====
app.get("/api/student/courses", authMiddleware, studentOnly, async (req, res) => {
  try {
    const courses = await Course.find({ isActive: true })
      .sort({ createdAt: -1 });

    res.json({
      message: "Courses fetched successfully",
      courses,
    });
  } catch (err) {
    console.error("Fetch courses error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
}); */} 








const CourseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    profileName: {
      type: String,
      default: "",
      trim: true,
    },

    author: {
      type: String,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    videoUrl: {
      type: String,
      required: true,
      default: "",
    },

    thumbnail: {
      type: String,
      required: true,
      default: "",
    },

    cloudinaryVideoPublicId: {
      type: String,
      default: "",
    },

    cloudinaryThumbnailPublicId: {
      type: String,
      default: "",
    },

    views: {
      type: Number,
      default: 0,
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    comments: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        text: {
          type: String,
          required: true,
          trim: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    sharesCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const Course = mongoose.model("Course", CourseSchema);




const CourseNotificationSchema = new mongoose.Schema(
  {
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    type: {
      type: String,
      enum: ["course_like", "course_comment", "course_save"],
      required: true,
    },
    title: {
      type: String,
      default: "",
      trim: true,
    },
    message: {
      type: String,
      default: "",
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const CourseNotification = mongoose.model(
  "CourseNotification",
  CourseNotificationSchema
);



async function createCourseNotification({
  receiverId,
  senderId = null,
  courseId,
  type,
  title,
  message,
}) {
  try {
    if (!receiverId || !courseId || !type) return null;

    const notification = await CourseNotification.create({
      receiverId,
      senderId,
      courseId,
      type,
      title,
      message,
    });

    const populatedNotification = await CourseNotification.findById(
      notification._id
    )
      .populate("senderId", "name email avatar")
      .populate("courseId", "title thumbnail videoUrl")
      .lean();

    io.to(`course_notify_${String(receiverId)}`).emit(
      "new_course_notification",
      populatedNotification
    );

    return populatedNotification;
  } catch (error) {
    console.error("Create course notification error:", error);
    return null;
  }
}





















app.put(
  "/api/student/course-profile/me",
  authMiddleware,
  studentOnly,
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "backgroundImage", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const {
        name,
        about,
        instagram,
        linkedin,
        telegram,
        customLink1Label,
        customLink1Url,
        customLink2Label,
        customLink2Url,
      } = req.body;

      const user = await UserModel.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      // Make sure courseProfile exists
      if (!user.courseProfile) {
        user.courseProfile = {};
      }

      // Text fields
      user.courseProfile.name = name ?? "";
      user.courseProfile.about = about ?? "";
      user.courseProfile.instagram = instagram ?? "";
      user.courseProfile.linkedin = linkedin ?? "";
      user.courseProfile.telegram = telegram ?? "";
      user.courseProfile.customLink1Label = customLink1Label ?? "";
      user.courseProfile.customLink1Url = customLink1Url ?? "";
      user.courseProfile.customLink2Label = customLink2Label ?? "";
      user.courseProfile.customLink2Url = customLink2Url ?? "";

      const avatarFile = req.files?.avatar?.[0];
      const backgroundFile = req.files?.backgroundImage?.[0];

      console.log("=================================");
      console.log("COURSE PROFILE UPDATE");
      console.log("avatarFile:", avatarFile?.originalname);
      console.log("backgroundFile:", backgroundFile?.originalname);
      console.log("Old course avatar:", user.courseProfile.avatar);
      console.log("=================================");

      // =========================
      // COURSE PROFILE AVATAR
      // =========================
      if (avatarFile) {
        // Delete old course-profile avatar only
        if (user.courseProfile.avatarPublicId) {
          try {
            await cloudinary.uploader.destroy(
              user.courseProfile.avatarPublicId,
              {
                resource_type: "image",
              }
            );
          } catch (cloudinaryErr) {
            console.error(
              "Old course avatar delete error:",
              cloudinaryErr
            );
          }
        }

        // Upload NEW course-profile avatar
        const avatarResult = await uploadToCloudinary(
          avatarFile.buffer,
          "gronxtiy/course_profile/avatar",
          "image"
        );

        console.log("NEW COURSE AVATAR RESULT:", avatarResult);

        user.courseProfile.avatar = avatarResult.secure_url;
        user.courseProfile.avatarPublicId = avatarResult.public_id;

        console.log(
          "Saved course avatar URL:",
          user.courseProfile.avatar
        );
      }

      // =========================
      // COURSE PROFILE BACKGROUND
      // =========================
      if (backgroundFile) {
        // Delete old course-profile background only
        if (user.courseProfile.backgroundImagePublicId) {
          try {
            await cloudinary.uploader.destroy(
              user.courseProfile.backgroundImagePublicId,
              {
                resource_type: "image",
              }
            );
          } catch (cloudinaryErr) {
            console.error(
              "Old course background delete error:",
              cloudinaryErr
            );
          }
        }

        // Upload NEW background
        const bgResult = await uploadToCloudinary(
          backgroundFile.buffer,
          "gronxtiy/course_profile/background",
          "image"
        );

        user.courseProfile.backgroundImage = bgResult.secure_url;
        user.courseProfile.backgroundImagePublicId =
          bgResult.public_id;
      }

      await user.save();

      // Return the ACTUAL saved course profile
      return res.json({
        message: "Course profile updated successfully",

        courseProfile: {
          name: user.courseProfile.name || user.name || "",
          about: user.courseProfile.about || "",

          // IMPORTANT:
          // Course avatar comes from courseProfile.avatar
          // NOT user.avatar
          avatar: user.courseProfile.avatar || "",

          backgroundImage:
            user.courseProfile.backgroundImage || "",

          instagram: user.courseProfile.instagram || "",
          linkedin: user.courseProfile.linkedin || "",
          telegram: user.courseProfile.telegram || "",

          customLink1Label:
            user.courseProfile.customLink1Label || "",
          customLink1Url:
            user.courseProfile.customLink1Url || "",

          customLink2Label:
            user.courseProfile.customLink2Label || "",
          customLink2Url:
            user.courseProfile.customLink2Url || "",
        },
      });
    } catch (err) {
      console.error("Update course profile error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);


















app.get("/api/student/course-profile/me", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id).select("name avatar courseProfile");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.json({
      courseProfile: {
        name: user.courseProfile?.name || user.name || "",
        about: user.courseProfile?.about || "",
  avatar: user.courseProfile?.avatar || "",
        backgroundImage: user.courseProfile?.backgroundImage || "",
        instagram: user.courseProfile?.instagram || "",
        linkedin: user.courseProfile?.linkedin || "",
        telegram: user.courseProfile?.telegram || "",
        customLink1Label: user.courseProfile?.customLink1Label || "",
        customLink1Url: user.courseProfile?.customLink1Url || "",
        customLink2Label: user.courseProfile?.customLink2Label || "",
        customLink2Url: user.courseProfile?.customLink2Url || "",
      },
    });
  } catch (err) {
    console.error("Fetch my course profile error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});













































































app.post(
  "/api/student/courses",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const {
        title,
        description,
        profileName,
        videoSessionId,
        thumbnailSessionId,
        videoUrl,
        thumbnailUrl,
      } = req.body;

      const user = await UserModel.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          message: "Course title is required",
        });
      }

      // Validate manually entered URLs
      const validateMediaUrl = (value, fieldName) => {
        if (typeof value !== "string" || !value.trim()) {
          return "";
        }

        let parsed;

        try {
          parsed = new URL(value.trim());
        } catch {
          throw new Error(`Please enter a valid ${fieldName} URL`);
        }

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error(`${fieldName} must use HTTP or HTTPS`);
        }

        return parsed.href;
      };

      let finalVideoUrl = "";
      let finalThumbnailUrl = "";

      // VIDEO: R2 upload OR URL
      if (videoSessionId) {
        if (!mongoose.isValidObjectId(videoSessionId)) {
          return res.status(400).json({
            message: "Invalid video upload session",
          });
        }

        const videoSession = await CourseUploadSession.findOne({
          _id: videoSessionId,
          userId: req.user.id,
          mediaType: "video",
          status: "completed",
          expiresAt: { $gt: new Date() },
        });

        if (!videoSession) {
          return res.status(400).json({
            message: "Video upload is incomplete or expired",
          });
        }

        finalVideoUrl = createPublicUrl(videoSession.r2Key);
      } else {
        finalVideoUrl = validateMediaUrl(videoUrl, "video");
      }

      if (!finalVideoUrl) {
        return res.status(400).json({
          message: "Please upload a video or enter a video URL",
        });
      }

      // THUMBNAIL: R2 upload OR URL
      if (thumbnailSessionId) {
        if (!mongoose.isValidObjectId(thumbnailSessionId)) {
          return res.status(400).json({
            message: "Invalid thumbnail upload session",
          });
        }

        const thumbnailSession = await CourseUploadSession.findOne({
          _id: thumbnailSessionId,
          userId: req.user.id,
          mediaType: "thumbnail",
          status: "completed",
          expiresAt: { $gt: new Date() },
        });

        if (!thumbnailSession) {
          return res.status(400).json({
            message: "Thumbnail upload is incomplete or expired",
          });
        }

        finalThumbnailUrl = createPublicUrl(thumbnailSession.r2Key);
      } else {
        finalThumbnailUrl = validateMediaUrl(
          thumbnailUrl,
          "thumbnail image"
        );
      }

      if (!finalThumbnailUrl) {
        return res.status(400).json({
          message: "Please upload a thumbnail or enter a thumbnail URL",
        });
      }

      // Create course
      const course = await Course.create({
        userId: user._id,
        title: title.trim(),
        description: description?.trim() || "",
        profileName: profileName?.trim() || user.name || "Student",
        author: user.name || "Student",
        profileImage: user.avatar || "",
        videoUrl: finalVideoUrl,
        thumbnail: finalThumbnailUrl,
        cloudinaryVideoPublicId: "",
        cloudinaryThumbnailPublicId: "",
      });

      // Update student's course content
      if (!Array.isArray(user.coursesContent)) {
        user.coursesContent = [];
      }

      user.coursesContent.unshift({
        id: course._id.toString(),
        title: course.title,
        thumbnail: course.thumbnail,
        type: "course",
        views: 0,
      });

      await user.save();

      return res.status(201).json({
        message: "Course uploaded successfully",
        course,
      });
    } catch (err) {
      console.error("Create course error:", err);

      return res.status(500).json({
        message: err.message || "Failed to create course",
      });
    }
  }
);

















































app.get("/api/student/courses", authMiddleware, studentOnly, async (req, res) => {
  try {
    const me = await UserModel.findById(req.user.id).select("savedCourses");

    const courses = await Course.find()
.populate("userId", "name avatar headline courseProfile")
      .sort({ createdAt: -1 });

    const savedSet = new Set((me?.savedCourses || []).map((id) => String(id)));

    const formatted = courses.map((course) => ({
      _id: course._id,
      title: course.title || "",
      description: course.description || "",
      profileName: course.profileName || "",
      author: course.author || "",
      profileImage: course.profileImage || "",
      videoUrl: course.videoUrl || "",
      thumbnail: course.thumbnail || "",
      views: course.views || 0,
      likesCount: course.likes?.length || 0,
      commentsCount: course.comments?.length || 0,
      sharesCount: course.sharesCount || 0,
      isLiked: (course.likes || []).some(
        (id) => String(id) === String(req.user.id)
      ),
      isSaved: savedSet.has(String(course._id)),
      createdAt: course.createdAt,
      owner: {
  _id: course.userId?._id || "",
  name:
    course.userId?.courseProfile?.name ||
    course.userId?.name ||
    course.author ||
    "Student",
  avatar:
    course.userId?.courseProfile?.avatar ||
    course.userId?.avatar ||
    course.profileImage ||
    "",
  headline: course.userId?.headline || "",
},
      isOwner: String(course.userId?._id) === String(req.user.id),
    }));

    return res.json(formatted);
  } catch (err) {
    console.error("Fetch courses error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});




app.get("/api/student/courses/user/:userId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.userId).select("name avatar courseProfile");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    const courses = await Course.find({ userId: req.params.userId }).sort({ createdAt: -1 });

    return res.json({
      profile: {
        _id: user._id,
        name: user.courseProfile?.name || user.name || "Student",
        about: user.courseProfile?.about || "",


                avatar: user.courseProfile?.avatar || user.avatar || "",





        backgroundImage: user.courseProfile?.backgroundImage || "",
        instagram: user.courseProfile?.instagram || "",
        linkedin: user.courseProfile?.linkedin || "",
        telegram: user.courseProfile?.telegram || "",
        customLink1Label: user.courseProfile?.customLink1Label || "",
        customLink1Url: user.courseProfile?.customLink1Url || "",
        customLink2Label: user.courseProfile?.customLink2Label || "",
        customLink2Url: user.courseProfile?.customLink2Url || "",
      },
      courses,
    });
  } catch (err) {
    console.error("Fetch user course profile error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});



app.delete("/api/student/course-profile/avatar", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (user.courseProfile?.avatarPublicId) {
      await cloudinary.uploader.destroy(user.courseProfile.avatarPublicId);
    }

    user.courseProfile.avatar = "";
    user.courseProfile.avatarPublicId = "";

    await user.save();

    return res.json({ message: "Course profile avatar removed successfully" });
  } catch (err) {
    console.error("Delete course avatar error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});



app.delete("/api/student/course-profile/background", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (user.courseProfile?.backgroundImagePublicId) {
      await cloudinary.uploader.destroy(
        user.courseProfile.backgroundImagePublicId
      );
    }

    user.courseProfile.backgroundImage = "";
    user.courseProfile.backgroundImagePublicId = "";

    await user.save();

    return res.json({ message: "Course profile background removed successfully" });
  } catch (err) {
    console.error("Delete course background error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});










app.get("/api/student/course/:courseId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
     .populate("userId", "name avatar headline courseProfile")
      .populate("comments.userId", "name avatar");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    course.views = (course.views || 0) + 1;
    await course.save();

    const me = await UserModel.findById(req.user.id).select("savedCourses");

    return res.json({
      course: {
        ...course.toObject(),
        likesCount: course.likes?.length || 0,
        commentsCount: course.comments?.length || 0,
        isLiked: (course.likes || []).some(
          (id) => String(id) === String(req.user.id)
        ),
        isSaved: (me?.savedCourses || []).some(
          (id) => String(id) === String(course._id)
        ),
      },
      isOwner: String(course.userId?._id) === String(req.user.id),
    });
  } catch (err) {
    console.error("Fetch single course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


app.put("/api/student/course/:courseId/like", authMiddleware, studentOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId).populate(
      "userId",
      "name"
    );

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const myId = String(req.user.id);
    const alreadyLiked = (course.likes || []).some(
      (id) => String(id) === myId
    );

    if (alreadyLiked) {
      course.likes = course.likes.filter((id) => String(id) !== myId);
    } else {
      course.likes.push(req.user.id);

      if (String(course.userId?._id) !== myId) {
        const me = await UserModel.findById(req.user.id).select("name");

        await createCourseNotification({
          receiverId: course.userId._id,
          senderId: req.user.id,
          courseId: course._id,
          type: "course_like",
          title: "Course liked",
          message: `${me?.name || "Someone"} liked your course "${course.title}"`,
        });
      }
    }

    await course.save();

    return res.json({
      message: alreadyLiked ? "Like removed" : "Course liked",
      isLiked: !alreadyLiked,
      likesCount: course.likes.length,
    });
  } catch (err) {
    console.error("Like course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

app.post("/api/student/course/:courseId/comment", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const course = await Course.findById(req.params.courseId).populate(
      "userId",
      "name"
    );

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const newComment = {
      userId: req.user.id,
      text: text.trim(),
      createdAt: new Date(),
    };

    course.comments.push(newComment);
    await course.save();

    await course.populate("comments.userId", "name avatar");
    const savedComment = course.comments[course.comments.length - 1];

    if (String(course.userId?._id) !== String(req.user.id)) {
      const me = await UserModel.findById(req.user.id).select("name");

      await createCourseNotification({
        receiverId: course.userId._id,
        senderId: req.user.id,
        courseId: course._id,
        type: "course_comment",
        title: "New course comment",
        message: `${me?.name || "Someone"} commented on your course "${course.title}"`,
      });
    }

    return res.status(201).json({
      message: "Comment added successfully",
      comment: savedComment,
      commentsCount: course.comments.length,
    });
  } catch (err) {
    console.error("Comment course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


app.put("/api/student/course/:courseId/save", authMiddleware, studentOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId).populate(
      "userId",
      "name"
    );

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!Array.isArray(user.savedCourses)) {
      user.savedCourses = [];
    }

    const alreadySaved = user.savedCourses.some(
      (id) => String(id) === String(course._id)
    );

    if (alreadySaved) {
      user.savedCourses = user.savedCourses.filter(
        (id) => String(id) !== String(course._id)
      );
    } else {
      user.savedCourses.push(course._id);

      if (String(course.userId?._id) !== String(req.user.id)) {
        const me = await UserModel.findById(req.user.id).select("name");

        await createCourseNotification({
          receiverId: course.userId._id,
          senderId: req.user.id,
          courseId: course._id,
          type: "course_save",
          title: "Course saved",
          message: `${me?.name || "Someone"} saved your course "${course.title}"`,
        });
      }
    }

    await user.save();

    return res.json({
      message: alreadySaved ? "Removed from saved" : "Saved successfully",
      isSaved: !alreadySaved,
    });
  } catch (err) {
    console.error("Save course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

app.get("/api/student/saved-courses", authMiddleware, studentOnly, async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id).populate({
      path: "savedCourses",
      populate: {
        path: "userId",
        select: "name avatar headline courseProfile",
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    const formatted = (user.savedCourses || []).map((course) => ({
      _id: course._id,
      title: course.title || "",
      description: course.description || "",
      thumbnail: course.thumbnail || "",
      videoUrl: course.videoUrl || "",
      views: course.views || 0,
      likesCount: course.likes?.length || 0,
      commentsCount: course.comments?.length || 0,
      sharesCount: course.sharesCount || 0,
      isLiked: (course.likes || []).some(
        (id) => String(id) === String(req.user.id)
      ),
      isSaved: true,
      owner: {
  _id: course.userId?._id || "",
  name:
    course.userId?.courseProfile?.name ||
    course.userId?.name ||
    course.author ||
    "Student",
  avatar:
    course.userId?.courseProfile?.avatar ||
    course.userId?.avatar ||
    course.profileImage ||
    "",
  headline: course.userId?.headline || "",
},
    }));

    return res.json(formatted);
  } catch (err) {
    console.error("Fetch saved courses error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

app.post("/api/student/course/:courseId/share", authMiddleware, studentOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    course.sharesCount = (course.sharesCount || 0) + 1;
    await course.save();

    return res.json({
      message: "Share tracked",
      sharesCount: course.sharesCount,
      shareUrl: `http://localhost:5176/student/course/${course._id}`,
    });
  } catch (err) {
    console.error("Share course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


app.get("/api/student/course-notifications", authMiddleware, studentOnly, async (req, res) => {
  try {
    const notifications = await CourseNotification.find({
      receiverId: req.user.id,
    })
      .populate("senderId", "name avatar")
      .populate("courseId", "title thumbnail")
      .sort({ createdAt: -1 });

    return res.json(notifications);
  } catch (err) {
    console.error("Fetch course notifications error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});

app.get("/api/student/course-notifications/unread-count", authMiddleware, studentOnly, async (req, res) => {
  try {
    const unreadCount = await CourseNotification.countDocuments({
      receiverId: req.user.id,
      isRead: false,
    });

    return res.json({ unreadCount });
  } catch (err) {
    console.error("Course notification unread count error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


app.put("/api/student/course-notifications/read-all", authMiddleware, studentOnly, async (req, res) => {
  try {
    await CourseNotification.updateMany(
      { receiverId: req.user.id, isRead: false },
      { $set: { isRead: true } }
    );

    return res.json({ message: "All course notifications marked as read" });
  } catch (err) {
    console.error("Read all course notifications error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});


app.put("/api/student/course-notification/:notificationId/read", authMiddleware, studentOnly, async (req, res) => {
  try {
    const notification = await CourseNotification.findOne({
      _id: req.params.notificationId,
      receiverId: req.user.id,
    });

    if (!notification) {
      return res.status(404).json({ message: "Course notification not found" });
    }

    notification.isRead = true;
    await notification.save();

    return res.json({ message: "Course notification marked as read" });
  } catch (err) {
    console.error("Read course notification error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});





app.delete("/api/student/course/:courseId", authMiddleware, studentOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    if (String(course.userId) !== String(req.user.id)) {
      return res.status(403).json({ message: "You can delete only your own course" });
    }

    if (course.cloudinaryVideoPublicId) {
      try {
        await cloudinary.uploader.destroy(course.cloudinaryVideoPublicId, {
          resource_type: "video",
        });
      } catch (cloudErr) {
        console.error("Delete course video from Cloudinary error:", cloudErr);
      }
    }

    if (course.cloudinaryThumbnailPublicId) {
      try {
        await cloudinary.uploader.destroy(course.cloudinaryThumbnailPublicId, {
          resource_type: "image",
        });
      } catch (cloudErr) {
        console.error("Delete course thumbnail from Cloudinary error:", cloudErr);
      }
    }

    await Course.deleteOne({ _id: course._id });

    const user = await UserModel.findById(req.user.id);
    if (user) {
      user.coursesContent = (user.coursesContent || []).filter(
        (item) => String(item.id) !== String(course._id)
      );
      await user.save();
    }

    return res.json({ message: "Course deleted successfully" });
  } catch (err) {
    console.error("Delete course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});



app.get("/api/admin/courses", authMiddleware, adminOnly, async (req, res) => {
  try {
    const courses = await Course.find()
      .populate("userId", "name email avatar")
      .sort({ createdAt: -1 });

    const formatted = courses.map((course) => ({
      _id: course._id,
      title: course.title || "",
      description: course.description || "",
      profileName: course.profileName || "",
      author: course.author || "",
      profileImage: course.profileImage || "",
      videoUrl: course.videoUrl || "",
      thumbnail: course.thumbnail || "",
      views: course.views || 0,
      likesCount: course.likes?.length || 0,
      commentsCount: course.comments?.length || 0,
      sharesCount: course.sharesCount || 0,
      createdAt: course.createdAt,
      uploader: {
        _id: course.userId?._id || "",
        name: course.userId?.name || course.author || "Student",
        email: course.userId?.email || "",
        avatar: course.userId?.avatar || "",
      },
    }));

    return res.json(formatted);
  } catch (err) {
    console.error("Admin fetch all courses error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});




app.get("/api/admin/course/:courseId", authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate("userId", "name email avatar")
      .populate("comments.userId", "name avatar");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    return res.json({
      course: {
        ...course.toObject(),
        likesCount: course.likes?.length || 0,
        commentsCount: course.comments?.length || 0,
        sharesCount: course.sharesCount || 0,
        uploader: {
          _id: course.userId?._id || "",
          name: course.userId?.name || course.author || "Student",
          email: course.userId?.email || "",
          avatar: course.userId?.avatar || "",
        },
      },
    });
  } catch (err) {
    console.error("Admin fetch single course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});



app.delete("/api/admin/course/:courseId", authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    if (course.cloudinaryVideoPublicId) {
      try {
        await cloudinary.uploader.destroy(course.cloudinaryVideoPublicId, {
          resource_type: "video",
        });
      } catch (cloudErr) {
        console.error("Admin delete course video from Cloudinary error:", cloudErr);
      }
    }

    if (course.cloudinaryThumbnailPublicId) {
      try {
        await cloudinary.uploader.destroy(course.cloudinaryThumbnailPublicId, {
          resource_type: "image",
        });
      } catch (cloudErr) {
        console.error("Admin delete course thumbnail from Cloudinary error:", cloudErr);
      }
    }

    const ownerId = course.userId;

    await Course.deleteOne({ _id: course._id });

    const user = await UserModel.findById(ownerId);
    if (user) {
      user.coursesContent = (user.coursesContent || []).filter(
        (item) => String(item.id) !== String(course._id)
      );

      user.savedCourses = (user.savedCourses || []).filter(
        (id) => String(id) !== String(course._id)
      );

      await user.save();
    }

    await UserModel.updateMany(
      { savedCourses: course._id },
      { $pull: { savedCourses: course._id } }
    );

    await CourseNotification.deleteMany({ courseId: course._id });

    return res.json({ message: "Course deleted successfully by admin" });
  } catch (err) {
    console.error("Admin delete course error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
});





























































//================setting ======================//

const SupportRequestSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["new", "in-progress", "resolved"],
      default: "new",
    },
  },
  { timestamps: true }
);

const SupportRequest = mongoose.model("SupportRequest", SupportRequestSchema);



app.post("/api/student/help-support", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { phone, email, message } = req.body;

    if (!phone || !email || !message) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const student = await UserModel.findById(req.user.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const support = await SupportRequest.create({
      studentId: student._id,
      name: student.name || "",
      phone,
      email,
      message,
    });

    res.status(201).json({
      message: "Support request submitted successfully",
      support,
    });
  } catch (err) {
    console.error("Help support create error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.get("/api/admin/support-requests", authMiddleware, adminOnly, async (req, res) => {
  try {
    const requests = await SupportRequest.find()
      .populate("studentId", "name email")
      .sort({ createdAt: -1 });

    res.json({
      message: "Support requests fetched successfully",
      requests,
    });
  } catch (err) {
    console.error("Admin fetch support requests error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

app.put("/api/admin/support-requests/:id/status", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;

    if (!["new", "in-progress", "resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const request = await SupportRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Support request not found" });
    }

    request.status = status;
    await request.save();

    res.json({
      message: "Support request status updated successfully",
      request,
    });
  } catch (err) {
    console.error("Update support request status error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



const UserReportSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reporterName: {
      type: String,
      default: "",
    },
    reporterEmail: {
      type: String,
      default: "",
    },

    // ID of the reported user or post author
    profileId: {
      type: String,
      required: true,
      trim: true,
    },

    // Whether this report is about a user or a post
    reportType: {
      type: String,
      enum: ["user", "post"],
      default: "user",
    },

    // Used only when reporting a post
    reportedPostId: {
      type: String,
      default: "",
      trim: true,
    },
    reportedPostContent: {
      type: String,
      default: "",
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "action-taken"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const UserReport = mongoose.model("UserReport", UserReportSchema);



app.post(
  "/api/student/report-user",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const {
        profileId,
        reportedUserId,
        reportedPostId,
        reportedPostContent,
        reportType,
        description,
      } = req.body;

      // Support both the existing user-report form and post-report form.
      const targetUserId = profileId || reportedUserId || "";

      const finalReportType =
        reportType || (reportedPostId ? "post" : "user");

      if (!["user", "post"].includes(finalReportType)) {
        return res.status(400).json({
          message: "Invalid report type",
        });
      }

      if (!targetUserId || !description?.trim()) {
        return res.status(400).json({
          message: "Reported user ID and description are required",
        });
      }

      if (finalReportType === "post" && !reportedPostId) {
        return res.status(400).json({
          message: "Post ID is required to report a post",
        });
      }

      const student = await UserModel.findById(req.user.id);

      if (!student) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      const report = await UserReport.create({
        reportedBy: student._id,
        reporterName: student.name || "",
        reporterEmail: student.email || "",
        profileId: String(targetUserId).trim(),
        reportType: finalReportType,
        reportedPostId:
          finalReportType === "post" ? String(reportedPostId).trim() : "",
        reportedPostContent:
          finalReportType === "post"
            ? String(reportedPostContent || "").trim()
            : "",
        description: description.trim(),
      });

      return res.status(201).json({
        message:
          finalReportType === "post"
            ? "Post report submitted successfully"
            : "User report submitted successfully",
        report,
      });
    } catch (err) {
      console.error("Submit report error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);










app.get("/api/admin/user-reports", authMiddleware, adminOnly, async (req, res) => {
  try {
    const reports = await UserReport.find()
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });

    res.json({
      message: "User reports fetched successfully",
      reports,
    });
  } catch (err) {
    console.error("Fetch user reports error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.put("/api/admin/user-reports/:id/status", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;

    if (!["pending", "reviewed", "action-taken"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const report = await UserReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    report.status = status;
    await report.save();

    res.json({
      message: "Report status updated successfully",
      report,
    });
  } catch (err) {
    console.error("Update report status error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


const AccountDeletionRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const AccountDeletionRequest = mongoose.model(
  "AccountDeletionRequest",
  AccountDeletionRequestSchema
);



app.put("/api/student/account-settings", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    const updatedUser = await UserModel.findByIdAndUpdate(
      req.user.id,
      {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone && { phone }),
      },
      { new: true }
    ).select("-password");

    res.json({
      message: "Account settings updated successfully",
      user: updatedUser,
    });
  } catch (err) {
    console.error("Update account settings error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});



app.put("/api/student/change-password", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required" });
    }

    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.post("/api/student/account-deletion-request", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { reason, description, email, phone } = req.body;

    if (!reason || !email || !phone) {
      return res.status(400).json({ message: "Reason, email, and phone are required" });
    }

    const user = await UserModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const request = await AccountDeletionRequest.create({
      userId: user._id,
      name: user.name || "",
      email,
      phone,
      reason,
      description,
    });

    res.status(201).json({
      message: "Account deletion request sent successfully",
      request,
    });
  } catch (err) {
    console.error("Account deletion request error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


app.get("/api/admin/account-deletion-requests", authMiddleware, adminOnly, async (req, res) => {
  try {
    const requests = await AccountDeletionRequest.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json({
      message: "Account deletion requests fetched successfully",
      requests,
    });
  } catch (err) {
    console.error("Fetch deletion requests error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});












// ================= CHAT SCHEMAS =================

const ConversationSchema = new mongoose.Schema(
  {
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    isAcceptedConnection: {
      type: Boolean,
      default: true,
    },

    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    blockReason: {
      type: String,
      default: "",
    },

    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    lastMessage: {
      type: String,
      default: "",
    },

    lastMessageType: {
      type: String,
      enum: ["text", "image", "video", "audio", "sticker", "call", "system","reel",],
      default: "text",
    },

    lastMessageSender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

ConversationSchema.index({ members: 1 });

const Conversation = mongoose.model("Conversation", ConversationSchema);

const MessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    messageType: {
      type: String,
      enum: ["text", "image", "video", "audio", "sticker", "call", "system","reel",],
      default: "text",
    },

    
reelId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Post",
  default: null,
},


    text: {
      type: String,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    video: {
      type: String,
      default: "",
    },

    audio: {
      type: String,
      default: "",
    },

    sticker: {
      type: String,
      default: "",
    },

    thumbnail: {
      type: String,
      default: "",
    },

    duration: {
      type: String,
      default: "",
    },

    callData: {
      callType: {
        type: String,
        enum: ["voice", "video", ""],
        default: "",
      },
      status: {
        type: String,
        enum: ["missed", "answered", "rejected", "ended", ""],
        default: "",
      },
      startedAt: {
        type: Date,
        default: null,
      },
      endedAt: {
        type: Date,
        default: null,
      },
    },

    seenBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", MessageSchema);

const ReportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },
    reason: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "closed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const Report = mongoose.model("Report", ReportSchema);

// ================= CHAT HELPERS =================

async function getConversationOrFail(conversationId) {
  return await Conversation.findById(conversationId);
}

function isConversationMember(conversation, userId) {
  return conversation.members.some(
    (memberId) => String(memberId) === String(userId)
  );
}

function getOtherMember(conversation, userId) {
  return conversation.members.find(
    (memberId) => String(memberId) !== String(userId)
  );
}

// ================= CHAT ROUTES =================






const chatMediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "video/mp4",
      "video/webm",
      "video/quicktime",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Unsupported image or video format"));
    }

    cb(null, true);
  },
});





app.post(
  "/api/chat/upload-media",
  authMiddleware,
  studentOnly,
  (req, res, next) => {
    chatMediaUpload.single("file")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          message:
            err.code === "LIMIT_FILE_SIZE"
              ? "Media must be smaller than 25 MB."
              : err.message || "Invalid media file.",
        });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select an image or video.",
        });
      }

      const isImage = req.file.mimetype.startsWith("image/");
      const isVideo = req.file.mimetype.startsWith("video/");

      if (!isImage && !isVideo) {
        return res.status(400).json({
          message: "Only images and videos are supported.",
        });
      }

      const result = await uploadToR2(
        req.file.buffer,
        "chat-media",
        "chat",
        req.file.mimetype
      );

      const baseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/+$/, "");

      if (!baseUrl) {
        throw new Error("R2_PUBLIC_BASE_URL is not configured.");
      }

      const mediaUrl = `${baseUrl}/${result.key}`;

      return res.status(200).json({
        message: "Media uploaded successfully",
        url: mediaUrl,
        secure_url: mediaUrl,
        key: result.key,
        resourceType: isVideo ? "video" : "image",
      });
    } catch (err) {
      console.error("Chat R2 media upload error:", err);

      return res.status(500).json({
        message: "Could not upload media. Please try again.",
      });
    }
  }
);
















// get all my conversations
app.get("/api/chat/conversations", authMiddleware, studentOnly, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      members: req.user.id,
      deletedFor: { $ne: req.user.id },
    })
      .populate("members", "name email avatar headline")
      .sort({ lastMessageAt: -1 });

    const formatted = await Promise.all(
      conversations.map(async (conv) => {
        const otherUser = conv.members.find(
          (member) => String(member._id) !== String(req.user.id)
        );

        const unseenCount = await Message.countDocuments({
          conversationId: conv._id,
          sender: otherUser?._id,
          seenBy: { $ne: req.user.id },
          deletedFor: { $ne: req.user.id },
          isDeleted: false,
        });

        return {
          _id: conv._id,
          otherUser: otherUser
            ? {
                _id: otherUser._id,
                name: otherUser.name || "",
                email: otherUser.email || "",
                avatar: otherUser.avatar || "",
                headline: otherUser.headline || "",
              }
            : null,
          blockedBy: conv.blockedBy,
          lastMessage: conv.lastMessage || "",
          lastMessageType: conv.lastMessageType || "text",
          lastMessageAt: conv.lastMessageAt,
          unseenCount,
        };
      })
    );

    res.json(formatted);
  } catch (err) {
    console.error("Get conversations error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// get single conversation messages
app.get("/api/chat/:conversationId/messages", authMiddleware, studentOnly, async (req, res) => {
  try {
    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const messages = await Message.find({
  conversationId: conversation._id,
  deletedFor: { $ne: req.user.id },
  isDeleted: false,
})
  .populate("sender", "name avatar")
  .populate("reelId")
  .sort({ createdAt: 1 });


    res.json({
      conversation: {
        _id: conversation._id,
        blockedBy: conversation.blockedBy,
        blockReason: conversation.blockReason,
        lastMessage: conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt,
      },
      messages,
    });
  } catch (err) {
    console.error("Get messages error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// send message


app.post(
  "/api/chat/:conversationId/message",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const {
        text = "",
        image = "",
        video = "",
        audio = "",
        sticker = "",
        thumbnail = "",
        duration = "",
        messageType = "text",
        reelId = null,
      } = req.body;

      const conversation = await getConversationOrFail(
        req.params.conversationId
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found",
        });
      }

      if (!isConversationMember(conversation, req.user.id)) {
        return res.status(403).json({
          message: "Access denied",
        });
      }

      if (
        conversation.blockedBy &&
        String(conversation.blockedBy) !== String(req.user.id)
      ) {
        return res.status(403).json({
          message: "You are blocked. Cannot send message.",
        });
      }

      const otherUserId = getOtherMember(
        conversation,
        req.user.id
      );

      if (!otherUserId) {
        return res.status(400).json({
          message: "Invalid conversation",
        });
      }

      const cleanText = String(text || "").trim();
      const cleanImage = String(image || "").trim();
      const cleanVideo = String(video || "").trim();
      const cleanAudio = String(audio || "").trim();
      const cleanSticker = String(sticker || "").trim();

      const allowedTypes = [
        "text",
        "image",
        "video",
        "audio",
        "sticker",
        "reel",
      ];

      if (!allowedTypes.includes(messageType)) {
        return res.status(400).json({
          message: "Invalid message type",
        });
      }

      let validReelId = null;

      if (messageType === "reel") {
        if (
          !reelId ||
          !mongoose.Types.ObjectId.isValid(reelId)
        ) {
          return res.status(400).json({
            message: "A valid reel ID is required.",
          });
        }

        const reel = await Post.findOne({
          _id: reelId,
          postCategory: "reel",
        });

        if (!reel) {
          return res.status(404).json({
            message: "Reel not found.",
          });
        }

        validReelId = reel._id;
      } else {
        const hasContent =
          messageType === "text"
            ? !!cleanText
            : messageType === "image"
              ? !!cleanImage
              : messageType === "video"
                ? !!cleanVideo
                : messageType === "audio"
                  ? !!cleanAudio
                  : messageType === "sticker"
                    ? !!cleanSticker
                    : false;

        if (!hasContent) {
          return res.status(400).json({
            message: "Message content is required",
          });
        }
      }

      const newMessage = await Message.create({
        conversationId: conversation._id,
        sender: req.user.id,
        receiver: otherUserId,
        text: cleanText,
        image: cleanImage,
        video: cleanVideo,
        audio: cleanAudio,
        sticker: cleanSticker,
        thumbnail: thumbnail || "",
        duration: duration || "",
        messageType,
        reelId: validReelId,
        seenBy: [req.user.id],
      });

      let preview = cleanText;

      if (messageType === "image") preview = "📷 Image";
      if (messageType === "video") preview = "🎥 Video";
      if (messageType === "audio") preview = "🎤 Voice message";
      if (messageType === "sticker") preview = "😊 Sticker";
      if (messageType === "reel") preview = "🎬 Shared a reel";

      conversation.lastMessage = preview;
      conversation.lastMessageType = messageType;
      conversation.lastMessageSender = req.user.id;
      conversation.lastMessageAt = new Date();

      if (Array.isArray(conversation.deletedFor)) {
        conversation.deletedFor = [];
      }

      await conversation.save();

      const populatedMessage = await Message.findById(
        newMessage._id
      )
        .populate("sender", "name avatar")
        .populate("reelId");

      io.to(String(conversation._id)).emit(
        "new_message",
        populatedMessage
      );

      io.to(String(otherUserId)).emit("conversation_updated");
      io.to(String(req.user.id)).emit("conversation_updated");

      return res.status(201).json({
        message: "Message sent successfully",
        chatMessage: populatedMessage,
      });
    } catch (err) {
      console.error("Send message error:", err);

      return res.status(500).json({
        message: err.message || "Server error",
      });
    }
  }
);











// mark seen
app.put("/api/chat/:conversationId/seen", authMiddleware, studentOnly, async (req, res) => {
  try {
    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    await Message.updateMany(
      {
        conversationId: conversation._id,
        seenBy: { $ne: req.user.id },
        sender: { $ne: req.user.id },
      },
      {
        $push: { seenBy: req.user.id },
      }
    );

    io.to(String(conversation._id)).emit("messages_seen", {
      conversationId: conversation._id,
      seenBy: req.user.id,
    });

    res.json({ message: "Messages marked as seen" });
  } catch (err) {
    console.error("Seen messages error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// block user
app.put("/api/chat/:conversationId/block", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { reason = "" } = req.body;

    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    conversation.blockedBy = req.user.id;
    conversation.blockReason = reason || "";
    conversation.lastMessage = "User blocked";
    conversation.lastMessageType = "system";
    conversation.lastMessageSender = req.user.id;
    conversation.lastMessageAt = new Date();

    await conversation.save();

    io.to(String(conversation._id)).emit("conversation_blocked", {
      conversationId: conversation._id,
      blockedBy: req.user.id,
    });

    res.json({ message: "User blocked successfully" });
  } catch (err) {
    console.error("Block user error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// unblock user
app.put("/api/chat/:conversationId/unblock", authMiddleware, studentOnly, async (req, res) => {
  try {
    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (String(conversation.blockedBy) !== String(req.user.id)) {
      return res.status(403).json({ message: "Only blocker can unblock" });
    }

    conversation.blockedBy = null;
    conversation.blockReason = "";
    await conversation.save();

    io.to(String(conversation._id)).emit("conversation_unblocked", {
      conversationId: conversation._id,
    });

    res.json({ message: "User unblocked successfully" });
  } catch (err) {
    console.error("Unblock user error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// report user
app.post("/api/chat/:conversationId/report", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { reason = "", description = "" } = req.body;

    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const otherUserId = getOtherMember(conversation, req.user.id);

    const report = await Report.create({
      reporter: req.user.id,
      reportedUser: otherUserId,
      conversationId: conversation._id,
      reason,
      description,
      status: "pending",
    });

    res.status(201).json({
      message: "User reported successfully",
      report,
    });
  } catch (err) {
    console.error("Report user error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// delete chat for me
app.delete("/api/chat/:conversationId/delete", authMiddleware, studentOnly, async (req, res) => {
  try {
    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    const alreadyDeleted = Array.isArray(conversation.deletedFor)
      ? conversation.deletedFor.some((id) => String(id) === String(req.user.id))
      : false;

    if (!alreadyDeleted) {
      conversation.deletedFor.push(req.user.id);
      await conversation.save();
    }

    await Message.updateMany(
      { conversationId: conversation._id },
      { $addToSet: { deletedFor: req.user.id } }
    );

    res.json({ message: "Chat deleted for you" });
  } catch (err) {
    console.error("Delete chat error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});

// save call log
app.post("/api/chat/:conversationId/call-log", authMiddleware, studentOnly, async (req, res) => {
  try {
    const {
      callType = "voice",
      status = "missed",
      startedAt = null,
      endedAt = null,
    } = req.body;

    const conversation = await getConversationOrFail(req.params.conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!isConversationMember(conversation, req.user.id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (conversation.blockedBy && String(conversation.blockedBy) !== String(req.user.id)) {
      return res.status(403).json({ message: "You are blocked. Cannot call." });
    }

    const otherUserId = getOtherMember(conversation, req.user.id);

    const callMessage = await Message.create({
      conversationId: conversation._id,
      sender: req.user.id,
      receiver: otherUserId,
      messageType: "call",
      text: `${callType} call ${status}`,
      callData: {
        callType,
        status,
        startedAt,
        endedAt,
      },
      seenBy: [req.user.id],
    });

    conversation.lastMessage = `${callType} call ${status}`;
    conversation.lastMessageType = "call";
    conversation.lastMessageSender = req.user.id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedCallMessage = await Message.findById(callMessage._id).populate(
      "sender",
      "name avatar"
    );

    io.to(String(conversation._id)).emit("new_message", populatedCallMessage);

    res.status(201).json({
      message: "Call log saved",
      callMessage: populatedCallMessage,
    });
  } catch (err) {
    console.error("Call log error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});




io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join_user_room", () => {
  const userId = socket.data.user?.id;

  if (!userId) return;

  socket.join(String(userId));

  console.log(
    `Socket ${socket.id} joined user room: ${userId}`
  );
});

  socket.on("join_conversation", (conversationId) => {
    socket.join(String(conversationId));
  });

  socket.on("typing", ({ conversationId, userId }) => {
    socket.to(String(conversationId)).emit("typing", { conversationId, userId });
  });

  socket.on("stop_typing", ({ conversationId, userId }) => {
    socket.to(String(conversationId)).emit("stop_typing", { conversationId, userId });
  });

  socket.on("call_user", ({ toUserId, offer, conversationId, callType, fromUser }) => {
    io.to(String(toUserId)).emit("incoming_call", {
      offer,
      conversationId,
      callType,
      fromUser,
    });
  });

  socket.on("answer_call", ({ toUserId, answer, conversationId }) => {
    io.to(String(toUserId)).emit("call_answered", {
      answer,
      conversationId,
    });
  });

  socket.on("ice_candidate", ({ toUserId, candidate, conversationId }) => {
    io.to(String(toUserId)).emit("ice_candidate", {
      candidate,
      conversationId,
    });
  });
socket.on("reject_call", ({ toUserId, conversationId, reason }) => {
  if (!toUserId || !conversationId) return;

  io.to(String(toUserId)).emit("call_rejected", {
    conversationId,
    reason: reason || "rejected",
  });
});

socket.on("end_call", ({ toUserId, conversationId, reason }) => {
  if (!toUserId || !conversationId) return;

  io.to(String(toUserId)).emit("call_ended", {
    conversationId,
    reason: reason || "ended",
  });
});

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});


app.post("/api/chat/create", authMiddleware, studentOnly, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    if (String(userId) === String(req.user.id)) {
      return res.status(400).json({ message: "You cannot chat with yourself" });
    }

    const targetUser = await UserModel.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const me = await UserModel.findById(req.user.id);
    const isConnected = me.connections.some(
      (id) => String(id) === String(userId)
    );

    if (!isConnected) {
      return res.status(403).json({ message: "Only connected users can chat" });
    }

    let conversation = await Conversation.findOne({
      members: { $all: [req.user.id, userId] },
    }).populate("members", "name email avatar headline");

    if (!conversation) {
      conversation = await Conversation.create({
        members: [req.user.id, userId],
        isAcceptedConnection: true,
      });

      conversation = await Conversation.findById(conversation._id).populate(
        "members",
        "name email avatar headline"
      );
    }

    const otherUser = conversation.members.find(
      (m) => String(m._id) !== String(req.user.id)
    );

    return res.status(201).json({
      conversation: {
        _id: conversation._id,
        otherUser,
        blockedBy: conversation.blockedBy,
        lastMessage: conversation.lastMessage || "",
        lastMessageType: conversation.lastMessageType || "text",
        lastMessageAt: conversation.lastMessageAt,
        unseenCount: 0,
      },
    });
  } catch (err) {
    console.error("Create conversation error:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
});


// =========== cloudanary=============//






















app.put(
  "/api/student/profile/upload-media",
  authMiddleware,
  studentOnly,
  upload.single("media"),
  async (req, res) => {
    try {
      const { mediaType } = req.body;

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const folders = {
        avatar: "gronxtiy/profile/avatar",
        coverImage: "gronxtiy/profile/cover",
        introVideo: "gronxtiy/profile/intro-video",
      };

      if (!folders[mediaType]) {
        return res.status(400).json({ message: "Invalid mediaType" });
      }

      const user = await UserModel.findById(req.user.id);

      if (!user) {
        return res.status(404).json({ message: "Student not found" });
      }

      const result = await uploadToR2(
        req.file.buffer,
        folders[mediaType],
        mediaType,
        req.file.mimetype
      );

      const publicUrl = createPublicUrl(result.key);

      if (mediaType === "avatar") {
        user.avatar = result.key;
      } else if (mediaType === "coverImage") {
        user.coverImage = result.key;
      } else {
        user.introVideoUrl = result.key;
      }

      await user.save();

      return res.json({
        message: `${mediaType} uploaded successfully to R2`,
        profile: buildProfileResponse(user),
        media: {
          key: result.key,
          url: publicUrl,
          contentType: result.contentType,
        },
      });
    } catch (err) {
      console.error("R2 profile media upload error:", err);

      return res.status(500).json({
        message: err.message || "Failed to upload profile media",
      });
    }
  }
);



savedPosts: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Post"
  }
]




























app.get(
  "/api/student/posts/hashtag/:tag",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const requestedTag = "#" + req.params.tag.toLowerCase();

      // Logged-in user's saved posts
      const user = await UserModel.findById(req.user.id).select("savedPosts");
      const savedIds = (user?.savedPosts || []).map((id) => id.toString());

      // Find posts with this hashtag
      //const posts = await Post.find({
        //tags: { $in: [requestedTag] },
      //}).sort({ createdAt: -1 });



      const posts = await Post.find({
  tags: {
    $elemMatch: {
      $regex: new RegExp(`^${requestedTag}$`, "i"),
    },
  },
}).sort({ createdAt: -1 });

      const formattedPosts = posts.map((post) => {
        const postObj = post.toObject();

        return {
          ...postObj,
          likesCount: post.likes?.length || 0,
          commentsCount: post.comments?.length || 0,
          isLiked:
            post.likes?.some((id) => id.toString() === req.user.id) || false,
          isSaved: savedIds.includes(post._id.toString()),
        };
      });

      res.json({
        hashtag: requestedTag,
        totalPosts: formattedPosts.length,
        posts: formattedPosts,
      });
    } catch (err) {
      console.error("Hashtag posts error:", err);
      res.status(500).json({
        message: err.message || "Server Error",
      });
    }
  }
);




































app.get("/api/student/posts/:id", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    return res.json(post);   // <-- Return the post directly
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
});

// ======================================================
// GET ALL HASHTAGS (ALL TIME)
// Used by Navbar -> Trending page
// ======================================================
app.get(
  "/api/student/all-hashtags",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit, 10) || 500, 1000);

      const hashtags = await Post.aggregate([
        {
          $match: {
            tags: {
              $exists: true,
              $ne: [],
            },
          },
        },

        {
          $unwind: "$tags",
        },

        {
          $group: {
            _id: {
              $toLower: "$tags",
            },
            displayTag: {
              $first: "$tags",
            },
            postCount: {
              $sum: 1,
            },
            totalLikes: {
              $sum: {
                $size: {
                  $ifNull: ["$likes", []],
                },
              },
            },
            totalComments: {
              $sum: {
                $size: {
                  $ifNull: ["$comments", []],
                },
              },
            },
          },
        },

        {
          $addFields: {
            engagementScore: {
              $add: [
                "$postCount",
                {
                  $multiply: ["$totalLikes", 2],
                },
                {
                  $multiply: ["$totalComments", 3],
                },
              ],
            },
          },
        },

        {
          $sort: {
            engagementScore: -1,
            postCount: -1,
            _id: 1,
          },
        },

        {
          $limit: limit,
        },
      ]);

      res.json(
        hashtags.map((item, index) => ({
          id: index + 1,
          tag: item.displayTag,
          postCount: item.postCount,
          posts: formatPostCount(item.postCount),
          engagementScore: item.engagementScore,
        }))
      );
    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: err.message,
      });
    }
  }
);




app.post(
  "/api/student/share/reel",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const { receiverId, reelId } = req.body;
      const senderId = req.user.id;

      // Validate required fields
      if (!receiverId || !reelId) {
        return res.status(400).json({
          message: "Receiver ID and reel ID are required.",
        });
      }

      if (
        !mongoose.Types.ObjectId.isValid(receiverId) ||
        !mongoose.Types.ObjectId.isValid(reelId)
      ) {
        return res.status(400).json({
          message: "Invalid receiver ID or reel ID.",
        });
      }

      if (String(senderId) === String(receiverId)) {
        return res.status(400).json({
          message: "You cannot share a reel with yourself.",
        });
      }

      // Find sender, receiver and the existing reel
      const [sender, receiver, reel] = await Promise.all([
        UserModel.findById(senderId).select("_id name connections"),
        UserModel.findById(receiverId).select("_id name"),
        Post.findOne({
          _id: reelId,
          postCategory: "reel",
        }),
      ]);

      if (!sender) {
        return res.status(404).json({
          message: "Your student account was not found.",
        });
      }

      if (!receiver) {
        return res.status(404).json({
          message: "Recipient not found.",
        });
      }

      if (!reel) {
        return res.status(404).json({
          message: "Reel not found.",
        });
      }

      // Only allow sharing with existing connections
      const isConnected = (sender.connections || []).some(
        (id) => String(id) === String(receiverId)
      );

      if (!isConnected) {
        return res.status(403).json({
          message: "You can only share reels with your connections.",
        });
      }

      // Find or create the exact two-member conversation
      let conversation = await Conversation.findOne({
        members: { $all: [senderId, receiverId] },
        $expr: { $eq: [{ $size: "$members" }, 2] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          members: [senderId, receiverId],
          isAcceptedConnection: true,
        });
      }

      // Match the block behavior used by your regular chat route
      if (
        conversation.blockedBy &&
        String(conversation.blockedBy) !== String(senderId)
      ) {
        return res.status(403).json({
          message: "You are blocked. Cannot send a reel.",
        });
      }

      // Save a reference to the existing reel, not a URL or a duplicate video
      const newMessage = await Message.create({
        conversationId: conversation._id,
        sender: senderId,
        receiver: receiverId,
        messageType: "reel",
        reelId: reel._id,
        text: "",
        seenBy: [senderId],
      });

      // Update the conversation list preview
      conversation.lastMessage = "🎬 Shared a reel";
      conversation.lastMessageType = "reel";
      conversation.lastMessageSender = senderId;
      conversation.lastMessageAt = new Date();

      if (Array.isArray(conversation.deletedFor)) {
        conversation.deletedFor = [];
      }

      await conversation.save();

      // Return the sender and reel data for rendering in the chat
      const populatedMessage = await Message.findById(newMessage._id)
        .populate("sender", "name avatar")
        .populate("reelId");

      // Notify chat participants through existing Socket.IO events
      io.to(String(conversation._id)).emit(
        "new_message",
        populatedMessage
      );

      io.to(String(receiverId)).emit("conversation_updated");
      io.to(String(senderId)).emit("conversation_updated");

      return res.status(201).json({
        message: "Reel shared successfully.",
        conversationId: conversation._id,
        chatMessage: populatedMessage,
      });
    } catch (error) {
      console.error("Share reel error:", error);

      return res.status(500).json({
        message: "Failed to share reel.",
      });
    }
  }
);





// Update student phone number
app.put(
  "/api/student/phone-number",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const { phoneNumber } = req.body;

      if (typeof phoneNumber !== "string") {
        return res.status(400).json({
          message: "Phone number is required.",
        });
      }

      const normalizedPhone = phoneNumber.trim();

      // Allow an empty number to clear the saved phone number.
      if (
        normalizedPhone &&
        !/^\+[1-9]\d{6,14}$/.test(normalizedPhone)
      ) {
        return res.status(400).json({
          message: "Enter a valid international phone number.",
        });
      }

      const user = await UserModel.findByIdAndUpdate(
        req.user.id,
        { $set: { phoneNumber: normalizedPhone } },
        { new: true, runValidators: true, select: "phoneNumber" }
      );

      if (!user) {
        return res.status(404).json({
          message: "Student not found.",
        });
      }

      return res.status(200).json({
        message: "Phone number saved successfully.",
        phoneNumber: user.phoneNumber,
      });
    } catch (error) {
      console.error("Phone number update error:", error);

      return res.status(500).json({
        message: "Failed to save phone number.",
      });
    }
  }
);





app.get(
  "/api/student/videos/database-count",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const totalVideos = await Post.countDocuments({
        videoUrl: { $exists: true, $nin: ["", null] },
      });

      console.log("TOTAL VIDEOS IN MONGODB:", totalVideos);

      res.json({
        success: true,
        totalVideos,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);








// ============================================
// WALK-IN DRIVE MODEL
// ============================================

const WalkInDriveSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },

    companyName: {
      type: String,
      required: function () {
        return this.status === "published";
      },
      trim: true,
    },

    companyLogo: {
      type: String,
      default: "",
    },

    jobTitle: {
      type: String,
      required: function () {
        return this.status === "published";
      },
      trim: true,
    },

    description: {
      type: String,
      required: function () {
        return this.status === "published";
      },
      trim: true,
    },

    skills: {
      type: [String],
      default: [],
    },

    qualification: {
      type: String,
      default: "",
    },

    experience: {
      type: String,
      default: "",
    },

    minSalary: {
      type: Number,
      default: null,
    },

    maxSalary: {
      type: Number,
      default: null,
    },

    vacancies: {
      type: Number,
      default: 1,
      min: 1,
    },

    interviewDate: {
      type: String,
      required: function () {
        return this.status === "published";
      },
    },

    startTime: {
      type: String,
      required: function () {
        return this.status === "published";
      },
    },

    endTime: {
      type: String,
      required: function () {
        return this.status === "published";
      },
    },

    city: {
      type: String,
      required: function () {
        return this.status === "published";
      },
      trim: true,
    },

    area: {
      type: String,
      default: "",
      trim: true,
    },

    state: {
      type: String,
      default: "",
      trim: true,
    },

    address: {
      type: String,
      required: function () {
        return this.status === "published";
      },
      trim: true,
    },

    contactPerson: {
      type: String,
      default: "",
    },

    contactEmail: {
      type: String,
      default: "",
    },

    contactPhone: {
      type: String,
      default: "",
    },

    instructions: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["draft", "published", "expired"],
      default: "draft",
      index: true,
    },
  },
  { timestamps: true }
);

WalkInDriveSchema.index({
  status: 1,
  interviewDate: 1,
  city: 1,
});

const WalkInDrive = mongoose.model(
  "WalkInDrive",
  WalkInDriveSchema
);


// ============================================
// WALK-IN APPLICATION MODEL
// ============================================

const WalkInApplicationSchema = new mongoose.Schema(
  {
    walkInDriveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "WalkInDrive",
      required: true,
      index: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: ["pending", "shortlisted", "rejected"],
      default: "pending",
    },

    appliedAt: {
      type: Date,
      default: Date.now,
    },

    recruiterNote: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications by the same student.
WalkInApplicationSchema.index(
  { walkInDriveId: 1, studentId: 1 },
  { unique: true }
);

const WalkInApplication = mongoose.model(
  "WalkInApplication",
  WalkInApplicationSchema
);










// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function getTodayDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getTomorrowDate() {
  const [year, month, day] = getTodayDate().split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));

  return [
    tomorrow.getUTCFullYear(),
    String(tomorrow.getUTCMonth() + 1).padStart(2, "0"),
    String(tomorrow.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseSkills(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch (_) {
      return value.split(",").map((item) => item.trim()).filter(Boolean);
    }
  }

  return [];
}

function parseOptionalNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function serializeDrive(drive) {
  const item = drive.toObject ? drive.toObject() : drive;

  return {
    ...item,
    companyLogoUrl: item.companyLogo
  ? getMediaPublicUrl(item.companyLogo)
  : "",
  };
}

async function expireOldDrives() {
  const today = getTodayDate();

  await WalkInDrive.updateMany(
    {
      status: "published",
      interviewDate: { $lt: today },
    },
    {
      $set: { status: "expired" },
    }
  );
}

function validatePublishedDrive(data) {
  const requiredFields = [
    "companyName",
    "jobTitle",
    "description",
    "interviewDate",
    "startTime",
    "endTime",
    "city",
    "address",
  ];

  for (const field of requiredFields) {
    if (!String(data[field] || "").trim()) {
      return `${field} is required before publishing`;
    }
  }

  if (!isValidDateString(data.interviewDate)) {
    return "Please provide a valid interview date";
  }

  if (data.interviewDate < getTodayDate()) {
    return "Interview date cannot be in the past";
  }

  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (
    !timePattern.test(data.startTime) ||
    !timePattern.test(data.endTime)
  ) {
    return "Please provide valid interview times";
  }

  if (data.endTime <= data.startTime) {
    return "End time must be later than start time";
  }

  if (
    data.minSalary !== null &&
    data.maxSalary !== null &&
    data.minSalary > data.maxSalary
  ) {
    return "Minimum salary cannot exceed maximum salary";
  }

  return null;
}

function getDriveData(body, recruiter) {
  return {
    companyName: String(
      body.companyName || recruiter.company || ""
    ).trim(),

    jobTitle: String(body.jobTitle || "").trim(),
    description: String(body.description || "").trim(),

    skills: parseSkills(body.skills),

    qualification: String(body.qualification || "").trim(),
    experience: String(body.experience || "").trim(),

    minSalary: parseOptionalNumber(body.minSalary),
    maxSalary: parseOptionalNumber(body.maxSalary),

    vacancies: Math.max(1, Number(body.vacancies) || 1),

    interviewDate: String(body.interviewDate || "").trim(),
    startTime: String(body.startTime || "").trim(),
    endTime: String(body.endTime || "").trim(),

    city: String(body.city || "").trim(),
    area: String(body.area || "").trim(),
    state: String(body.state || "").trim(),
    address: String(body.address || "").trim(),

    contactPerson: String(
      body.contactPerson || recruiter.name || ""
    ).trim(),

    contactEmail: String(
      body.contactEmail || recruiter.email || ""
    ).trim(),

    contactPhone: String(
      body.contactPhone || recruiter.phone || ""
    ).trim(),

    instructions: String(body.instructions || "").trim(),
  };
}

// ============================================
// WALK-IN DRIVE HELPERS
// ============================================

// Get today's date in India as YYYY-MM-DD.
// This avoids UTC date shifts.
const getIndiaToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = {};
  parts.forEach((part) => {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  });

  return `${values.year}-${values.month}-${values.day}`;
};

// Mark drives expired only after their interview date has passed.
const expireOldWalkInDrives = async () => {
  const today = getIndiaToday();

  await WalkInDrive.updateMany(
    {
      status: "published",
      interviewDate: { $lt: today },
    },
    {
      $set: { status: "expired" },
    }
  );
};

// Return a consistent drive response.
const formatWalkInDrive = (drive, applicationCount = 0) => {
  const item = drive.toObject ? drive.toObject() : drive;

  return {
    ...item,
    applicationCount,
    companyLogoUrl: item.companyLogo
  ? getMediaPublicUrl(item.companyLogo)
  : "",
  };
};

// ============================================
// RECRUITER: UPLOAD WALK-IN COMPANY LOGO
// ============================================

app.post(
  "/api/recruiter/walkin/upload-logo",
  authMiddleware,
  recruiterOnly,
  upload.single("logo"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select a company logo.",
        });
      }

      const result = await uploadToR2(
        req.file.buffer,
        "gronxtiy/walkin/company-logos",
        "jobImage",
        req.file.mimetype
      );

      return res.json({
        message: "Company logo uploaded successfully.",
        key: result.key,
        url: getMediaPublicUrl(result.key),
      });
    } catch (error) {
      console.error("Walk-in logo upload error:", error);

      return res.status(500).json({
        message: error.message || "Failed to upload company logo.",
      });
    }
  }
);

// ============================================
// RECRUITER: CREATE WALK-IN DRIVE
// ============================================

app.post(
  "/api/recruiter/walkin",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      const {
        companyName,
        companyLogo,
        jobTitle,
        description,
        skills,
        qualification,
        experience,
        minSalary,
        maxSalary,
        vacancies,
        interviewDate,
        startTime,
        endTime,
        city,
        area,
        state,
        address,
        contactPerson,
        contactEmail,
        contactPhone,
        instructions,
        status,
      } = req.body;

      const driveStatus = status === "published" ? "published" : "draft";

      if (
        driveStatus === "published" &&
        (!companyName ||
          !jobTitle ||
          !description ||
          !interviewDate ||
          !startTime ||
          !endTime ||
          !city ||
          !address)
      ) {
        return res.status(400).json({
          message:
            "Company name, job title, description, interview date, interview time, city and address are required to publish.",
        });
      }

      if (
  driveStatus === "published" &&
  interviewDate < getTodayDate()
) {
        return res.status(400).json({
          message: "Interview date cannot be in the past.",
        });
      }

      const drive = await WalkInDrive.create({
        recruiterId: req.user.id,
        companyName: companyName || "",
        companyLogo: companyLogo || "",
        jobTitle: jobTitle || "",
        description: description || "",
        skills: Array.isArray(skills)
          ? skills
          : typeof skills === "string"
            ? skills.split(",").map((skill) => skill.trim()).filter(Boolean)
            : [],
        qualification: qualification || "",
        experience: experience || "",
        minSalary:
          minSalary === "" || minSalary == null
            ? null
            : Number(minSalary),
        maxSalary:
          maxSalary === "" || maxSalary == null
            ? null
            : Number(maxSalary),
        vacancies: Number(vacancies) > 0 ? Number(vacancies) : 1,
        interviewDate: interviewDate || "",
        startTime: startTime || "",
        endTime: endTime || "",
        city: city || "",
        area: area || "",
        state: state || "",
        address: address || "",
        contactPerson: contactPerson || "",
        contactEmail: contactEmail || "",
        contactPhone: contactPhone || "",
        instructions: instructions || "",
        status: driveStatus,
      });

      return res.status(201).json({
        message:
          driveStatus === "published"
            ? "Walk-in drive published successfully."
            : "Walk-in drive saved as draft.",
        drive: serializeDrive(drive),
      });
    } catch (error) {
      console.error("Create walk-in drive error:", error);

      return res.status(500).json({
        message: error.message || "Failed to create walk-in drive.",
      });
    }
  }
);

// ============================================
// RECRUITER: GET MY WALK-IN DRIVES
// ============================================

app.get(
  "/api/recruiter/walkin",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      await expireOldWalkInDrives();

      const drives = await WalkInDrive.find({
        recruiterId: req.user.id,
      }).sort({ createdAt: -1 });

      const driveIds = drives.map((drive) => drive._id);

      const counts = await WalkInApplication.aggregate([
        {
          $match: {
            walkInDriveId: { $in: driveIds },
          },
        },
        {
          $group: {
            _id: "$walkInDriveId",
            count: { $sum: 1 },
          },
        },
      ]);

      const countMap = new Map(
        counts.map((item) => [String(item._id), item.count])
      );

      return res.json({
        drives: drives.map((drive) =>
          formatWalkInDrive(
            drive,
            countMap.get(String(drive._id)) || 0
          )
        ),
      });
    } catch (error) {
      console.error("Get recruiter walk-ins error:", error);

      return res.status(500).json({
        message: "Failed to load your walk-in drives.",
      });
    }
  }
);

// ============================================
// RECRUITER: UPDATE WALK-IN DRIVE
// ============================================

app.put(
  "/api/recruiter/walkin/:id",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      const drive = await WalkInDrive.findOne({
        _id: req.params.id,
        recruiterId: req.user.id,
      });

      if (!drive) {
        return res.status(404).json({
          message: "Walk-in drive not found.",
        });
      }

      const allowedFields = [
        "companyName",
        "companyLogo",
        "jobTitle",
        "description",
        "skills",
        "qualification",
        "experience",
        "minSalary",
        "maxSalary",
        "vacancies",
        "interviewDate",
        "startTime",
        "endTime",
        "city",
        "area",
        "state",
        "address",
        "contactPerson",
        "contactEmail",
        "contactPhone",
        "instructions",
      ];

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          drive[field] = req.body[field];
        }
      });

      if (typeof drive.skills === "string") {
        drive.skills = drive.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean);
      }

      if (req.body.status !== undefined) {
        if (!["draft", "published"].includes(req.body.status)) {
          return res.status(400).json({
            message: "Invalid walk-in drive status.",
          });
        }

        drive.status = req.body.status;
      }

      if (
        drive.status === "published" &&
        (!drive.companyName ||
          !drive.jobTitle ||
          !drive.description ||
          !drive.interviewDate ||
          !drive.startTime ||
          !drive.endTime ||
          !drive.city ||
          !drive.address)
      ) {
        return res.status(400).json({
          message: "Please complete all required fields before publishing.",
        });
      }

      if (
        drive.status === "published" &&
        drive.interviewDate < getIndiaToday()
      ) {
        return res.status(400).json({
          message: "Interview date cannot be in the past.",
        });
      }

      await drive.save();

      return res.json({
        message: "Walk-in drive updated successfully.",
        drive: serializeDrive(drive),
      });
    } catch (error) {
      console.error("Update walk-in drive error:", error);

      return res.status(500).json({
        message: error.message || "Failed to update walk-in drive.",
      });
    }
  }
);

// ============================================
// RECRUITER: DELETE WALK-IN DRIVE
// ============================================

app.delete(
  "/api/recruiter/walkin/:id",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      const drive = await WalkInDrive.findOneAndDelete({
        _id: req.params.id,
        recruiterId: req.user.id,
      });

      if (!drive) {
        return res.status(404).json({
          message: "Walk-in drive not found.",
        });
      }

      await WalkInApplication.deleteMany({
        walkInDriveId: drive._id,
      });

      return res.json({
        message: "Walk-in drive deleted successfully.",
      });
    } catch (error) {
      console.error("Delete walk-in drive error:", error);

      return res.status(500).json({
        message: "Failed to delete walk-in drive.",
      });
    }
  }
);

// ============================================
// RECRUITER: GET APPLICATIONS FOR ONE DRIVE
// ============================================

app.get(
  "/api/recruiter/walkin/:id/applications",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      const drive = await WalkInDrive.findOne({
        _id: req.params.id,
        recruiterId: req.user.id,
      });

      if (!drive) {
        return res.status(404).json({
          message: "Walk-in drive not found.",
        });
      }

      const applications = await WalkInApplication.find({
        walkInDriveId: drive._id,
      })
        .populate(
          "studentId",
          "name email phoneNumber headline location skills mainSkills avatar"
        )
        .sort({ appliedAt: -1 });

      return res.json({
        drive: formatWalkInDrive(drive),
        applications,
      });
    } catch (error) {
      console.error("Get walk-in applications error:", error);

      return res.status(500).json({
        message: "Failed to load walk-in applications.",
      });
    }
  }
);

// ============================================
// RECRUITER: CHANGE APPLICATION STATUS
// ============================================

app.put(
  "/api/recruiter/walkin/applications/:applicationId/status",
  authMiddleware,
  recruiterOnly,
  async (req, res) => {
    try {
      const { status, recruiterNote } = req.body;

      if (!["pending", "shortlisted", "rejected"].includes(status)) {
        return res.status(400).json({
          message: "Invalid application status.",
        });
      }

      const application = await WalkInApplication.findById(
        req.params.applicationId
      );

      if (!application) {
        return res.status(404).json({
          message: "Application not found.",
        });
      }

      const drive = await WalkInDrive.findOne({
        _id: application.walkInDriveId,
        recruiterId: req.user.id,
      });

      if (!drive) {
        return res.status(403).json({
          message: "You cannot update this application.",
        });
      }

      application.status = status;

      if (recruiterNote !== undefined) {
        application.recruiterNote = recruiterNote;
      }

      await application.save();

      return res.json({
        message: "Application status updated successfully.",
        application,
      });
    } catch (error) {
      console.error("Update walk-in application error:", error);

      return res.status(500).json({
        message: "Failed to update application status.",
      });
    }
  }
);

// ============================================
// STUDENT: BROWSE PUBLISHED WALK-IN DRIVES
// ============================================

app.get(
  "/api/student/walkin",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      await expireOldWalkInDrives();

      const {
        search = "",
        city = "",
        date = "all",
      } = req.query;

      const today = getIndiaToday();

      const filter = {
        status: "published",
        interviewDate: { $gte: today },
      };

      if (city && city !== "all") {
        filter.city = {
          $regex: `^${String(city).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i",
        };
      }

      if (date === "today") {
        filter.interviewDate = today;
      } else if (date === "tomorrow") {
        const tomorrowDate = new Date(`${today}T00:00:00+05:30`);
        tomorrowDate.setDate(tomorrowDate.getDate() + 1);

        const parts = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(tomorrowDate);

        filter.interviewDate = parts;
      } else if (date === "upcoming") {
        filter.interviewDate = { $gt: today };
      }

      if (search.trim()) {
        const safeSearch = String(search).replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

        filter.$or = [
          { jobTitle: { $regex: safeSearch, $options: "i" } },
          { companyName: { $regex: safeSearch, $options: "i" } },
          { city: { $regex: safeSearch, $options: "i" } },
          { area: { $regex: safeSearch, $options: "i" } },
          { skills: { $regex: safeSearch, $options: "i" } },
        ];
      }

      const drives = await WalkInDrive.find(filter)
        .sort({ interviewDate: 1, createdAt: -1 });

      const driveIds = drives.map((drive) => drive._id);

      const myApplications = await WalkInApplication.find({
        studentId: req.user.id,
        walkInDriveId: { $in: driveIds },
      }).select("walkInDriveId status");

      const appliedMap = new Map(
        myApplications.map((application) => [
          String(application.walkInDriveId),
          application,
        ])
      );

      return res.json({
        drives: drives.map((drive) => ({
          ...formatWalkInDrive(drive),
          hasApplied: appliedMap.has(String(drive._id)),
          myApplicationStatus:
            appliedMap.get(String(drive._id))?.status || null,
        })),
      });
    } catch (error) {
      console.error("Browse walk-in drives error:", error);

      return res.status(500).json({
        message: "Failed to load walk-in drives.",
      });
    }
  }
);

// ============================================
// STUDENT: GET DYNAMIC WALK-IN LOCATIONS
// ============================================

app.get(
  "/api/student/walkin/locations",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      await expireOldWalkInDrives();

      const today = getIndiaToday();

      const locations = await WalkInDrive.distinct("city", {
        status: "published",
        interviewDate: { $gte: today },
        city: { $nin: ["", null] },
      });

      return res.json({
        locations: locations.sort((a, b) =>
          a.localeCompare(b)
        ),
      });
    } catch (error) {
      console.error("Get walk-in locations error:", error);

      return res.status(500).json({
        message: "Failed to load walk-in locations.",
      });
    }
  }
);

// ============================================
// STUDENT: APPLY FOR A WALK-IN DRIVE
// ============================================

app.post(
  "/api/student/walkin/:id/apply",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      await expireOldWalkInDrives();

      const drive = await WalkInDrive.findOne({
        _id: req.params.id,
        status: "published",
        interviewDate: { $gte: getIndiaToday() },
      });

      if (!drive) {
        return res.status(404).json({
          message: "This walk-in drive is no longer available.",
        });
      }

      const existingApplication = await WalkInApplication.findOne({
        walkInDriveId: drive._id,
        studentId: req.user.id,
      });

      if (existingApplication) {
        return res.status(409).json({
          message: "You have already applied for this walk-in drive.",
          application: existingApplication,
        });
      }

      const application = await WalkInApplication.create({
        walkInDriveId: drive._id,
        studentId: req.user.id,
      });

      return res.status(201).json({
        message: "You applied for this walk-in drive successfully.",
        application,
      });
    } catch (error) {
      // The unique index also protects against two applications
      // being submitted at almost the same time.
      if (error.code === 11000) {
        return res.status(409).json({
          message: "You have already applied for this walk-in drive.",
        });
      }

      console.error("Apply for walk-in drive error:", error);

      return res.status(500).json({
        message: "Failed to apply for this walk-in drive.",
      });
    }
  }
);

// ============================================
// STUDENT: MY WALK-IN APPLICATIONS
// ============================================

app.get(
  "/api/student/walkin/my-applications",
  authMiddleware,
  studentOnly,
  async (req, res) => {
    try {
      const applications = await WalkInApplication.find({
        studentId: req.user.id,
      })
        .populate("walkInDriveId")
        .sort({ appliedAt: -1 });

      return res.json({
        applications: applications.map((application) => {
          const item = application.toObject();

          if (item.walkInDriveId) {
            item.walkInDriveId = formatWalkInDrive(
              item.walkInDriveId
            );
          }

          return item;
        }),
      });
    } catch (error) {
      console.error("Get my walk-in applications error:", error);

      return res.status(500).json({
        message: "Failed to load your walk-in applications.",
      });
    }
  }
);















const PORT = process.env.PORT || 3006;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});


