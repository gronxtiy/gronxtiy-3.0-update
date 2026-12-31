
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import axios from "axios";
import { io } from "socket.io-client";
import {
  Search,
  Send,
  MessageCircle,
  Trash2,
  ArrowLeft,
  Video,
  Phone,
  MoreVertical,
  Paperclip,
  ShieldBan,
  Mic,
  Square,
  X,
    Play,
  Pause,

} from "lucide-react";
import "./Messages.css";
import CallModal from "../componets/CallModal";


const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const SETTINGS_KEY = "gronxt_chat_settings";
const BLOCKED_KEY = "gronxt_blocked_chats";
const HIDDEN_KEY = "gronxt_hidden_chats";

const DEFAULT_PART_SIZE = 10 * 1024 * 1024;

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function getToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("userToken") ||
    localStorage.getItem("recruiterToken") ||
    localStorage.getItem("authToken") ||
    ""
  );
}

function getAuthConfig() {
  const token = getToken();

  return {
    withCredentials: true,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getId(value) {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
}

function getStudent(conversation) {
  return (
    conversation?.otherParticipant ||
    conversation?.studentId ||
    conversation?.student ||
    conversation?.user ||
    conversation?.candidate ||
    {}
  );
}

function getStudentId(conversation) {
  const student = getStudent(conversation);

  if (conversation?.otherParticipantRole === "student") {
    return getId(student);
  }

  return getId(
    conversation?.studentId ||
      conversation?.student?._id ||
      conversation?.user?._id ||
      conversation?.candidate?._id ||
      student?._id ||
      student?.id
  );
}

function getConversationId(conversation) {
  return String(conversation?._id || conversation?.id || "");
}

function getStudentName(conversation) {
  const student = getStudent(conversation);

  return (
    student?.name ||
    student?.fullName ||
    student?.username ||
    conversation?.studentName ||
    "Student"
  );
}

function getStudentRole(conversation) {
  const student = getStudent(conversation);

  return (
    student?.headline ||
    student?.jobTitle ||
    student?.role ||
    "Student"
  );
}

function getStudentAvatar(conversation) {
  const student = getStudent(conversation);

  return (
    student?.avatar ||
    student?.profileImage ||
    student?.profilePicture ||
    student?.profilePic ||
    student?.photo ||
    student?.image ||
    student?.studentSnapshot?.avatar ||
    student?.studentSnapshot?.profileImage ||
    ""
  );
}

function getAvatarText(name) {
  return String(name || "S")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();
}


function getApplicationStudentId(application) {
  return getId(
    application?.studentId ||
    application?.student?._id ||
    application?.student ||
    application?.studentSnapshot?._id
  );
}

function getApplicationStudentInfo(application) {
  const student = application?.student || {};
  const snapshot = application?.studentSnapshot || {};

  return {
    studentId: getApplicationStudentId(application),
    name:
      snapshot.name ||
      student.name ||
      student.fullName ||
      student.username ||
      "Student",
    avatar:
      snapshot.avatar ||
      snapshot.profileImage ||
      student.avatar ||
      student.profileImage ||
      student.profilePicture ||
      "",
    headline:
      snapshot.headline ||
      student.headline ||
      student.jobTitle ||
      "Student",
  };
}





















function getMessageId(message) {
  return String(message?._id || message?.id || "");
}

function getMessageText(message) {
  return message?.text || message?.content || "";
}

function getMessageTime(message) {
  const value = message?.createdAt || message?.timestamp;

  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isRecruiterMessage(message) {
  if (message?.senderRole) {
    return String(message.senderRole).toLowerCase() === "recruiter";
  }

  const senderId = getId(message?.senderId || message?.sender);
  const recruiterId = getId(
    message?.recruiterId || message?.conversation?.recruiterId
  );

  return Boolean(senderId && recruiterId && senderId === recruiterId);
}

function getMediaType(file) {
  const mimeType = getNormalizedMimeType(file);

  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";

  if (
    mimeType === "application/pdf" ||
    file.name?.toLowerCase().endsWith(".pdf")
  ) {
    return "document";
  }

  return "";
}


function getNormalizedMimeType(file) {
  const mimeType = String(file.type || "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (mimeType) return mimeType;

  if (file.name?.toLowerCase().endsWith(".pdf")) {
    return "application/pdf";
  }

  return "application/octet-stream";
}


function getAudioExtension(mimeType) {
  if (mimeType.includes("mp4")) return ".m4a";
  if (mimeType.includes("ogg")) return ".ogg";
  if (mimeType.includes("wav")) return ".wav";
  if (mimeType.includes("mpeg") || mimeType.includes("mp3")) return ".mp3";
  return ".webm";
}

function Toggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: 40,
        minWidth: 40,
        height: 22,
        padding: 2,
        border: "none",
        borderRadius: 20,
        background: checked ? "#2563eb" : "#cbd5e1",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: checked ? "flex-end" : "flex-start",
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }}
      />
    </button>
  );
}





function AudioMessagePlayer({ src }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return "0:00";

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${String(secs).padStart(2, "0")}`;
  };

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
      } catch (error) {
        console.error("Audio playback error:", error);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  const handleSeek = (event) => {
    const audio = audioRef.current;
    if (!audio) return;

    const time = Number(event.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  };

  return (
    <div className="instagram-audio-player">

      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) =>
          setDuration(event.currentTarget.duration || 0)
        }
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      />

      <button
        type="button"
        className="instagram-audio-play"
        onClick={togglePlayback}
        aria-label={playing ? "Pause audio" : "Play audio"}
      >
        {playing ? <Pause size={19} /> : <Play size={19} />}
      </button>

      <div className="instagram-audio-content">

        <div className="instagram-audio-wave">



          {Array.from({ length: 30 }, (_, index) => (





            <span
              key={index}
              className={
                index / 30 <= (duration ? currentTime / duration : 0)
                  ? "played"
                  : ""
              }
              style={{
                height: `${8 + ((index * 17) % 19)}px`,
              }}
            />
          ))}
        </div>

        <div className="instagram-audio-bottom">
          <span>{formatTime(currentTime)}</span>

          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={Math.min(currentTime, duration || 0)}
            onChange={handleSeek}
            aria-label="Audio progress"
          />

          <span>{formatTime(duration)}</span>
        </div>

      </div>
    </div>
  );
}









































export default function Messages({
  initialStudentId = "",
  pendingCall = null,
}) {
  const [conversations, setConversations] = useState([]);
  const [shortlistedCandidates, setShortlistedCandidates] = useState([]);
const [loadingShortlistedCandidates, setLoadingShortlistedCandidates] =
  useState(false);
  const [messagesByConversation, setMessagesByConversation] = useState({});
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFileName, setUploadFileName] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const [chatSettings, setChatSettings] = useState(() =>
    readStorage(SETTINGS_KEY, {})
  );
  const [blockedChats, setBlockedChats] = useState(() =>
    readStorage(BLOCKED_KEY, [])
  );
  const [hiddenChats, setHiddenChats] = useState(() =>
    readStorage(HIDDEN_KEY, [])
  );

  const socketRef = useRef(null);
  const selectedConversationIdRef = useRef("");
  const pendingCallHandledRef = useRef("");
  const messagesEndRef = useRef(null);
  const messagesHistoryRef = useRef(null);
  const fileInputRef = useRef(null);
  const uploadCancelledRef = useRef(false);
  const uploadAbortRef = useRef(null);
  const recorderRef = useRef(null);
  const recorderStreamRef = useRef(null);
  const recordingChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);


// Recruiter voice/video calling
const [callModal, setCallModal] = useState({
  open: false,
  mode: "outgoing",
  type: "audio",
  status: "Calling...",
  callId: "",
  fromUser: null,
});



const [localStream, setLocalStream] = useState(null);
const [remoteStream, setRemoteStream] = useState(null);

const localStreamRef = useRef(null);
const remoteStreamRef = useRef(null);
const peerConnectionRef = useRef(null);

const localVideoRef = useRef(null);
const remoteVideoRef = useRef(null);
const remoteAudioRef = useRef(null);

const pendingIceCandidatesRef = useRef([]);
const remoteDescriptionSetRef = useRef(false);
const activeCallIdRef = useRef("");
const callStartingRef = useRef(false);

































  const selectedConversation = conversations.find(
    (conversation) =>
      getConversationId(conversation) === selectedConversationId
  );

  const selectedMessages =
    messagesByConversation[selectedConversationId] || [];

  const getChatSettings = useCallback(
    (conversationId) => ({
      stopMessages: chatSettings[conversationId]?.stopMessages ?? false,
      stopCalls: chatSettings[conversationId]?.stopCalls ?? false,
    }),
    [chatSettings]
  );

  const selectedSettings = selectedConversationId
    ? getChatSettings(selectedConversationId)
    : { stopMessages: false, stopCalls: false };

  const isBlocked = selectedConversationId
    ? blockedChats.includes(selectedConversationId)
    : false;

  const messagingDisabled =
    !selectedConversation || selectedSettings.stopMessages || isBlocked;

  const callsDisabled =
    !selectedConversation || selectedSettings.stopCalls || isBlocked;

  useEffect(() => {
    selectedConversationIdRef.current = selectedConversationId;
  }, [selectedConversationId]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(chatSettings));
  }, [chatSettings]);

  useEffect(() => {
    localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedChats));
  }, [blockedChats]);

  useEffect(() => {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(hiddenChats));
  }, [hiddenChats]);

  const addMessageToConversation = useCallback(
    (conversationId, newMessage) => {
      if (!conversationId || !newMessage) return;

      setMessagesByConversation((previous) => {
        const current = previous[conversationId] || [];
        const newId = getMessageId(newMessage);

        if (
          newId &&
          current.some((item) => getMessageId(item) === newId)
        ) {
          return previous;
        }

        return {
          ...previous,
          [conversationId]: [...current, newMessage],
        };
      });
    },
    []
  );

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_BASE}/api/recruiter-student-chat/conversations`,
        getAuthConfig()
      );

      const data = response.data;
      const list = Array.isArray(data)
        ? data
        : data?.conversations || data?.chats || [];

      setConversations(list);
      return list;
    } catch (err) {
      console.error("Load recruiter conversations:", err);
      setError(getErrorMessage(err));
      return [];
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId) return [];

    setLoadingMessages(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_BASE}/api/recruiter-student-chat/${conversationId}/messages`,
        getAuthConfig()
      );

      const data = response.data;
      const list = Array.isArray(data) ? data : data?.messages || [];

      setMessagesByConversation((previous) => ({
        ...previous,
        [conversationId]: list,
      }));

      return list;
    } catch (err) {
      console.error("Load conversation messages:", err);
      setError(getErrorMessage(err));
      return [];
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const openConversation = useCallback(
    async (conversation) => {
      const conversationId = getConversationId(conversation);
      if (!conversationId) return;

      setSelectedConversationId(conversationId);
      selectedConversationIdRef.current = conversationId;
      setShowChatMenu(false);
      setShowMobileChat(true);
      setMessage("");

      await loadMessages(conversationId);
    },
    [loadMessages]
  );

  const openOrCreateStudentConversation = useCallback(
    async (studentId) => {
      const id = String(studentId || "").trim();
      if (!id) return;

      setCreating(true);
      setError("");

      try {
        const response = await axios.post(
          `${API_BASE}/api/recruiter-student-chat/create`,
          { studentId: id },
          getAuthConfig()
        );

        const conversation =
          response.data?.conversation || response.data?.chat;

        if (!conversation) {
          throw new Error(
            "The server did not return a conversation. Check the create-chat API response."
          );
        }

        const conversationId = getConversationId(conversation);

        setConversations((previous) => {
          const exists = previous.some(
            (item) => getConversationId(item) === conversationId
          );

          return exists
            ? previous.map((item) =>
                getConversationId(item) === conversationId
                  ? { ...item, ...conversation }
                  : item
              )
            : [conversation, ...previous];
        });

        setHiddenChats((previous) =>
          previous.filter((hiddenId) => hiddenId !== conversationId)
        );

        await openConversation(conversation);
        return conversation;
      } catch (err) {
        console.error("Open/create student conversation:", err);
        setError(getErrorMessage(err));
      } finally {
        setCreating(false);
      }
    },
    [openConversation]
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);





  // Load shortlisted candidates from all jobs posted by this recruiter.
useEffect(() => {
  let active = true;

  const loadShortlistedCandidates = async () => {
    setLoadingShortlistedCandidates(true);

    try {
      // 1. Get recruiter's jobs.
      const jobsResponse = await axios.get(
        `${API_BASE}/api/recruiter/my-jobs`,
        getAuthConfig()
      );

      const jobs = Array.isArray(jobsResponse.data)
        ? jobsResponse.data
        : [];

      if (!jobs.length) {
        if (active) setShortlistedCandidates([]);
        return;
      }

      // 2. Fetch applications for all recruiter jobs.
      const applicationResponses = await Promise.all(
        jobs.map((job) =>
          axios.get(
            `${API_BASE}/api/recruiter/job/${job._id}/applications`,
            getAuthConfig()
          )
        )
      );

      // 3. Keep shortlisted candidates only.
      const candidates = applicationResponses.flatMap(
        (response, index) => {
          const applications = Array.isArray(response.data)
            ? response.data
            : [];

          return applications
            .filter(
              (application) =>
                String(application.status || "").toLowerCase() ===
                "shortlisted"
            )
            .map((application) => {
              const student = getApplicationStudentInfo(application);

              return {
                ...student,
                applicationId: application._id,
                jobId: jobs[index]._id,
                jobTitle: jobs[index].title || "",
              };
            })
            .filter((candidate) => candidate.studentId);
        }
      );

      // 4. Avoid showing the same candidate multiple times
      // if they applied for multiple jobs.
      const uniqueCandidates = Array.from(
        new Map(
          candidates.map((candidate) => [
            candidate.studentId,
            candidate,
          ])
        ).values()
      );

      if (active) {
        setShortlistedCandidates(uniqueCandidates);
      }
    } catch (err) {
      console.error(
        "Load shortlisted recruiter candidates:",
        err.response?.data || err
      );

      if (active) {
        setShortlistedCandidates([]);
      }
    } finally {
      if (active) {
        setLoadingShortlistedCandidates(false);
      }
    }
  };

  loadShortlistedCandidates();

  return () => {
    active = false;
  };
}, []);

  useEffect(() => {
    if (!initialStudentId) return;
    openOrCreateStudentConversation(initialStudentId);
  }, [initialStudentId, openOrCreateStudentConversation]);






  // Socket.IO events.
  useEffect(() => {
    if (!API_BASE) return;

    const token = getToken();

    const socket = io(API_BASE, {
  withCredentials: true,
  auth: token ? { token } : {},
  transports: ["polling", "websocket"],
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});


    socketRef.current = socket;


    // Connection debugging
socket.on("disconnect", (reason) => {
  console.warn("Recruiter socket disconnected:", reason);
});

socket.on("connect_error", (err) => {
  console.error("Recruiter socket connection error:", err.message);
});

socket.on("connect", () => {
  console.log("Recruiter socket connected:", socket.id);
  socket.emit("join_recruiter_student_room", { token });
});

    socket.on("connect", () => {
      socket.emit("join_recruiter_student_room", { token });
    });

    socket.on("recruiter_student_new_message", (payload) => {
      const conversationId = getId(
        payload?.conversationId ||
          payload?.conversation?._id ||
          payload?.message?.conversationId
      );

      const newMessage = payload?.message || payload;

      if (!conversationId || !newMessage) return;

      addMessageToConversation(conversationId, newMessage);
      loadConversations();
    });

    socket.on("recruiter_student_conversation_updated", () => {
      loadConversations();
    });

    // Clear Chat is synchronized for both participants.
    socket.on("recruiter_student_chat_cleared", (payload) => {
      const conversationId = getId(
        payload?.conversationId || payload?.conversation?._id
      );

      if (!conversationId) return;

      setMessagesByConversation((previous) => ({
        ...previous,
        [conversationId]: [],
      }));

      loadConversations();
    });

    socket.on("connect_error", (err) => {
      console.error("Recruiter chat socket connection error:", err.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [addMessageToConversation, loadConversations]);

  useEffect(() => {
    if (selectedConversationId) {
      socketRef.current?.emit("join_recruiter_student_conversation", {
        conversationId: selectedConversationId,
      });
    }
  }, [selectedConversationId]);




useEffect(() => {
  const history = messagesHistoryRef.current;

  if (!history || loadingMessages) return;

  requestAnimationFrame(() => {
    history.scrollTo({
      top: history.scrollHeight,
      behavior: "smooth",
    });
  });
}, [selectedMessages.length, selectedConversationId, loadingMessages]);







  const filteredConversations = useMemo(() => {
    const term = search.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const id = getConversationId(conversation);

      if (hiddenChats.includes(id)) return false;

      const name = getStudentName(conversation).toLowerCase();
      const role = getStudentRole(conversation).toLowerCase();

      return name.includes(term) || role.includes(term);
    });
  }, [conversations, search, hiddenChats]);








  const filteredShortlistedCandidates = useMemo(() => {
  const term = search.trim().toLowerCase();

  if (!term) return [];

  return shortlistedCandidates.filter((candidate) => {
    return (
      candidate.name.toLowerCase().includes(term) ||
      candidate.headline.toLowerCase().includes(term) ||
      candidate.jobTitle.toLowerCase().includes(term)
    );
  });
}, [shortlistedCandidates, search]);









  const updateChatSetting = (conversationId, settingName, value) => {
    setChatSettings((previous) => ({
      ...previous,
      [conversationId]: {
        stopMessages: previous[conversationId]?.stopMessages ?? false,
        stopCalls: previous[conversationId]?.stopCalls ?? false,
        ...previous[conversationId],
        [settingName]: value,
      },
    }));
  };

  const toggleBlockChat = (conversationId) => {
    setBlockedChats((previous) =>
      previous.includes(conversationId)
        ? previous.filter((id) => id !== conversationId)
        : [...previous, conversationId]
    );
  };

  // Upload a file directly to R2 using multipart presigned URLs.
  const uploadMedia = async (file) => {
    if (!selectedConversation || !file || uploading || messagingDisabled) {
      return;
    }

    const mediaType = getMediaType(file);
    const contentType = getNormalizedMimeType(file);

    if (!mediaType) {
  window.alert("Please select an image, video, audio, or PDF file.");
  return;
}

    const conversationId = getConversationId(selectedConversation);

    uploadCancelledRef.current = false;
    setUploading(true);
    setUploadProgress(0);
    setUploadFileName(file.name);
    setError("");

    let uploadId = "";
    let key = "";
    let completed = false;

    try {
      const startResponse = await axios.post(
        `${API_BASE}/api/recruiter-student-chat/${conversationId}/media-upload/start`,
        {
          fileName: file.name,
          contentType,
          fileSize: file.size,
          mediaType,
        },
        getAuthConfig()
      );

      key = startResponse.data?.key;
      uploadId = startResponse.data?.uploadId;

      const partSize =
        Number(startResponse.data?.partSize) || DEFAULT_PART_SIZE;

      if (!key || !uploadId) {
        throw new Error("The server did not return the R2 upload details.");
      }

      const totalParts = Math.ceil(file.size / partSize);
      const parts = [];

      for (let partNumber = 1; partNumber <= totalParts; partNumber += 1) {
        if (uploadCancelledRef.current) {
          throw new Error("Upload cancelled.");
        }

        const partUrlResponse = await axios.post(
          `${API_BASE}/api/recruiter-student-chat/${conversationId}/media-upload/part-url`,
          {
            key,
            uploadId,
            partNumber,
          },
          getAuthConfig()
        );

        const uploadUrl =
          partUrlResponse.data?.url ||
          partUrlResponse.data?.uploadUrl ||
          partUrlResponse.data?.presignedUrl;

        if (!uploadUrl) {
          throw new Error(
            `The server did not return an upload URL for part ${partNumber}.`
          );
        }

        const start = (partNumber - 1) * partSize;
        const end = Math.min(start + partSize, file.size);
        const chunk = file.slice(start, end);

        const uploadResponse = await fetch(uploadUrl, {
  method: "PUT",
  body: chunk,
  mode: "cors",
  credentials: "omit",
});

if (!uploadResponse.ok) {
  const errorText = await uploadResponse.text();

  throw new Error(
    `R2 upload failed (${uploadResponse.status}): ${errorText || uploadResponse.statusText}`
  );
}

const uploadResponseHeaders = uploadResponse.headers;

        const etag = uploadResponseHeaders.get("ETag");

        if (!etag) {
          throw new Error(
            "R2 did not return the ETag header. Please check your bucket CORS configuration and expose the ETag header."
          );
        }

        parts.push({
          PartNumber: partNumber,
          ETag: etag,
        });
      }

      if (uploadCancelledRef.current) {
        throw new Error("Upload cancelled.");
      }

      const completeResponse = await axios.post(
        `${API_BASE}/api/recruiter-student-chat/${conversationId}/media-upload/complete`,
        {
          key,
          uploadId,
          parts,
          fileName: file.name,
          contentType,
          fileSize: file.size,
          mediaType,
        },
        getAuthConfig()
      );

      completed = true;
      setUploadProgress(100);

      const savedMessage =
        completeResponse.data?.chatMessage ||
        completeResponse.data?.messageData ||
        completeResponse.data?.newMessage;

      if (savedMessage) {
        addMessageToConversation(conversationId, savedMessage);
      } else {
        await loadMessages(conversationId);
      }

      await loadConversations();
    } catch (err) {
      if (uploadId && key && !completed) {
        try {
          await axios.post(
            `${API_BASE}/api/recruiter-student-chat/${conversationId}/media-upload/abort`,
            { key, uploadId },
            getAuthConfig()
          );
        } catch (abortError) {
          console.warn("Could not abort chat media upload:", abortError);
        }
      }

      if (!uploadCancelledRef.current) {
        console.error("Recruiter chat media upload:", err);
        setError(getErrorMessage(err));
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadFileName("");
      uploadCancelledRef.current = false;
      uploadAbortRef.current = null;
    }
  };

  const cancelUpload = async () => {
    uploadCancelledRef.current = true;
    uploadAbortRef.current?.abort?.();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    // Reset so the same file can be selected again.
    event.target.value = "";

    if (file) uploadMedia(file);
  };

  // Voice recording.
  const startVoiceRecording = async () => {
    if (recording || uploading || messagingDisabled) return;

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      window.alert(
        "Voice recording is not supported in this browser. Please use HTTPS or a supported browser."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      recorderStreamRef.current = stream;
      recordingChunksRef.current = [];

      let mimeType = "";

      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        mimeType = "audio/webm;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        mimeType = "audio/webm";
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        mimeType = "audio/mp4";
      } else if (MediaRecorder.isTypeSupported("audio/ogg")) {
        mimeType = "audio/ogg";
      }

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          recordingChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const finalMimeType =
          recorder.mimeType || mimeType || "audio/webm";

        const normalizedMimeType = finalMimeType
          .split(";")[0]
          .trim()
          .toLowerCase();

        const blob = new Blob(recordingChunksRef.current, {
          type: normalizedMimeType,
        });

        recordingChunksRef.current = [];

        recorderStreamRef.current?.getTracks().forEach((track) => {
          track.stop();
        });

        recorderStreamRef.current = null;
        recorderRef.current = null;

        if (blob.size > 0) {
          const file = new File(
            [blob],
            `voice-message-${Date.now()}${getAudioExtension(
              normalizedMimeType
            )}`,
            { type: normalizedMimeType }
          );

          await uploadMedia(file);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((previous) => previous + 1);
      }, 1000);
    } catch (err) {
      console.error("Start voice recording:", err);
      setError(
        err?.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access and try again."
          : getErrorMessage(err)
      );
    }
  };

  const stopVoiceRecording = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    setRecording(false);

    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  };

  const discardVoiceRecording = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    recordingChunksRef.current = [];
    setRecording(false);

    if (recorderRef.current?.state === "recording") {
      recorderRef.current.onstop = () => {
        recorderStreamRef.current?.getTracks().forEach((track) => {
          track.stop();
        });

        recorderStreamRef.current = null;
        recorderRef.current = null;
      };

      recorderRef.current.stop();
    } else {
      recorderStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      recorderStreamRef.current = null;
      recorderRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
      }

      recorderStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });
    };
  }, []);

  const sendMessage = async (event) => {
    event?.preventDefault();

    const text = message.trim();

    if (!selectedConversation || !text || sending) return;

    if (messagingDisabled) {
      window.alert("Messaging is disabled for this chat.");
      return;
    }

    const conversationId = getConversationId(selectedConversation);

    setSending(true);
    setError("");

    try {
      const response = await axios.post(
        `${API_BASE}/api/recruiter-student-chat/${conversationId}/message`,
        { text },
        getAuthConfig()
      );

      // The backend returns chatMessage.
      const savedMessage =
        response.data?.chatMessage ||
        response.data?.messageData ||
        response.data?.newMessage;

      if (savedMessage && typeof savedMessage === "object") {
        addMessageToConversation(conversationId, savedMessage);
      } else {
        await loadMessages(conversationId);
      }

      setMessage("");
      loadConversations();
    } catch (err) {
      console.error("Send recruiter message:", err);
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };


























































// Stop media and close the current WebRTC connection.
const cleanupCall = useCallback(() => {
  if (peerConnectionRef.current) {
    peerConnectionRef.current.ontrack = null;
    peerConnectionRef.current.onicecandidate = null;
    peerConnectionRef.current.close();
    peerConnectionRef.current = null;
  }

  localStreamRef.current?.getTracks().forEach((track) => {
    track.stop();
  });

  remoteStreamRef.current?.getTracks().forEach((track) => {
    track.stop();
  });

  localStreamRef.current = null;
  remoteStreamRef.current = null;

  setLocalStream(null);
  setRemoteStream(null);

  if (localVideoRef.current) {
    localVideoRef.current.srcObject = null;
  }

  if (remoteVideoRef.current) {
    remoteVideoRef.current.srcObject = null;
  }

  if (remoteAudioRef.current) {
    remoteAudioRef.current.srcObject = null;
  }

  pendingIceCandidatesRef.current = [];
  remoteDescriptionSetRef.current = false;
  activeCallIdRef.current = "";
  callStartingRef.current = false;
}, []);

// Create the WebRTC connection.
const createPeerConnection = useCallback((callId) => {
  const socket = socketRef.current;

  if (!socket) {
    throw new Error("Chat connection is not available.");
  }

  const peer = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  });

  peerConnectionRef.current = peer;

  const remoteMedia = new MediaStream();
  remoteStreamRef.current = remoteMedia;
  setRemoteStream(remoteMedia);

  // Send ICE candidates to the student.
  peer.onicecandidate = (event) => {
    if (event.candidate && activeCallIdRef.current === callId) {
      socket.emit("recruiter_student_ice_candidate", {
        callId,
        data: event.candidate,
      });
    }
  };

  // Receive the student's audio/video.
  peer.ontrack = (event) => {
    const stream = event.streams?.[0];

    if (stream) {
      stream.getTracks().forEach((track) => {
        if (
          !remoteMedia.getTracks().some(
            (existingTrack) => existingTrack.id === track.id
          )
        ) {
          remoteMedia.addTrack(track);
        }
      });
    } else if (
      !remoteMedia.getTracks().some(
        (existingTrack) => existingTrack.id === event.track.id
      )
    ) {
      remoteMedia.addTrack(event.track);
    }

    setRemoteStream(remoteMedia);
  };

  // Add recruiter microphone/camera tracks.
  localStreamRef.current?.getTracks().forEach((track) => {
    peer.addTrack(track, localStreamRef.current);
  });

  return peer;
}, []);
















const startCall = async (type, targetConversation = selectedConversation) => {
  if (!targetConversation) {
    window.alert("Please select a conversation first.");
    return;
  }

  const conversationId = getConversationId(targetConversation);

  if (!conversationId) {
    window.alert("Conversation ID is missing.");
    return;
  }

  // Check the actual conversation being called.
  const targetIsBlocked = blockedChats.includes(conversationId);
  const targetCallsStopped =
    chatSettings[conversationId]?.stopCalls ?? false;

  if (targetIsBlocked || targetCallsStopped) {
    window.alert(
      targetIsBlocked
        ? "This conversation is blocked. Unblock it before calling."
        : "Calls are disabled for this conversation. Enable calls in chat settings."
    );
    return;
  }

  if (callStartingRef.current) return;

  callStartingRef.current = true;

  const callType = type === "Video" ? "video" : "audio";

  try {
    const response = await axios.post(
      `${API_BASE}/api/recruiter-student-chat/${conversationId}/call`,
      { callType },
      getAuthConfig()
    );

    const call =
      response.data?.call ||
      response.data?.callSession ||
      response.data;

    const callId = getId(call);

    if (!callId) {
      throw new Error("Call ID was not returned by the server.");
    }

    activeCallIdRef.current = callId;

    setCallModal({
      open: true,
      mode: "outgoing",
      type: callType,
      status: "Ringing...",
      callId,
      fromUser: null,
    });
  } catch (error) {
    callStartingRef.current = false;

    console.error("Start recruiter call error:", error);

    window.alert(
      error.response?.data?.message ||
        error.message ||
        "Unable to start call."
    );
  }
};
































useEffect(() => {
  const socket = socketRef.current;
  if (!socket) return;

  // STUDENT ACCEPTED THE CALL
  const handleCallAccepted = async (payload) => {
    const callId = String(
      payload?.callId ||
      payload?.call?._id ||
      payload?.call?.id ||
      ""
    );

    if (!callId || callId !== activeCallIdRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callModal.type === "video",
      });

      localStreamRef.current = stream;
      setLocalStream(stream);

      const peer = createPeerConnection(callId);

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socket.emit("recruiter_student_call_offer", {
        callId,
        data: peer.localDescription,
      });

      setCallModal((prev) => ({
        ...prev,
        status: "Connecting...",
      }));
    } catch (error) {
      console.error("Recruiter call connection error:", error);

      try {
        await axios.post(
          `${API_BASE}/api/recruiter-student-chat/call/${callId}/end`,
          {},
          getAuthConfig()
        );
      } catch (endError) {
        console.error("Unable to end failed call:", endError);
      }

      cleanupCall();
      setCallModal((prev) => ({ ...prev, open: false }));
      window.alert(
        "Unable to access your camera or microphone. Please check browser permissions."
      );
    }
  };

  // STUDENT ANSWER RECEIVED
  const handleCallAnswer = async (payload) => {
    const callId = String(payload?.callId || "");

    if (callId !== activeCallIdRef.current) return;

    const peer = peerConnectionRef.current;
    if (!peer || !payload?.data) return;

    try {
      await peer.setRemoteDescription(
        new RTCSessionDescription(payload.data)
      );

      remoteDescriptionSetRef.current = true;

      const pendingCandidates = pendingIceCandidatesRef.current.splice(0);

      for (const candidate of pendingCandidates) {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      }

      setCallModal((prev) => ({
        ...prev,
        status: "Connected",
      }));
    } catch (error) {
      console.error("Error processing call answer:", error);
    }
  };

  // STUDENT ICE CANDIDATE RECEIVED
  const handleIceCandidate = async (payload) => {
    const callId = String(payload?.callId || "");

    if (callId !== activeCallIdRef.current || !payload?.data) return;

    try {
      if (
        peerConnectionRef.current &&
        remoteDescriptionSetRef.current
      ) {
        await peerConnectionRef.current.addIceCandidate(
          new RTCIceCandidate(payload.data)
        );
      } else {
        pendingIceCandidatesRef.current.push(payload.data);
      }
    } catch (error) {
      console.error("Error adding ICE candidate:", error);
    }
  };

  // STUDENT REJECTED THE CALL
  const handleCallRejected = (payload) => {
    const callId = String(payload?.callId || "");

    if (callId !== activeCallIdRef.current) return;

    cleanupCall();
    setCallModal((prev) => ({ ...prev, open: false }));
  };

  // CALL ENDED BY THE STUDENT
  const handleCallEnded = (payload) => {
    const callId = String(payload?.callId || "");

    if (callId !== activeCallIdRef.current) return;

    cleanupCall();
    setCallModal((prev) => ({ ...prev, open: false }));
  };




  // CALL MISSED (STUDENT DID NOT ANSWER)
const handleCallMissed = (payload) => {
  const callId = String(payload?.callId || "");

  if (callId !== activeCallIdRef.current) return;

  console.log("Recruiter call missed:", callId);

  cleanupCall();

  setCallModal((prev) => ({
    ...prev,
    open: false,
    status: "Call missed",
  }));
};

  socket.on("recruiter_student_call_accepted", handleCallAccepted);
  socket.on("recruiter_student_call_answer", handleCallAnswer);
  socket.on("recruiter_student_ice_candidate", handleIceCandidate);
  socket.on("recruiter_student_call_rejected", handleCallRejected);
  socket.on("recruiter_student_call_ended", handleCallEnded);
  socket.on("recruiter_student_call_missed", handleCallMissed);

  return () => {
    socket.off("recruiter_student_call_accepted", handleCallAccepted);
    socket.off("recruiter_student_call_answer", handleCallAnswer);
    socket.off("recruiter_student_ice_candidate", handleIceCandidate);
    socket.off("recruiter_student_call_rejected", handleCallRejected);
    socket.off("recruiter_student_call_ended", handleCallEnded);
    socket.off("recruiter_student_call_missed", handleCallMissed);
  };
}, [callModal.type, createPeerConnection, cleanupCall]);




const endCall = async () => {
  const callId = activeCallIdRef.current;

  try {
    if (callId) {
      await axios.post(
        `${API_BASE}/api/recruiter-student-chat/call/${callId}/end`,
        {},
        getAuthConfig()
      );
    }
  } catch (error) {
    console.error("Error ending call:", error);
  } finally {
    cleanupCall();
    setCallModal((prev) => ({
      ...prev,
      open: false,
      status: "Call ended",
    }));
  }
};







useEffect(() => {
  if (!pendingCall?.requestId || !pendingCall?.studentId) return;

  const requestKey = String(pendingCall.requestId);

  if (pendingCallHandledRef.current === requestKey) return;

  pendingCallHandledRef.current = requestKey;

  openOrCreateStudentConversation(pendingCall.studentId).then(
    (conversation) => {
      if (!conversation) return;

      window.setTimeout(() => {
        startCall(
          pendingCall.callType === "video" ? "Video" : "Voice",
          conversation
        );
      }, 300);
    }
  );
}, [pendingCall, openOrCreateStudentConversation, startCall]);












  // Hide Conversation: only removes it from this recruiter's local list.
  const deleteChat = () => {
    if (!selectedConversation) return;

    const conversationId = getConversationId(selectedConversation);
    const name = getStudentName(selectedConversation);

    const confirmed = window.confirm(
      `Hide the conversation with ${name} from your list? This does not delete it from the server or from the student's account.`
    );

    if (!confirmed) return;

    setHiddenChats((previous) =>
      previous.includes(conversationId)
        ? previous
        : [...previous, conversationId]
    );

    setSelectedConversationId("");
    selectedConversationIdRef.current = "";
    setShowChatMenu(false);
    setShowMobileChat(false);
  };

  // Clear Chat: deletes all messages for both recruiter and student.
  const clearChat = async () => {
    if (!selectedConversation || uploading || recording) return;

    const conversationId = getConversationId(selectedConversation);
    const name = getStudentName(selectedConversation);

    const confirmed = window.confirm(
      `Clear all messages with ${name}? This permanently deletes the chat messages for both you and the student.`
    );

    if (!confirmed) return;

    setError("");

    try {
      await axios.delete(
        `${API_BASE}/api/recruiter-student-chat/${conversationId}/clear`,
        getAuthConfig()
      );

      setMessagesByConversation((previous) => ({
        ...previous,
        [conversationId]: [],
      }));

      setShowChatMenu(false);
      await loadConversations();
    } catch (err) {
      console.error("Clear recruiter-student chat:", err);
      setError(getErrorMessage(err));
    }
  };

  const lastMessageFor = (conversation) => {
    const id = getConversationId(conversation);
    const list = messagesByConversation[id] || [];
    return list[list.length - 1];
  };

  const getMessagePreview = (item) => {
  if (!item) return "Open to view messages";

  if (item.messageType === "image") return "📷 Image";
  if (item.messageType === "video") return "🎥 Video";
  if (item.messageType === "audio") return "🎤 Audio";









  

  if (item.messageType === "document") {
    return `📄 ${item.fileName || "PDF document"}`;
  }

  return getMessageText(item) || "Open to view messages";
};

  const renderMessageMedia = (item) => {
    if (item.messageType === "image" && item.image) {
      return (
        <a
          href={item.image}
          target="_blank"
          rel="noreferrer"
          className="messages-media-link"
        >
          <img
            src={item.image}
            alt="Shared image"
            className="messages-message-image"
            loading="lazy"
          />
        </a>
      );
    }

    if (item.messageType === "video" && item.video) {
      return (
        <video
          src={item.video}
          controls
          playsInline
          preload="metadata"
          className="messages-message-video"
        />
      );
    }

    if (item.messageType === "audio" && item.audio) {
  return <AudioMessagePlayer src={item.audio} />;
}






if (item.messageType === "document" && item.document) {
  return (
    <div className="messages-document">
      <div className="messages-document-info">
        <span className="messages-document-icon">📄</span>

        <div className="messages-document-details">
          <strong>
            {item.fileName || "PDF document"}
          </strong>
          <small>
            {item.mediaSize
              ? `${(item.mediaSize / (1024 * 1024)).toFixed(2)} MB`
              : "PDF file"}
          </small>
        </div>
      </div>

      <div className="messages-document-actions">
        <a
          href={item.document}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open PDF
        </a>

        <a
          href={item.document}
          download={item.fileName || "document.pdf"}
          target="_blank"
          rel="noopener noreferrer"
        >
          Download
        </a>
      </div>
    </div>
  );
}





















    return null;
  };

  return (
    <div className="messages-layout">
      {/* CONVERSATION LIST */}
      <aside
        className={`messages-sidebar ${
          showMobileChat ? "messages-sidebar-hidden-mobile" : ""
        }`}
      >
        <div className="messages-sidebar-header">
          <div>
            <h2>Messages</h2>
            <p>Your conversations</p>
          </div>
          <MessageCircle size={24} />
        </div>

        <div className="messages-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search conversations or candidates..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="messages-chat-list">




          {/* SHORTLISTED CANDIDATE SEARCH RESULTS */}
{search.trim() && (
  <>
    <div className="messages-search-section-title">
      Shortlisted Candidates
    </div>

    {loadingShortlistedCandidates ? (
      <p className="messages-empty">
        Searching shortlisted candidates...
      </p>
    ) : filteredShortlistedCandidates.length > 0 ? (
      filteredShortlistedCandidates.map((candidate) => (
        <button
          type="button"
          key={candidate.studentId}
          className="messages-chat-item messages-candidate-search-item"
          disabled={creating}
          onClick={() =>
            openOrCreateStudentConversation(candidate.studentId)
          }
        >
          <div className="messages-avatar">
            {candidate.avatar ? (
              <img
                src={candidate.avatar}
                alt={candidate.name}
                className="messages-profile-image"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              getAvatarText(candidate.name)
            )}
          </div>

          <div className="messages-chat-item-content">
            <div className="messages-chat-item-top">
              <strong>{candidate.name}</strong>
              <span className="messages-shortlisted-label">
                Shortlisted
              </span>
            </div>

            <span className="messages-chat-role">
              {candidate.headline}
            </span>

            <span className="messages-last-message">
              {candidate.jobTitle}
            </span>
          </div>
        </button>
      ))
    ) : (
      <p className="messages-empty">
        No shortlisted candidates found.
      </p>
    )}
  </>
)}
          {loadingConversations && conversations.length === 0 && (
            <p className="messages-empty">Loading conversations...</p>
          )}

          {!loadingConversations && filteredConversations.length === 0 && (
            <p className="messages-empty">
              No conversations yet. Open a student from Interviews to start.
            </p>
          )}

          {filteredConversations.map((conversation) => {
            const id = getConversationId(conversation);
            const name = getStudentName(conversation);
            const role = getStudentRole(conversation);
            const lastMessage = lastMessageFor(conversation);

            return (
              <button
                type="button"
                key={id}
                className={`messages-chat-item ${
                  selectedConversationId === id
                    ? "messages-chat-item-active"
                    : ""
                }`}
                onClick={() => openConversation(conversation)}
              >
                <div className="messages-avatar">
                  {getStudentAvatar(conversation) ? (
                    <img
                      src={getStudentAvatar(conversation)}
                      alt={name}
                      className="messages-profile-image"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    getAvatarText(name)
                  )}
                </div>

                <div className="messages-chat-item-content">
                  <div className="messages-chat-item-top">
                    <strong>{name}</strong>
                    {blockedChats.includes(id) && (
                      <ShieldBan size={15} title="Blocked locally" />
                    )}
                  </div>

                  <span className="messages-chat-role">{role}</span>

                  <span className="messages-last-message">
                    {getMessagePreview(lastMessage)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* SELECTED CONVERSATION */}
      <main
        className={`messages-conversation ${
          !showMobileChat ? "messages-conversation-hidden-mobile" : ""
        }`}
      >
        {!selectedConversation ? (
          <div className="messages-no-chat">
            <MessageCircle size={48} />
            <h3>Select a conversation</h3>
            <p>Choose a student to view your messages.</p>
            {creating && <p>Opening conversation...</p>}
          </div>
        ) : (
          <>



          
            <header className="messages-chat-header">
              <button
                type="button"
                className="messages-back-button"
                aria-label="Back to conversations"
                onClick={() => setShowMobileChat(false)}
              >
                <ArrowLeft size={20} />
              </button>

              <div className="messages-avatar">
                {getStudentAvatar(selectedConversation) ? (
                  <img
                    src={getStudentAvatar(selectedConversation)}
                    alt={getStudentName(selectedConversation)}
                    className="messages-profile-image"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  getAvatarText(getStudentName(selectedConversation))
                )}
              </div>

              <div className="messages-chat-header-info">
                <h3>{getStudentName(selectedConversation)}</h3>
                <p>
                  {isBlocked
                    ? "Blocked locally"
                    : getStudentRole(selectedConversation)}
                </p>
              </div>

              <div className="messages-header-actions">
                <button
                  type="button"
                  className="messages-icon-button"
                  aria-label="Voice call"
                  title={callsDisabled ? "Calls disabled" : "Voice call"}
                  disabled={callsDisabled}
                  onClick={() => startCall("Voice")}
                >
                  <Phone size={19} />
                </button>

                <button
                  type="button"
                  className="messages-icon-button"
                  aria-label="Video call"
                  title={callsDisabled ? "Calls disabled" : "Video call"}
                  disabled={callsDisabled}
                  onClick={() => startCall("Video")}
                >
                  <Video size={20} />
                </button>





















                <div className="messages-chat-menu-wrap">
                  <button
                    type="button"
                    className="messages-icon-button"
                    aria-label="Chat options"
                    aria-expanded={showChatMenu}
                    onClick={() => setShowChatMenu((previous) => !previous)}
                  >
                    <MoreVertical size={21} />
                  </button>

                  {showChatMenu && (
                    <div className="messages-chat-menu">
                      <div className="chat-menu-title">Chat Settings</div>

                      <div className="chat-menu-setting">
                        <div>
                          <strong>Stop Messages</strong>
                          <small>Disable sending messages on this device</small>
                        </div>
                        <Toggle
                          label="Stop Messages for this chat"
                          checked={selectedSettings.stopMessages}
                          onChange={(value) =>
                            updateChatSetting(
                              selectedConversationId,
                              "stopMessages",
                              value
                            )
                          }
                        />
                      </div>

                      <div className="chat-menu-setting">
                        <div>
                          <strong>Stop Calls</strong>
                          <small>Disable calls on this device</small>
                        </div>
                        <Toggle
                          label="Stop Calls for this chat"
                          checked={selectedSettings.stopCalls}
                          onChange={(value) =>
                            updateChatSetting(
                              selectedConversationId,
                              "stopCalls",
                              value
                            )
                          }
                        />
                      </div>

                      <button
                        type="button"
                        className="chat-menu-action block-action"
                        onClick={() =>
                          toggleBlockChat(selectedConversationId)
                        }
                      >
                        <ShieldBan size={17} />
                        {isBlocked ? "Unblock User" : "Block User"}
                      </button>

                      <button
                        type="button"
                        className="chat-menu-action delete-action"
                        onClick={clearChat}
                        disabled={uploading || recording}
                      >
                        <Trash2 size={17} />
                        Clear Chat for Both
                      </button>

                      <button
                        type="button"
                        className="chat-menu-action delete-action"
                        onClick={deleteChat}
                      >
                        <Trash2 size={17} />
                        Hide Conversation
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {error && (
              <div className="messages-status-notice" role="alert">
                <span>{error}</span>
                <button type="button" onClick={() => setError("")}>
                  Dismiss
                </button>
              </div>
            )}

            {isBlocked && (
              <div className="messages-status-notice">
                <ShieldBan size={17} />
                <span>
                  You blocked this conversation locally. This does not block
                  the student on the server.
                </span>
              </div>
            )}

            {!isBlocked && selectedSettings.stopMessages && (
              <div className="messages-status-notice">
                <MessageCircle size={17} />
                <span>Messaging is stopped in your local settings.</span>
              </div>
            )}





            <section
  className="messages-history"
  ref={messagesHistoryRef}
>






              {loadingMessages ? (
                <p className="messages-empty">Loading messages...</p>
              ) : selectedMessages.length === 0 ? (
                <div className="messages-empty-conversation">
                  <MessageCircle size={35} />
                  <p>No messages yet. Start the conversation.</p>
                </div>
              ) : (
                selectedMessages.map((item, index) => {
                  const mine = isRecruiterMessage(item);
                  const media = renderMessageMedia(item);

                  return (
                    <div
                      key={
                        getMessageId(item) ||
                        `${index}-${getMessageText(item)}`
                      }
                      className={`messages-message-row ${
                        mine
                          ? "messages-message-row-me"
                          : "messages-message-row-them"
                      }`}
                    >
                      <div
                        className={`messages-bubble ${
                          mine
                            ? "messages-bubble-me"
                            : "messages-bubble-them"
                        }`}
                      >
                        {media}

                        {getMessageText(item) && (
                          <p>{getMessageText(item)}</p>
                        )}

                        <span>{getMessageTime(item)}</span>
                      </div>
                    </div>
                  );
                })
              )}

              <div ref={messagesEndRef} />
            </section>










            {uploading && (
              <div className="messages-upload-status">
                <div className="messages-upload-status-top">
                  <span>Sending...</span>
                  <strong>{uploadProgress}%</strong>
                  <button
                    type="button"
                    onClick={cancelUpload}
                    aria-label="Cancel upload"
                    title="Cancel upload"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="messages-upload-progress-track">
                  <div
                    className="messages-upload-progress-fill"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {recording && (
              <div className="messages-recording-status">
                <span className="messages-recording-dot" />
                <span>
                  Recording voice message — {recordingSeconds}s
                </span>

                <button
                  type="button"
                  onClick={stopVoiceRecording}
                  title="Stop and send recording"
                >
                  <Square size={15} />
                  Send
                </button>

                <button
                  type="button"
                  onClick={discardVoiceRecording}
                  title="Discard recording"
                >
                  <X size={16} />
                  Cancel
                </button>
              </div>
            )}

            <form className="messages-composer" onSubmit={sendMessage}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,audio/*,application/pdf,.pdf"
                hidden
                onChange={handleFileChange}
              />

              <button
                type="button"
                className="messages-icon-button"
                aria-label="Attach image, video, audio or PDF"
title="Attach image, video, audio or PDF"
                disabled={messagingDisabled || uploading || recording}
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip size={20} />
              </button>

              <button
                type="button"
                className="messages-icon-button"
                aria-label="Record voice message"
                title="Record voice message"
                disabled={messagingDisabled || uploading || recording}
                onClick={startVoiceRecording}
              >
                <Mic size={20} />
              </button>

              <input
                type="text"
                placeholder={
                  isBlocked
                    ? "Unblock this conversation to message..."
                    : selectedSettings.stopMessages
                    ? "Messages are stopped..."
                    : recording
                    ? "Recording voice message..."
                    : "Type a message..."
                }
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                disabled={messagingDisabled || sending || recording}
              />

              <button
                type="submit"
                className="messages-send-button"
                aria-label="Send message"
                disabled={
                  messagingDisabled ||
                  sending ||
                  uploading ||
                  recording ||
                  !message.trim()
                }
              >
                <Send size={19} />
              </button>
            </form>
          </>
        )}
      </main>



          <CallModal
      open={callModal.open}
      type={callModal.type}
      mode={callModal.mode}
      status={callModal.status}
      user={getStudent(selectedConversation)}
      localStream={localStream}
      remoteStream={remoteStream}
      onAccept={() => {}}
      onReject={endCall}
      onEnd={endCall}
      remoteAudioRef={remoteAudioRef}
      remoteVideoRef={remoteVideoRef}
      localVideoRef={localVideoRef}
    />

    </div>
  );
}
