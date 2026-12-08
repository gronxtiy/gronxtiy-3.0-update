
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import axios from "axios";
import { io } from "socket.io-client";
import {
  ArrowLeft,
  Building2,
  MessageCircle,
  Search,
  Send,
  MoreVertical,
  RefreshCw,
  X,
  Paperclip,
  Trash2,
  Mic,
  Square,
  Loader2,
} from "lucide-react";
import "./StudentRecruiterMessages.css";
import CallModal from "./CallModal";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const DEFAULT_PART_SIZE = 10 * 1024 * 1024;

function getToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    ""
  );
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getRecruiter(conversation) {
  return (
    conversation?.recruiter ||
    conversation?.recruiterId ||
    conversation?.otherParticipant ||
    conversation?.otherUser ||
    {}
  );
}

function getRecruiterName(conversation) {
  const recruiter = getRecruiter(conversation);

  return (
    recruiter?.name ||
    recruiter?.companyName ||
    recruiter?.company ||
    "Recruiter"
  );
}

function getCompanyLogo(conversation) {
  const recruiter = getRecruiter(conversation);

  return (
    recruiter?.companyLogo ||
    recruiter?.logo ||
    recruiter?.companyId?.logo ||
    recruiter?.companyId?.companyLogo ||
    recruiter?.company?.logo ||
    recruiter?.company?.companyLogo ||
    recruiter?.companyDetails?.logo ||
    ""
  );
}

function getRecruiterCompany(conversation) {
  const recruiter = getRecruiter(conversation);

  return (
    recruiter?.companyName ||
    recruiter?.company ||
    recruiter?.name ||
    "Company"
  );
}

function getMessageText(message) {
  return message?.text || "";
}

function formatTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getNormalizedMimeType(file) {
  const mimeType = String(file?.type || "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (mimeType) return mimeType;

  if (file?.name?.toLowerCase().endsWith(".pdf")) {
    return "application/pdf";
  }

  return "application/octet-stream";
}

function getMediaType(file) {
  const mimeType = getNormalizedMimeType(file);

  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";

  if (
    mimeType === "application/pdf" ||
    file?.name?.toLowerCase().endsWith(".pdf")
  ) {
    return "document";
  }

  return "";
}

function getAudioExtension(type) {
  const mime = String(type || "").split(";")[0].toLowerCase();

  const extensions = {
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/aac": "aac",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/3gpp": "3gp",
  };

  return extensions[mime] || "webm";
}

function getCallId(payload) {
  return String(
    payload?.callId ||
    payload?.call?._id ||
    payload?.call?.id ||
    payload?._id ||
    ""
  );
}

export default function StudentRecruiterMessages({
  initialRecruiterId = "",
  onBack,
}) {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadFileName, setUploadFileName] = useState("");

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const socketRef = useRef(null);
  const selectedIdRef = useRef(null);
  const messagesEndRef = useRef(null);
  const draftRef = useRef(null);
  const fileInputRef = useRef(null);

  const uploadSessionRef = useRef(null);
  const uploadCancelledRef = useRef(false);
  const uploadControllerRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const recordingStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const discardRecordingRef = useRef(false);

  const token = getToken();

  // ================= API =================

  const api = useCallback(() => {
    return axios.create({
      baseURL: API_BASE,
      withCredentials: true,
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    });
  }, [token]);

  // ================= CALLING STATE =================

  const [callModal, setCallModal] = useState({
    open: false,
    type: "voice",
    mode: "incoming",
    status: "ringing",
    localStream: null,
    remoteStream: null,
    fromUser: null,
  });

  const callIdRef = useRef(null);
  const callTypeRef = useRef("audio");
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const pendingIceCandidatesRef = useRef([]);

  const remoteAudioRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localVideoRef = useRef(null);

  // ================= CALL CLEANUP =================

  const cleanupCall = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      localStreamRef.current = null;
    }

    pendingIceCandidatesRef.current = [];
    callIdRef.current = null;
    callTypeRef.current = "audio";

    setCallModal({
      open: false,
      type: "voice",
      mode: "incoming",
      status: "ringing",
      localStream: null,
      remoteStream: null,
      fromUser: null,
    });
  }, []);

  // ================= CREATE WEBRTC PEER =================

  const createRecruiterPeer = useCallback((callId, stream) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });

    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit(
          "recruiter_student_ice_candidate",
          {
            callId,
            data: event.candidate,
          }
        );
      }
    };

    pc.ontrack = (event) => {
      const remoteStream = event.streams?.[0];

      if (remoteStream) {
        setCallModal((previous) => ({
          ...previous,
          remoteStream,
          status: "connected",
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      console.log(
        "Recruiter-student WebRTC:",
        pc.connectionState
      );

      if (
        pc.connectionState === "failed" ||
        pc.connectionState === "disconnected"
      ) {
        console.warn("Recruiter-student call connection:", pc.connectionState);
      }
    };

    peerRef.current = pc;

    return pc;
  }, []);

  // ================= INCOMING CALL =================

  const handleRecruiterIncomingCall = useCallback((payload) => {
    const call = payload?.call;
    
 console.log("CALL ID CHECK:", call?._id, call?.id);
    const callId = String(call?._id || call?.id || "");

    if (!callId) {
      console.error("Incoming call has no call ID:", payload);
      return;
    }

    if (callIdRef.current) {
      console.log("Already handling a call.");
      return;
    }

    callIdRef.current = callId;

    const callType = call?.callType === "video" ? "video" : "audio";
    callTypeRef.current = callType;


    console.log("OPENING RECRUITER CALL MODAL", {
  callId,
  callType,
});

    setCallModal({
      open: true,
      type: callType === "video" ? "video" : "voice",
      mode: "incoming",
      status: "ringing",
      localStream: null,
      remoteStream: null,
      fromUser: payload?.caller || {},
    });
  }, []);

  // ================= ACCEPT CALL =================

  const acceptRecruiterCall = useCallback(async () => {
    const callId = callIdRef.current;

    if (!callId) {
      setError("Call information is missing.");
      return;
    }

    try {
      setError("");

      const callType = callTypeRef.current;

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera and microphone access is not supported.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video:
          callType === "video"
            ? {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: "user",
              }
            : false,
      });

      localStreamRef.current = stream;

      createRecruiterPeer(callId, stream);

      setCallModal((previous) => ({
        ...previous,
        mode: "connected",
        status: "connecting",
        localStream: stream,
      }));

      await api().post(
        `/api/recruiter-student-chat/call/${callId}/accept`
      );
    } catch (err) {
      console.error("Accept recruiter call:", err);

      setError(getErrorMessage(err));

      try {
        await api().post(
          `/api/recruiter-student-chat/call/${callId}/end`
        );
      } catch (endError) {
        console.error("Could not end failed call:", endError);
      }

      cleanupCall();
    }
  }, [api, createRecruiterPeer, cleanupCall]);

  // ================= RECEIVE CALL OFFER =================

  const handleRecruiterCallOffer = useCallback(async (payload) => {
    try {
      const callId = getCallId(payload);

      if (
        !callId ||
        callId !== String(callIdRef.current || "") ||
        !peerRef.current ||
        !payload?.data
      ) {
        return;
      }

      const pc = peerRef.current;

      await pc.setRemoteDescription(
        new RTCSessionDescription(payload.data)
      );

      for (const candidate of pendingIceCandidatesRef.current) {
        await pc.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      }

      pendingIceCandidatesRef.current = [];

      const answer = await pc.createAnswer();

      await pc.setLocalDescription(answer);

      socketRef.current?.emit(
        "recruiter_student_call_answer",
        {
          callId,
          data: answer,
        }
      );

      setCallModal((previous) => ({
        ...previous,
        status: "connecting",
      }));
    } catch (err) {
      console.error("Handle recruiter call offer:", err);
      setError("Could not connect the call.");
    }
  }, []);

  // ================= RECEIVE ICE CANDIDATES =================

  const handleRecruiterIceCandidate = useCallback(async (payload) => {
    try {
      const callId = getCallId(payload);

      if (
        !callId ||
        callId !== String(callIdRef.current || "") ||
        !payload?.data
      ) {
        return;
      }

      const pc = peerRef.current;

      if (!pc || !pc.remoteDescription) {
        pendingIceCandidatesRef.current.push(payload.data);
        return;
      }

      await pc.addIceCandidate(
        new RTCIceCandidate(payload.data)
      );
    } catch (err) {
      console.error("Recruiter ICE candidate error:", err);
    }
  }, []);

  // ================= REJECT CALL =================

  const rejectRecruiterCall = useCallback(async () => {
    const callId = callIdRef.current;

    try {
      if (callId) {
        await api().post(
          `/api/recruiter-student-chat/call/${callId}/reject`
        );
      }
    } catch (err) {
      console.error("Reject recruiter call:", err);
    } finally {
      cleanupCall();
    }
  }, [api, cleanupCall]);

  // ================= END CALL =================

  const endRecruiterCall = useCallback(async () => {
    const callId = callIdRef.current;

    try {
      if (callId) {
        await api().post(
          `/api/recruiter-student-chat/call/${callId}/end`
        );
      }
    } catch (err) {
      console.error("End recruiter call:", err);
    } finally {
      cleanupCall();
    }
  }, [api, cleanupCall]);

  // ================= CALL ENDED EVENT =================

  const handleRecruiterCallEnded = useCallback((payload) => {
    const eventCallId = getCallId(payload);

    if (
      !eventCallId ||
      eventCallId !== String(callIdRef.current || "")
    ) {
      return;
    }

    cleanupCall();
  }, [cleanupCall]);

  // ================= CALL REJECTED EVENT =================

  const handleRecruiterCallRejected = useCallback((payload) => {
    const eventCallId = getCallId(payload);

    if (
      !eventCallId ||
      eventCallId !== String(callIdRef.current || "")
    ) {
      return;
    }

    cleanupCall();
    setError("The recruiter rejected the call.");
  }, [cleanupCall]);

  // ================= SELECTED CONVERSATION REF =================

  useEffect(() => {
    selectedIdRef.current = selectedConversation?._id || null;
  }, [selectedConversation?._id]);

  // ================= CONVERSATIONS =================

  const loadConversations = useCallback(async () => {
    try {
      setError("");

      const response = await api().get(
        "/api/recruiter-student-chat/conversations"
      );

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.conversations || [];

      setConversations(data);

      setSelectedConversation((current) => {
        if (!current?._id) return current;

        return (
          data.find(
            (item) =>
              String(item._id) === String(current._id)
          ) || current
        );
      });

      return data;
    } catch (err) {
      console.error("Load recruiter conversations:", err);
      setError(getErrorMessage(err));
      return [];
    } finally {
      setLoadingConversations(false);
    }
  }, [api]);

  // ================= LOAD MESSAGES =================

  const loadMessages = useCallback(
    async (conversationId) => {
      if (!conversationId) return;

      try {
        setLoadingMessages(true);
        setError("");

        const response = await api().get(
          `/api/recruiter-student-chat/${conversationId}/messages`
        );

        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.messages || [];

        if (
          String(selectedIdRef.current) ===
          String(conversationId)
        ) {
          setMessages(data);
        }
      } catch (err) {
        console.error("Load recruiter messages:", err);
        setMessages([]);
        setError(getErrorMessage(err));
      } finally {
        setLoadingMessages(false);
      }
    },
    [api]
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // ================= SOCKET CONNECTION =================

  useEffect(() => {
    if (!API_BASE || !token) return;

    const socket = io(API_BASE, {
      withCredentials: true,
      autoConnect: true,
      auth: { token },
    });

    socketRef.current = socket;

    const handleConnect = () => {
      socket.emit("join_recruiter_student_room", { token });

      if (selectedIdRef.current) {
        socket.emit("join_recruiter_student_conversation", {
          conversationId: selectedIdRef.current,
        });
      }
    };

    const handleNewMessage = (incoming) => {
      const conversationId = String(
        incoming?.conversationId ||
        incoming?.message?.conversationId ||
        incoming?.chatMessage?.conversationId ||
        ""
      );

      const newMessage =
        incoming?.chatMessage ||
        incoming?.message ||
        incoming;

      if (
        conversationId &&
        conversationId === String(selectedIdRef.current)
      ) {
        setMessages((previous) => {
          const newId = newMessage?._id;

          if (
            newId &&
            previous.some(
              (item) => String(item._id) === String(newId)
            )
          ) {
            return previous;
          }

          return [...previous, newMessage];
        });
      }

      loadConversations();
    };

    const handleConversationUpdated = () => {
      loadConversations();
    };

    const handleChatCleared = (payload) => {
      const conversationId = String(
        payload?.conversationId || ""
      );

      if (
        conversationId &&
        conversationId === String(selectedIdRef.current)
      ) {
        setMessages([]);
      }

      loadConversations();
    };

    const handleRoomJoined = (result) => {
      if (result?.success === false) {
        setError("Could not connect to recruiter messaging.");
      }
    };

    const handleConversationError = (result) => {
      setError(
        result?.message || "Could not join this conversation."
      );
    };

    socket.on("connect", handleConnect);
    socket.on("recruiter_student_new_message", handleNewMessage);
    socket.on(
      "recruiter_student_conversation_updated",
      handleConversationUpdated
    );
    socket.on("recruiter_student_chat_cleared", handleChatCleared);
    socket.on("recruiter_student_room_joined", handleRoomJoined);
    socket.on(
      "recruiter_student_conversation_error",
      handleConversationError
    );














    // Recruiter-student call events.
// Recruiter-student call events.
socket.on(
  "recruiter_student_incoming_call",
  (payload) => {
    console.log("STUDENT RECEIVED INCOMING CALL:", payload);
    handleRecruiterIncomingCall(payload);
  }
);
    socket.on(
      "recruiter_student_call_offer",
      handleRecruiterCallOffer
    );

    socket.on(
      "recruiter_student_ice_candidate",
      handleRecruiterIceCandidate
    );

    socket.on(
      "recruiter_student_call_rejected",
      handleRecruiterCallRejected
    );

    socket.on(
      "recruiter_student_call_ended",
      handleRecruiterCallEnded
    );

    return () => {
      socket.off("connect", handleConnect);
      socket.off("recruiter_student_new_message", handleNewMessage);
      socket.off(
        "recruiter_student_conversation_updated",
        handleConversationUpdated
      );
      socket.off("recruiter_student_chat_cleared", handleChatCleared);
      socket.off("recruiter_student_room_joined", handleRoomJoined);
      socket.off(
        "recruiter_student_conversation_error",
        handleConversationError
      );

      socket.off(
        "recruiter_student_incoming_call",
        handleRecruiterIncomingCall
      );

      socket.off(
        "recruiter_student_call_offer",
        handleRecruiterCallOffer
      );

      socket.off(
        "recruiter_student_ice_candidate",
        handleRecruiterIceCandidate
      );

      socket.off(
        "recruiter_student_call_rejected",
        handleRecruiterCallRejected
      );

      socket.off(
        "recruiter_student_call_ended",
        handleRecruiterCallEnded
      );

      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    token,
    loadConversations,
    handleRecruiterIncomingCall,
    handleRecruiterCallOffer,
    handleRecruiterIceCandidate,
    handleRecruiterCallRejected,
    handleRecruiterCallEnded,
  ]);

  // ================= ATTACH CALL MEDIA ELEMENTS =================

  useEffect(() => {
    if (localVideoRef.current && callModal.localStream) {
      localVideoRef.current.srcObject = callModal.localStream;
      localVideoRef.current.play().catch(() => {});
    }

    if (remoteAudioRef.current && callModal.remoteStream) {
      remoteAudioRef.current.srcObject = callModal.remoteStream;
      remoteAudioRef.current.play().catch(() => {});
    }

    if (remoteVideoRef.current && callModal.remoteStream) {
      remoteVideoRef.current.srcObject = callModal.remoteStream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [
    callModal.localStream,
    callModal.remoteStream,
    callModal.open,
  ]);

  // ================= CALL UNMOUNT CLEANUP =================

  useEffect(() => {
    return () => {
      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        localStreamRef.current = null;
      }

      pendingIceCandidatesRef.current = [];
      callIdRef.current = null;
    };
  }, []);

  // ================= SELECT CONVERSATION =================

  useEffect(() => {
    const conversationId = selectedConversation?._id;

    if (!conversationId) {
      setMessages([]);
      return;
    }

    if (socketRef.current?.connected) {
      socketRef.current.emit(
        "join_recruiter_student_conversation",
        { conversationId }
      );
    }

    loadMessages(conversationId);
  }, [selectedConversation?._id, loadMessages]);

  useEffect(() => {
    if (loadingMessages) return;

    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({
        behavior: "auto",
        block: "end",
      });
    });
  }, [messages, loadingMessages, selectedConversation?._id]);

  const openConversation = (conversation) => {
    setSelectedConversation(conversation);
    selectedIdRef.current = conversation?._id || null;

    setMobileChatOpen(true);
    setShowMenu(false);
    setError("");
  };

  // ================= START CONVERSATION =================

  const startConversation = async (recruiterId) => {
    if (!recruiterId) {
      setError("Recruiter ID is missing.");
      return;
    }

    try {
      setError("");

      const response = await api().post(
        "/api/recruiter-student-chat/create",
        { recruiterId }
      );

      const conversation =
        response.data?.conversation || response.data;

      if (!conversation?._id) {
        throw new Error(
          "The server did not return a conversation."
        );
      }

      const updated = await loadConversations();

      const found = updated.find(
        (item) =>
          String(item._id) === String(conversation._id)
      );

      openConversation(found || conversation);
    } catch (err) {
      console.error("Start recruiter conversation:", err);
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    if (!initialRecruiterId || loadingConversations) return;

    const existing = conversations.find((conversation) => {
      const recruiter = getRecruiter(conversation);

      return (
        String(recruiter?._id || recruiter) ===
        String(initialRecruiterId)
      );
    });

    if (existing) {
      openConversation(existing);
    } else {
      startConversation(initialRecruiterId);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRecruiterId, loadingConversations]);

  // ================= MESSAGE OWNERSHIP =================

  const isMyMessage = (message) => {
    const senderId =
      message?.senderId?._id ||
      message?.senderId ||
      message?.sender?._id ||
      message?.sender;

    return (
      message?.senderRole === "student" ||
      (message?.senderRole !== "recruiter" &&
        senderId &&
        String(senderId) ===
          String(localStorage.getItem("userId") || ""))
    );
  };

  // ================= SEND TEXT MESSAGE =================

  const sendMessage = async (event) => {
    event.preventDefault();

    const cleanText = draft.trim();

    if (
      !cleanText ||
      !selectedConversation?._id ||
      sending ||
      uploading
    ) {
      return;
    }

    try {
      setSending(true);
      setError("");

      const response = await api().post(
        `/api/recruiter-student-chat/${selectedConversation._id}/message`,
        { text: cleanText }
      );

      const payload = response.data;

      const sentMessage =
        payload?.chatMessage ||
        (typeof payload?.message === "object"
          ? payload.message
          : null);

      if (sentMessage) {
        setMessages((previous) => {
          if (
            sentMessage._id &&
            previous.some(
              (item) => String(item._id) === String(sentMessage._id)
            )
          ) {
            return previous;
          }

          return [...previous, sentMessage];
        });
      } else {
        await loadMessages(selectedConversation._id);
      }

      setDraft("");
      await loadConversations();
    } catch (err) {
      console.error("Send recruiter message:", err);
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
      draftRef.current?.focus();
    }
  };

  // ================= R2 MEDIA UPLOAD =================

  const uploadMedia = async (file) => {
    const conversationId = selectedConversation?._id;

    if (!conversationId || !file || uploading || sending) return;

    const mediaType = getMediaType(file);

    if (!mediaType) {
      setError(
        "Please select a supported image, video, audio or PDF file."
      );
      return;
    }

    const contentType = getNormalizedMimeType(file);

    if (!contentType) {
      setError("The selected file has no valid media type.");
      return;
    }

    uploadCancelledRef.current = false;
    uploadSessionRef.current = null;

    const controller = new AbortController();
    uploadControllerRef.current = controller;

    setUploading(true);
    setUploadProgress(0);
    setUploadFileName(file.name);
    setError("");

    let session = null;
    let uploadCompleted = false;

    try {
      const startResponse = await api().post(
  `/api/recruiter-student-chat/${conversationId}/media-upload/start`,
  {
    fileName: file.name,
    contentType,
    fileSize: file.size,
    mediaType,
  }
);

      session = {
        key: startResponse.data?.key,
        uploadId: startResponse.data?.uploadId,
        partSize:
          Number(startResponse.data?.partSize) ||
          DEFAULT_PART_SIZE,
      };

      if (!session.key || !session.uploadId) {
        throw new Error(
          "The server did not return upload information."
        );
      }

      uploadSessionRef.current = session;

      const parts = [];
      const totalParts = Math.ceil(
        file.size / session.partSize
      );

      for (let index = 0; index < totalParts; index += 1) {
        if (uploadCancelledRef.current) {
          throw new Error("UPLOAD_CANCELLED");
        }

        const partNumber = index + 1;
        const start = index * session.partSize;
        const end = Math.min(
          start + session.partSize,
          file.size
        );

        const chunk = file.slice(start, end);

        const urlResponse = await api().post(
          `/api/recruiter-student-chat/${conversationId}/media-upload/part-url`,
          {
            key: session.key,
            uploadId: session.uploadId,
            partNumber,
          }
        );

        const uploadUrl = urlResponse.data?.url;

        if (!uploadUrl) {
          throw new Error(
            "Server did not return the R2 upload URL."
          );
        }

        const response = await fetch(uploadUrl, {
          method: "PUT",
          body: chunk,
          headers: {
            "Content-Type": contentType,
          },
          credentials: "omit",
          signal: controller.signal,
        });

        if (!response.ok) {
          const responseText = await response.text();

          throw new Error(
            `R2 upload failed: ${response.status} ${responseText}`
          );
        }

        const etag = response.headers.get("ETag");

        if (!etag) {
          throw new Error(
            "R2 ETag is missing. Check your bucket CORS ExposeHeaders setting."
          );
        }

        parts.push({
          PartNumber: partNumber,
          ETag: etag,
        });

        setUploadProgress(
          Math.min(
            99,
            Math.round((partNumber / totalParts) * 100)
          )
        );
      }

      if (uploadCancelledRef.current) {
        throw new Error("UPLOAD_CANCELLED");
      }

const completeResponse = await api().post(
  `/api/recruiter-student-chat/${conversationId}/media-upload/complete`,
  {
    key: session.key,
    uploadId: session.uploadId,
    parts,
    fileName: file.name,
    contentType,
    fileSize: file.size,
    mediaType,
  }
);


      const sentMessage =
        completeResponse.data?.chatMessage ||
        (typeof completeResponse.data?.message === "object"
          ? completeResponse.data.message
          : null);

      if (sentMessage) {
        setMessages((previous) => {
          if (
            sentMessage._id &&
            previous.some(
              (item) => String(item._id) === String(sentMessage._id)
            )
          ) {
            return previous;
          }

          return [...previous, sentMessage];
        });
      } else {
        await loadMessages(conversationId);
      }

      uploadCompleted = true;
      setUploadProgress(100);
      uploadSessionRef.current = null;

      await loadConversations();
    } catch (err) {
      const wasCancelled =
        uploadCancelledRef.current ||
        err?.message === "UPLOAD_CANCELLED" ||
        err?.name === "AbortError" ||
        axios.isCancel(err) ||
        err?.code === "ERR_CANCELED";

      if (!wasCancelled) {
        console.error("Recruiter-student media upload:", err);
        setError(getErrorMessage(err));
      }
    } finally {
      if (
        !uploadCompleted &&
        session?.key &&
        session?.uploadId
      ) {
        try {
          await api().post(
            `/api/recruiter-student-chat/${conversationId}/media-upload/abort`,
            {
              key: session.key,
              uploadId: session.uploadId,
            }
          );
        } catch (abortError) {
          console.error("Could not abort R2 upload:", abortError);
        }
      }

      uploadSessionRef.current = null;
      uploadControllerRef.current = null;
      uploadCancelledRef.current = false;

      setUploading(false);
      setUploadProgress(0);
      setUploadFileName("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // ================= CANCEL UPLOAD =================

  const cancelUpload = async () => {
    const session = uploadSessionRef.current;
    const conversationId = selectedConversation?._id;

    uploadCancelledRef.current = true;
    uploadControllerRef.current?.abort();

    if (session?.key && session?.uploadId && conversationId) {
      try {
        await api().post(
          `/api/recruiter-student-chat/${conversationId}/media-upload/abort`,
          {
            key: session.key,
            uploadId: session.uploadId,
          }
        );
      } catch (err) {
        console.error("Cancel upload error:", err);
      }
    }

    setUploading(false);
    setUploadProgress(0);
    setUploadFileName("");
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      uploadMedia(file);
    }
  };

  // ================= VOICE RECORDING =================

  const startVoiceRecording = async () => {
    if (
      uploading ||
      sending ||
      isRecording ||
      !selectedConversation?._id
    ) {
      return;
    }

    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.MediaRecorder
    ) {
      setError(
        "Voice recording is not supported by this browser."
      );
      return;
    }

    try {
      setError("");

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

      recordingStreamRef.current = stream;
      discardRecordingRef.current = false;

      const supportedTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];

      const selectedType = supportedTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = selectedType
        ? new MediaRecorder(stream, {
            mimeType: selectedType,
          })
        : new MediaRecorder(stream);

      const audioChunks = [];

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          audioChunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const streamToStop = recordingStreamRef.current;

        streamToStop?.getTracks().forEach((track) => {
          track.stop();
        });

        recordingStreamRef.current = null;
        mediaRecorderRef.current = null;

        if (discardRecordingRef.current) {
          discardRecordingRef.current = false;
          return;
        }

        const actualType =
          recorder.mimeType ||
          audioChunks[0]?.type ||
          "audio/webm";

        const contentType = actualType
          .split(";")[0]
          .trim()
          .toLowerCase();

        const audioBlob = new Blob(audioChunks, {
          type: actualType,
        });

        if (!audioBlob.size) {
          setError("No voice recording was captured.");
          return;
        }

        const extension = getAudioExtension(contentType);

        const voiceFile = new File(
          [audioBlob],
          `voice-message-${Date.now()}.${extension}`,
          {
            type: contentType,
          }
        );

        uploadMedia(voiceFile);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();

      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((previous) => previous + 1);
      }, 1000);
    } catch (err) {
      console.error("Voice recording error:", err);

      setError(
        err?.name === "NotAllowedError"
          ? "Please allow microphone access to record a voice message."
          : getErrorMessage(err)
      );

      recordingStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      recordingStreamRef.current = null;
      setIsRecording(false);
    }
  };

  const stopVoiceRecording = () => {
    const recorder = mediaRecorderRef.current;

    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    setIsRecording(false);

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  };

  const discardVoiceRecording = () => {
    discardRecordingRef.current = true;

    const recorder = mediaRecorderRef.current;

    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      recordingStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      recordingStreamRef.current = null;
      mediaRecorderRef.current = null;
    }

    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
      }

      const recorder = mediaRecorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        discardRecordingRef.current = true;
        recorder.onstop = null;
        recorder.stop();
      }

      recordingStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });
    };
  }, []);

  const formatRecordingTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // ================= CLEAR CHAT FOR BOTH =================

  const clearChat = async () => {
    if (!selectedConversation?._id) return;

    const confirmed = window.confirm(
      "Clear all messages in this conversation for BOTH the student and recruiter? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setError("");

      await api().delete(
        `/api/recruiter-student-chat/${selectedConversation._id}/clear`
      );

      setMessages([]);
      setShowMenu(false);

      await loadConversations();
    } catch (err) {
      console.error("Clear recruiter chat:", err);
      setError(getErrorMessage(err));
    }
  };

  // ================= DELETE / HIDE CONVERSATION =================

  const deleteConversation = async () => {
    if (!selectedConversation?._id) return;

    const confirmed = window.confirm(
      "Delete this conversation from your messages? The other participant will still have their conversation."
    );

    if (!confirmed) return;

    try {
      setError("");

      await api().delete(
        `/api/recruiter-student-chat/${selectedConversation._id}`
      );

      const deletedId = String(selectedConversation._id);

      setConversations((previous) =>
        previous.filter(
          (item) => String(item._id) !== deletedId
        )
      );

      setSelectedConversation(null);
      selectedIdRef.current = null;

      setMessages([]);
      setMobileChatOpen(false);
      setShowMenu(false);
    } catch (err) {
      console.error("Delete recruiter conversation:", err);
      setError(getErrorMessage(err));
    }
  };

  // ================= SEARCH =================

  const filteredConversations = conversations.filter(
    (conversation) => {
      const recruiter = getRecruiter(conversation);

      const searchable = [
        getRecruiterName(conversation),
        getRecruiterCompany(conversation),
        recruiter?.email || "",
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(search.trim().toLowerCase());
    }
  );

  // ================= UI =================

  return (
    <div className="student-recruiter-messages">
      <aside
        className={`srm-sidebar ${
          mobileChatOpen ? "srm-sidebar-hidden-mobile" : ""
        }`}
      >
        <header className="srm-sidebar-header">
          <div>
            <h2>Recruiter Messages</h2>
            <p>Chat with hiring teams</p>
          </div>

          <button
            type="button"
            className="srm-icon-button"
            title="Refresh conversations"
            onClick={loadConversations}
          >
            <RefreshCw size={18} />
          </button>
        </header>

        <label className="srm-search">
          <Search size={17} />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search recruiters or companies"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
            >
              <X size={15} />
            </button>
          )}
        </label>

        {error && (
          <div className="srm-error" role="alert">
            {error}
          </div>
        )}

        <div className="srm-conversation-list">
          {loadingConversations ? (
            <div className="srm-empty">
              Loading conversations...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="srm-empty">
              <MessageCircle size={28} />
              <strong>No recruiter conversations yet</strong>
              <span>
                Contact a recruiter from a job or company profile.
              </span>
            </div>
          ) : (
            filteredConversations.map((conversation) => {
              const selected =
                String(selectedConversation?._id) ===
                String(conversation._id);

              return (
                <button
                  type="button"
                  key={conversation._id}
                  className={`srm-conversation ${
                    selected ? "srm-conversation-active" : ""
                  }`}
                  onClick={() => openConversation(conversation)}
                >
                  <div className="srm-avatar">
                    {(
                      getRecruiterName(conversation).charAt(0) || "R"
                    ).toUpperCase()}
                  </div>

                  <div className="srm-conversation-info">
                    <div className="srm-conversation-top">
                      <strong>
                        {getRecruiterName(conversation)}
                      </strong>

                      <time>
                        {formatTime(conversation.lastMessageAt)}
                      </time>
                    </div>

                    <span className="srm-company">
                      {getRecruiterCompany(conversation)}
                    </span>

                    <p>
                      {conversation.lastMessage ||
                        "Start a conversation"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section
        className={`srm-chat ${
          !mobileChatOpen ? "srm-chat-hidden-mobile" : ""
        }`}
      >
        {selectedConversation ? (
          <>
            <header className="srm-chat-header">
              <button
                type="button"
                className="srm-icon-button srm-back-button"
                onClick={() => {
                  setMobileChatOpen(false);
                  if (onBack) onBack();
                }}
                aria-label="Back to conversations"
              >
                <ArrowLeft size={20} />
              </button>

              <div className="srm-avatar">
                {getCompanyLogo(selectedConversation) ? (
                  <img
                    src={getCompanyLogo(selectedConversation)}
                    alt="Company logo"
                    className="srm-company-logo"
                  />
                ) : (
                  getRecruiterName(selectedConversation)
                    .charAt(0)
                    .toUpperCase()
                )}
              </div>

              <div className="srm-chat-header-info">
                <strong>
                  {getRecruiterName(selectedConversation)}
                </strong>

                <span>
                  <Building2 size={13} />
                  {getRecruiterCompany(selectedConversation)}
                </span>
              </div>

              <button
                type="button"
                className="srm-icon-button"
                title="Conversation options"
                onClick={() => setShowMenu((value) => !value)}
              >
                <MoreVertical size={20} />
              </button>

              {showMenu && (
                <div className="srm-menu">
                  <button
                    type="button"
                    onClick={() => {
                      loadMessages(selectedConversation._id);
                      setShowMenu(false);
                    }}
                  >
                    Refresh messages
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      loadConversations();
                      setShowMenu(false);
                    }}
                  >
                    Refresh conversations
                  </button>

                  <button type="button" onClick={clearChat}>
                    <Trash2 size={15} />
                    Clear Chat for Both
                  </button>

                  <button
                    type="button"
                    className="srm-delete-option"
                    onClick={deleteConversation}
                  >
                    <Trash2 size={15} />
                    Delete Conversation
                  </button>
                </div>
              )}
            </header>

            <div className="srm-messages">
              {loadingMessages ? (
                <div className="srm-empty">
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="srm-empty srm-chat-empty">
                  <MessageCircle size={34} />
                  <strong>Start the conversation</strong>
                  <span>
                    Send a message to this recruiter.
                  </span>
                </div>
              ) : (
                messages.map((message, index) => {
                  const mine = isMyMessage(message);

                  return (
                    <div
                      key={
                        message._id ||
                        `${message.createdAt}-${index}`
                      }
                      className={`srm-message-row ${
                        mine
                          ? "srm-message-mine"
                          : "srm-message-theirs"
                      }`}
                    >
                      <div className="srm-bubble">
                        {message.messageType === "image" &&
                          message.image && (
                            <a
                              href={message.image}
                              target="_blank"
                              rel="noreferrer"
                              className="srm-media-link"
                            >
                              <img
                                src={message.image}
                                alt="Shared image"
                                className="srm-message-image"
                                loading="lazy"
                              />
                            </a>
                          )}

                        {message.messageType === "video" &&
                          message.video && (
                            <video
                              className="srm-message-video"
                              src={message.video}
                              controls
                              playsInline
                              preload="metadata"
                            />
                          )}

                        {message.messageType === "audio" &&
                          message.audio && (
                            <audio
                              className="srm-message-audio"
                              src={message.audio}
                              controls
                              preload="metadata"
                            />
                          )}

                        {message.messageType === "document" &&
                          message.document && (
                            <div className="srm-document">
                              <div className="srm-document-info">
                                <span className="srm-document-icon">
                                  📄
                                </span>

                                <div className="srm-document-details">
                                  <strong>
                                    {message.fileName || "PDF document"}
                                  </strong>

                                  <small>
                                    {message.mediaSize
                                      ? `${(
                                          message.mediaSize /
                                          (1024 * 1024)
                                        ).toFixed(2)} MB`
                                      : "PDF file"}
                                  </small>
                                </div>
                              </div>

                              <div className="srm-document-actions">
                                <a
                                  href={message.document}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Open PDF
                                </a>

                                <a
                                  href={message.document}
                                  download={
                                    message.fileName || "document.pdf"
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Download
                                </a>
                              </div>
                            </div>
                          )}

                        {getMessageText(message) && (
                          <p className="srm-message-text">
                            {getMessageText(message)}
                          </p>
                        )}

                        {message.messageType === "call" && (
  <div className="srm-call-message">
    <div className="srm-call-message-icon">
      📞
    </div>

    <div className="srm-call-message-details">
      <strong>Missed call</strong>
      <p>
        {message.text || "You missed a call."}
      </p>
    </div>
  </div>
)}

                        <time>
                          {formatTime(message.createdAt)}
                        </time>
                      </div>
                    </div>
                  );
                })
              )}

              <div ref={messagesEndRef} />
            </div>

            {error && (
              <div className="srm-chat-error" role="alert">
                {error}
              </div>
            )}

            {uploading && (
              <div className="srm-upload-progress">
                <div className="srm-upload-progress-info">
  <span>Sending...</span>
</div>

                <div className="srm-progress-track">
                  <div
                    className="srm-progress-fill"
                    style={{
                      width: `${uploadProgress}%`,
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={cancelUpload}
                  className="srm-cancel-upload"
                >
                  <X size={14} />
                  Cancel upload
                </button>
              </div>
            )}

            <form
              className="srm-composer"
              onSubmit={sendMessage}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,audio/*,application/pdf,.pdf"
                onChange={handleFileChange}
                hidden
                disabled={uploading || sending || isRecording}
              />

              <button
                type="button"
                className="srm-attach-button"
                title="Attach image, video, audio or PDF"
                aria-label="Attach image, video, audio or PDF"
                disabled={uploading || sending || isRecording}
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip size={19} />
              </button>

              {isRecording ? (
                <>
                  <div className="srm-recording-status">
                    <span className="srm-recording-dot" />
                    Recording voice...
                    <strong>
                      {formatRecordingTime(recordingSeconds)}
                    </strong>
                  </div>

                  <button
                    type="button"
                    className="srm-attach-button"
                    title="Discard recording"
                    aria-label="Discard recording"
                    onClick={discardVoiceRecording}
                  >
                    <X size={19} />
                  </button>

                  <button
                    type="button"
                    className="srm-attach-button"
                    title="Stop and send voice recording"
                    aria-label="Stop and send voice recording"
                    onClick={stopVoiceRecording}
                  >
                    <Square size={17} />
                  </button>
                </>
              ) : (
                <>
                  <input
                    ref={draftRef}
                    value={draft}
                    onChange={(event) =>
                      setDraft(event.target.value)
                    }
                    placeholder="Write a message..."
                    maxLength={5000}
                    aria-label="Message"
                    disabled={uploading || sending}
                  />

                  <button
                    type="button"
                    className="srm-attach-button"
                    title="Record voice message"
                    aria-label="Record voice message"
                    disabled={uploading || sending}
                    onClick={startVoiceRecording}
                  >
                    <Mic size={19} />
                  </button>


















{/* Message composer */}
<form className="srm-composer" onSubmit={sendMessage}>

  {/* Keep your existing file input, attachment button,
      message input and microphone button here. */}

  <button
    type="submit"
    className={`srm-send-btn ${uploading ? "is-uploading" : ""}`}
    disabled={!draft.trim() || sending || uploading}
    aria-label={uploading ? "Uploading" : "Send message"}
  >
    {uploading ? (
      <>
        <Loader2 size={18} className="srm-spin" />
        <span>Uploading...</span>
      </>
    ) : sending ? (
      <>
        <Loader2 size={18} className="srm-spin" />
        <span>Sending...</span>
      </>
    ) : (
      <>
        <Send size={18} />
        <span>Send</span>
      </>
    )}
  </button>

</form>

















                  
                </>
              )}
            </form>
          </>
        ) : (
          <div className="srm-chat-placeholder">
            <div className="srm-placeholder-icon">
              <MessageCircle size={36} />
            </div>

            <h2>Your recruiter conversations</h2>
            <p>Select a recruiter to view messages.</p>
          </div>
        )}
      </section>

      {/* Recruiter-student incoming voice/video call modal */}
      <CallModal
        open={callModal.open}
        type={callModal.type}
        mode={callModal.mode}
        status={callModal.status}
        user={callModal.fromUser}
        localStream={callModal.localStream}
        remoteStream={callModal.remoteStream}
        onAccept={acceptRecruiterCall}
        onReject={rejectRecruiterCall}
        onEnd={endRecruiterCall}
        remoteAudioRef={remoteAudioRef}
        remoteVideoRef={remoteVideoRef}
        localVideoRef={localVideoRef}
      />
    </div>
  );
}
