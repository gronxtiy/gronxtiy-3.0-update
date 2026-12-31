
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import axios from "axios";
import { useLocation } from "react-router-dom";

import socket, { connectSocket } from "../socket";



import {
  Search,
  Phone,
  Video,
  Info,
  Mic,
  Send,
  Image as ImageIcon,
  Sticker,
  Trash2,
  ShieldBan,
  ShieldCheck,
  Flag,
  X,
  MoreHorizontal,
  Pin,
  VolumeX,
} from "lucide-react";

import "./StudentConversations.css";
import CallModal from "./CallModal";


const API_BASE = import.meta.env.VITE_API_URL;


const STICKERS = [
  "😀", "😂", "😍", "🔥", "👍",
  "❤️", "🎉", "😎", "😭", "🙌",
];

const CALL_TIMEOUT = 30000;

const EMPTY_CALL = {
  open: false,
  type: "voice",
  mode: "outgoing",
  status: "idle",
  localStream: null,
  remoteStream: null,
  remoteUser: null,
  fromUser: null,
  offer: null,
  conversationId: null,
  toUserId: null,
};

export default function StudentConversations() {

  console.log("StudentConversations component is rendering");
  const location = useLocation();

  // ==================================================
  // STATE
  // ==================================================

  const [me, setMe] = useState(null);

  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);

  const [connections, setConnections] = useState([]);
  const [searchedConnections, setSearchedConnections] = useState([]);

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [text, setText] = useState("");

  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [typingUser, setTypingUser] = useState("");

  const [recording, setRecording] = useState(false);
  const [audioPreview, setAudioPreview] = useState("");
  const [audioBlob, setAudioBlob] = useState(null);

  const [selectedMedia, setSelectedMedia] = useState(null);
  const [mediaPreview, setMediaPreview] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [showMediaModal, setShowMediaModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");

  const [activeMenuId, setActiveMenuId] = useState(null);

  const [pinnedIds, setPinnedIds] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("student_pinned_chats")
      ) || [];
    } catch {
      return [];
    }
  });

  const [mutedIds, setMutedIds] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("student_muted_chats")
      ) || [];
    } catch {
      return [];
    }
  });

  const [locallyUnreadIds, setLocallyUnreadIds] = useState([]);
  const [callModal, setCallModal] = useState(EMPTY_CALL);

  // ==================================================
  // REFS
  // ==================================================

  const callModalRef = useRef(EMPTY_CALL);

  const meRef = useRef(null);

useEffect(() => {
  connectSocket();
}, []);





  const conversationsRef = useRef([]);
  const selectedConversationRef = useRef(null);

  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const pendingIceCandidatesRef = useRef([]);

  const remoteAudioRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localVideoRef = useRef(null);

  const callTimeoutRef = useRef(null);
  const callStartedAtRef = useRef(null);
  const callLogSavedRef = useRef(false);
  const callStartingRef = useRef(false);

  const mediaInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaChunksRef = useRef([]);

  const messagesEndRef = useRef(null);
  const messagesRequestRef = useRef(0);

  const typingTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);

  // ==================================================
  // DERIVED VALUES
  // ==================================================

  const otherUser = useMemo(
    () => selectedConversation?.otherUser || null,
    [selectedConversation]
  );

  const isSearchingConnections = search.trim().length > 0;

  const isBlockedForMe =
    selectedConversation?.blockedBy &&
    String(selectedConversation.blockedBy) !== String(me?._id);

  const iBlockedThisUser =
    String(selectedConversation?.blockedBy || "") === String(me?._id);

  // ==================================================
  // KEEP REFS SYNCHRONIZED
  // ==================================================

  useEffect(() => {
    meRef.current = me;
  }, [me]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    callModalRef.current = callModal;
  }, [callModal]);



  

  // ==================================================
  // INITIAL LOAD AND CLEANUP
  // ==================================================

  useEffect(() => {
    fetchMe();
    fetchConversations();
    fetchConnections();

    return () => {
      clearTimeout(typingTimerRef.current);
      clearTimeout(longPressTimerRef.current);
      clearTimeout(callTimeoutRef.current);

      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }

      if (peerRef.current) {
        peerRef.current.onicecandidate = null;
        peerRef.current.ontrack = null;
        peerRef.current.onconnectionstatechange = null;
        peerRef.current.close();
        peerRef.current = null;
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }

      if (mediaPreview) URL.revokeObjectURL(mediaPreview);
      if (audioPreview) URL.revokeObjectURL(audioPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setShowDetails(false);
  }, [selectedConversation?._id]);

  // ==================================================
  // SEARCH
  // ==================================================

  useEffect(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      setFilteredConversations(conversations);
      setSearchedConnections([]);
      return;
    }

    setFilteredConversations(
      conversations.filter((item) =>
        item.otherUser?.name?.toLowerCase().includes(query)
      )
    );

    setSearchedConnections(
      connections.filter((item) =>
        item.name?.toLowerCase().includes(query)
      )
    );
  }, [search, conversations, connections]);

  // ==================================================
  // SCROLL
  // ==================================================

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "auto",
      block: "end",
    });
  }, [messages]);

  // ==================================================
  // SELECTED CONVERSATION
  // ==================================================

  useEffect(() => {
    const conversationId = selectedConversation?._id;

    if (!conversationId) {
      setMessages([]);
      setTypingUser("");
      return;
    }

    socket.emit("join_conversation", String(conversationId));

    fetchMessages(conversationId);
    markSeen(conversationId);
    clearLocalUnread(conversationId);
  }, [selectedConversation?._id]);

  // ==================================================
  // SOCKET EVENTS
  // ==================================================

  useEffect(() => {
    if (!me?._id) return;
    console.log("StudentConversations mounted. User ID:", me._id);

    const joinRooms = () => {
  console.log("Joining personal socket room:", me._id);

  socket.emit("join_user_room", String(me._id));

  const conversationId =
    selectedConversationRef.current?._id;

  if (conversationId) {
    socket.emit("join_conversation", String(conversationId));
  }
};

    const onIncomingMessage = (message) => {
      const incomingConversationId = String(
        message.conversationId?._id || message.conversationId
      );

      const activeConversationId = String(
        selectedConversationRef.current?._id || ""
      );

      if (activeConversationId === incomingConversationId) {
        setMessages((previous) => {
          const exists = previous.some(
            (item) => String(item._id) === String(message._id)
          );

          return exists ? previous : [...previous, message];
        });

        markSeen(incomingConversationId);
      }

      fetchConversations();
    };

    const onConversationUpdated = () => {
      fetchConversations();
    };

    const onMessagesSeen = ({ conversationId, seenBy }) => {
      if (
        String(selectedConversationRef.current?._id) !==
        String(conversationId)
      ) {
        return;
      }

      setMessages((previous) =>
        previous.map((message) => {
          const seenByList = message.seenBy || [];

          const alreadySeen = seenByList.some(
            (id) => String(id) === String(seenBy)
          );

          return alreadySeen
            ? message
            : {
                ...message,
                seenBy: [...seenByList, seenBy],
              };
        })
      );
    };

    const onTyping = ({ conversationId, userId }) => {
      const active = selectedConversationRef.current;

      if (
        String(active?._id) === String(conversationId) &&
        String(active?.otherUser?._id) === String(userId)
      ) {
        setTypingUser(active.otherUser?.name || "Typing...");
      }
    };

    const onStopTyping = ({ conversationId }) => {
      if (
        String(selectedConversationRef.current?._id) ===
        String(conversationId)
      ) {
        setTypingUser("");
      }
    };


    const onIncomingCall = (data) => {
  console.log("INCOMING CALL EVENT RECEIVED:", data);
  handleIncomingCall(data);
};

    const onCallAnswered = (data) => handleCallAnswered(data);
    const onIceCandidate = (data) => handleIceCandidate(data);
    const onCallRejected = (data) => handleCallRejected(data);
    const onCallEnded = (data) => handleCallEnded(data);

    socket.on("connect", joinRooms);

    if (socket.connected) joinRooms();

    socket.on("new_message", onIncomingMessage);
    socket.on("conversation_updated", onConversationUpdated);
    socket.on("messages_seen", onMessagesSeen);

    socket.on("typing", onTyping);
    socket.on("stop_typing", onStopTyping);

    socket.on("incoming_call", onIncomingCall);
    socket.on("call_answered", onCallAnswered);
    socket.on("ice_candidate", onIceCandidate);
    socket.on("call_rejected", onCallRejected);
    socket.on("call_ended", onCallEnded);

    return () => {
      socket.off("connect", joinRooms);

      socket.off("new_message", onIncomingMessage);
      socket.off("conversation_updated", onConversationUpdated);
      socket.off("messages_seen", onMessagesSeen);

      socket.off("typing", onTyping);
      socket.off("stop_typing", onStopTyping);

      socket.off("incoming_call", onIncomingCall);
      socket.off("call_answered", onCallAnswered);
      socket.off("ice_candidate", onIceCandidate);
      socket.off("call_rejected", onCallRejected);
      socket.off("call_ended", onCallEnded);
    };
  }, [me?._id]);

  // ==================================================
  // PROFILE API
  // ==================================================

  const fetchMe = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/api/student/profile/me`,
        { withCredentials: true }
      );

      setMe(response.data.profile || null);
    } catch (error) {
      console.error("fetchMe error:", error);
    }
  };

  // ==================================================
  // CONNECTIONS API
  // ==================================================

  const fetchConnections = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/api/student/connections`,
        { withCredentials: true }
      );

      const formatted = Array.isArray(response.data)
        ? response.data.map((item) => ({
            _id: item._id,
            name: item.name || "",
            email: item.email || "",
            avatar: item.avatar || item.profileImage || "",
            headline: item.headline || "",
          }))
        : [];

      setConnections(formatted);
    } catch (error) {
      console.error("fetchConnections error:", error);
      setConnections([]);
    }
  };

  // ==================================================
  // CONVERSATIONS API
  // ==================================================

  const fetchConversations = async () => {
    try {
      setLoadingConversations(true);

      const response = await axios.get(
        `${API_BASE}/api/chat/conversations`,
        { withCredentials: true }
      );

      const list = Array.isArray(response.data) ? response.data : [];

      conversationsRef.current = list;
      setConversations(list);
      setFilteredConversations(list);

      const currentId = selectedConversationRef.current?._id;

      if (currentId) {
        const updatedSelected = list.find(
          (item) => String(item._id) === String(currentId)
        );

        if (updatedSelected) {
          selectedConversationRef.current = updatedSelected;
          setSelectedConversation(updatedSelected);
        }
      } else if (window.innerWidth > 768 && list.length > 0) {
        setSelectedConversation(list[0]);
      }
    } catch (error) {
      console.error("fetchConversations error:", error);
    } finally {
      setLoadingConversations(false);
    }
  };

  // ==================================================
  // MESSAGES API
  // ==================================================

  const fetchMessages = async (conversationId) => {
    const requestId = ++messagesRequestRef.current;

    try {
      setLoadingMessages(true);

      const response = await axios.get(
        `${API_BASE}/api/chat/${conversationId}/messages`,
        { withCredentials: true }
      );

      if (requestId !== messagesRequestRef.current) return;

      if (
        String(selectedConversationRef.current?._id) !==
        String(conversationId)
      ) {
        return;
      }

      setMessages(
        Array.isArray(response.data.messages)
          ? response.data.messages
          : []
      );
    } catch (error) {
      console.error("fetchMessages error:", error);

      if (requestId === messagesRequestRef.current) {
        setMessages([]);
      }
    } finally {
      if (requestId === messagesRequestRef.current) {
        setLoadingMessages(false);
      }
    }
  };

  const markSeen = async (conversationId) => {
    try {
      await axios.put(
        `${API_BASE}/api/chat/${conversationId}/seen`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error("markSeen error:", error);
    }
  };

  // ==================================================
  // OPEN CHAT
  // ==================================================

  const openConversationFromConnection = async (connectionUser) => {
    try {
      let conversation = conversationsRef.current.find(
        (item) =>
          String(item.otherUser?._id) === String(connectionUser._id)
      );

      if (!conversation) {
        const response = await axios.post(
          `${API_BASE}/api/chat/create`,
          { userId: connectionUser._id },
          { withCredentials: true }
        );

        conversation = response.data.conversation;
      }

      if (conversation) {
        setSelectedConversation(conversation);
        setSearch("");
        setMobileChatOpen(true);
        fetchConversations();
      }
    } catch (error) {
      console.error("openConversation error:", error);

      alert(
        error?.response?.data?.message || "Failed to open chat"
      );
    }
  };

  useEffect(() => {
    const openUser = location.state?.openUser;

    if (!openUser?._id) return;

    openConversationFromConnection(openUser);
    window.history.replaceState({}, document.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // ==================================================
  // TYPING
  // ==================================================

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
  };

  const onTextChange = (event) => {
    const value = event.target.value;
    setText(value);

    const conversationId = selectedConversationRef.current?._id;
    const userId = meRef.current?._id;

    if (!conversationId || !userId) return;

    socket.emit("typing", { conversationId, userId });

    clearTimeout(typingTimerRef.current);

    typingTimerRef.current = setTimeout(() => {
      socket.emit("stop_typing", { conversationId, userId });
    }, 900);
  };

  // ==================================================
  // SEND MESSAGE
  // ==================================================

  const sendMessage = async (payload) => {
    const conversationId = selectedConversationRef.current?._id;

    if (!conversationId) return false;

    try {
      const response = await axios.post(
        `${API_BASE}/api/chat/${conversationId}/message`,
        payload,
        { withCredentials: true }
      );

      const sentMessage = response.data.chatMessage;

      if (sentMessage) {
        setMessages((previous) => {
          const exists = previous.some(
            (item) => String(item._id) === String(sentMessage._id)
          );

          return exists ? previous : [...previous, sentMessage];
        });
      }

      setText("");
      setShowStickerPicker(false);
      setShowMediaModal(false);

      fetchConversations();

      return true;
    } catch (error) {
      console.error("sendMessage error:", error);

      alert(
        error?.response?.data?.message || "Failed to send message"
      );

      return false;
    }
  };

  const handleSendText = async () => {
    const cleanText = text.trim();

    if (!cleanText) return;

    await sendMessage({
      text: cleanText,
      messageType: "text",
    });
  };

  const handleSendSticker = async (emoji) => {
    await sendMessage({
      sticker: emoji,
      messageType: "sticker",
    });
  };

  // ==================================================
  // PIN / MUTE / UNREAD
  // ==================================================

  const togglePinChat = (id) => {
    setPinnedIds((previous) => {
      const updated = previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id];

      localStorage.setItem(
        "student_pinned_chats",
        JSON.stringify(updated)
      );

      return updated;
    });

    setActiveMenuId(null);
  };

  const toggleMuteChat = (id) => {
    setMutedIds((previous) => {
      const updated = previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id];

      localStorage.setItem(
        "student_muted_chats",
        JSON.stringify(updated)
      );

      return updated;
    });

    setActiveMenuId(null);
  };

  const markChatUnread = (id) => {
    setLocallyUnreadIds((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );

    setActiveMenuId(null);
  };

  const clearLocalUnread = (id) => {
    setLocallyUnreadIds((previous) =>
      previous.filter((item) => item !== id)
    );
  };

  // ==================================================
  // DELETE CONVERSATION
  // ==================================================

  const handleDeleteConversation = async (conversation) => {
    const conversationId = conversation._id;

    const confirmed = window.confirm(
      `Delete chat with ${
        conversation.otherUser?.name || "this student"
      }?`
    );

    if (!confirmed) return;

    try {
      await axios.delete(
        `${API_BASE}/api/chat/${conversationId}/delete`,
        { withCredentials: true }
      );

      setConversations((previous) =>
        previous.filter(
          (item) => String(item._id) !== String(conversationId)
        )
      );

      setFilteredConversations((previous) =>
        previous.filter(
          (item) => String(item._id) !== String(conversationId)
        )
      );

      setLocallyUnreadIds((previous) =>
        previous.filter((id) => String(id) !== String(conversationId))
      );

      setPinnedIds((previous) => {
        const updated = previous.filter(
          (id) => String(id) !== String(conversationId)
        );

        localStorage.setItem(
          "student_pinned_chats",
          JSON.stringify(updated)
        );

        return updated;
      });

      setMutedIds((previous) => {
        const updated = previous.filter(
          (id) => String(id) !== String(conversationId)
        );

        localStorage.setItem(
          "student_muted_chats",
          JSON.stringify(updated)
        );

        return updated;
      });

      if (
        String(selectedConversationRef.current?._id) ===
        String(conversationId)
      ) {
        selectedConversationRef.current = null;
        setSelectedConversation(null);
        setMessages([]);
        setMobileChatOpen(false);
      }

      setActiveMenuId(null);
    } catch (error) {
      console.error("Delete conversation error:", error);

      alert(
        error?.response?.data?.message || "Failed to delete chat"
      );
    }
  };

  const handleTouchStart = (id) => {
    longPressTriggeredRef.current = false;

    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      setActiveMenuId(id);
    }, 550);
  };

  const handleTouchEnd = () => {
    clearTimeout(longPressTimerRef.current);
  };

  const handleTouchMove = () => {
    clearTimeout(longPressTimerRef.current);
  };

  // ==================================================
  // BLOCK / UNBLOCK
  // ==================================================

  const handleBlockToggle = async () => {
    const conversationId = selectedConversationRef.current?._id;

    if (!conversationId) return;

    try {
      if (iBlockedThisUser) {
        await axios.put(
          `${API_BASE}/api/chat/${conversationId}/unblock`,
          {},
          { withCredentials: true }
        );
      } else {
        await axios.put(
          `${API_BASE}/api/chat/${conversationId}/block`,
          { reason: "Blocked from chat" },
          { withCredentials: true }
        );
      }

      await fetchConversations();

      const activeId = selectedConversationRef.current?._id;

      if (activeId) await fetchMessages(activeId);
    } catch (error) {
      console.error("block toggle error:", error);

      alert(
        error?.response?.data?.message || "Failed to update block"
      );
    }
  };

  // ==================================================
  // REPORT
  // ==================================================

  const handleReport = async () => {
    const conversationId = selectedConversationRef.current?._id;

    if (!conversationId || !reportReason) {
      alert("Please select a report reason.");
      return;
    }

    try {
      await axios.post(
        `${API_BASE}/api/chat/${conversationId}/report`,
        {
          reason: reportReason,
          description: reportDescription,
        },
        { withCredentials: true }
      );

      setShowReportModal(false);
      setReportReason("");
      setReportDescription("");

      alert("Reported successfully");
    } catch (error) {
      console.error("report error:", error);

      alert(
        error?.response?.data?.message || "Failed to report"
      );
    }
  };

  const handleDeleteChat = async () => {
    const conversationId = selectedConversationRef.current?._id;

    if (!conversationId) return;

    if (!window.confirm("Delete this chat for you?")) return;

    try {
      await axios.delete(
        `${API_BASE}/api/chat/${conversationId}/delete`,
        { withCredentials: true }
      );

      selectedConversationRef.current = null;
      setSelectedConversation(null);
      setMessages([]);
      setShowDetails(false);
      setMobileChatOpen(false);

      fetchConversations();
    } catch (error) {
      console.error("delete chat error:", error);

      alert(
        error?.response?.data?.message || "Failed to delete chat"
      );
    }
  };

  // ==================================================
  // VOICE RECORDING
  // ==================================================

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone is not supported.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      const recorder = new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      mediaChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          mediaChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || "audio/webm";

        const blob = new Blob(mediaChunksRef.current, {
          type: mimeType,
        });

        const url = URL.createObjectURL(blob);

        setAudioBlob(blob);

        setAudioPreview((previous) => {
          if (previous) URL.revokeObjectURL(previous);
          return url;
        });

        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setRecording(true);
    } catch (error) {
      console.error("recording error:", error);

      alert(
        error?.message ||
        "Microphone permission denied or unsupported browser"
      );
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    setRecording(false);
  };

  const cancelAudioPreview = () => {
    if (audioPreview) URL.revokeObjectURL(audioPreview);

    setAudioPreview("");
    setAudioBlob(null);
  };

  const handleSendAudio = async () => {
    if (!audioBlob) return;

    try {
      const formData = new FormData();

      formData.append(
        "file",
        audioBlob,
        `voice-${Date.now()}.webm`
      );

      const uploadResponse = await axios.post(
        `${API_BASE}/api/chat/upload-media`,
        formData,
        { withCredentials: true }
      );

      const audioUrl =
        uploadResponse.data.url ||
        uploadResponse.data.secure_url;

      if (!audioUrl) {
        throw new Error("Audio upload did not return a URL.");
      }

      const sent = await sendMessage({
        audio: audioUrl,
        messageType: "audio",
      });

      if (sent) cancelAudioPreview();
    } catch (error) {
      console.error("Audio upload error:", error);

      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to send voice message"
      );
    }
  };

  // ==================================================
  // MEDIA UPLOAD
  // ==================================================

  const handleMediaSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "video/mp4",
      "video/webm",
      "video/quicktime",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a supported image or video.");
      event.target.value = "";
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      alert("Media must be smaller than 25 MB.");
      event.target.value = "";
      return;
    }

    setMediaPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });

    setSelectedMedia(file);
    setShowMediaModal(true);
  };

  const cancelSelectedMedia = () => {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);

    setSelectedMedia(null);
    setMediaPreview("");
    setShowMediaModal(false);

    if (mediaInputRef.current) {
      mediaInputRef.current.value = "";
    }
  };

  const handleSendSelectedMedia = async () => {
    if (!selectedMedia) return;

    setUploadingMedia(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedMedia);

      const uploadResponse = await axios.post(
        `${API_BASE}/api/chat/upload-media`,
        formData,
        { withCredentials: true }
      );

      const mediaUrl =
        uploadResponse.data.url ||
        uploadResponse.data.secure_url;

      if (!mediaUrl) {
        throw new Error("The server did not return a media URL.");
      }

      const isVideo = selectedMedia.type.startsWith("video/");

      const sent = await sendMessage(
        isVideo
          ? { video: mediaUrl, messageType: "video" }
          : { image: mediaUrl, messageType: "image" }
      );

      if (sent) cancelSelectedMedia();
    } catch (error) {
      console.error("Media upload error:", error);

      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload media"
      );
    } finally {
      setUploadingMedia(false);
    }
  };

  // ==================================================
  // WEBRTC CALLING
  // ==================================================

  const updateCallState = (updates) => {
    const nextCall = {
      ...callModalRef.current,
      ...updates,
    };

    callModalRef.current = nextCall;
    setCallModal(nextCall);
  };

  const clearCallTimeout = () => {
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
  };

  const createPeerConnection = (toUserId, conversationId) => {
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }

    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });

    peer.onicecandidate = (event) => {
      if (!event.candidate) return;

      socket.emit("ice_candidate", {
        toUserId,
        candidate: event.candidate,
        conversationId,
      });
    };

    peer.ontrack = (event) => {
      const remoteStream =
        event.streams?.[0] ||
        new MediaStream([event.track]);

      updateCallState({ remoteStream });
    };

    peer.onconnectionstatechange = () => {
      console.log(
        "WebRTC connection state:",
        peer.connectionState
      );

      if (peer.connectionState === "connected") {
        clearCallTimeout();

        updateCallState({
          status: "connected",
          mode: "connected",
        });
      }

      if (peer.connectionState === "failed") {
        updateCallState({ status: "connection failed" });
      }

      if (peer.connectionState === "disconnected") {
        updateCallState({ status: "reconnecting" });
      }
    };

    peer.oniceconnectionstatechange = () => {
      console.log(
        "WebRTC ICE state:",
        peer.iceConnectionState
      );

      if (peer.iceConnectionState === "failed") {
        updateCallState({ status: "connection failed" });
      }
    };

    peerRef.current = peer;

    return peer;
  };

  const getCallMedia = async (type) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera and microphone are not supported in this browser."
      );
    }

    return navigator.mediaDevices.getUserMedia(
      type === "video"
        ? {
            audio: true,
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: "user",
            },
          }
        : {
            audio: true,
            video: false,
          }
    );
  };

  // ==================================================
  // CALL LOGGING
  // ==================================================

  // Only the person who initiated the call writes call history.
  // This prevents caller and receiver from creating duplicate entries.

  const saveCallLog = async (
    callType,
    status,
    conversationId
  ) => {
    if (!conversationId || callLogSavedRef.current) return;

    callLogSavedRef.current = true;

    try {
      const now = new Date().toISOString();

      await axios.post(
        `${API_BASE}/api/chat/${conversationId}/call-log`,
        {
          callType,
          status,
          startedAt: callStartedAtRef.current || now,
          endedAt: now,
        },
        { withCredentials: true }
      );

      fetchConversations();
    } catch (error) {
      // Allow a retry if the API request failed.
      callLogSavedRef.current = false;
      console.error("saveCallLog error:", error);
    }
  };

  // ==================================================
  // OUTGOING CALL
  // ==================================================

  const startCall = async (type) => {
    const conversation = selectedConversationRef.current;
    const currentUser = meRef.current;
    const recipient = conversation?.otherUser;

    if (
      !conversation?._id ||
      !currentUser?._id ||
      !recipient?._id
    ) {
      alert("Unable to start call. Chat information is missing.");
      return;
    }

    if (
      conversation.blockedBy &&
      String(conversation.blockedBy) !== String(currentUser._id)
    ) {
      alert("You are blocked. Calling is unavailable.");
      return;
    }

    if (String(conversation.blockedBy || "") === String(currentUser._id)) {
      alert("Unblock this user before calling.");
      return;
    }

    if (callModalRef.current.open || callStartingRef.current) {
      alert("You already have an active call.");
      return;
    }

    callStartingRef.current = true;

    try {
      pendingIceCandidatesRef.current = [];
      callLogSavedRef.current = false;
      callStartedAtRef.current = new Date().toISOString();

      const stream = await getCallMedia(type);

      // User may have started another call while permission was pending.
      if (callModalRef.current.open) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      localStreamRef.current = stream;

      const nextCall = {
        open: true,
        type,
        mode: "outgoing",
        status: "ringing",
        localStream: stream,
        remoteStream: null,
        remoteUser: recipient,
        fromUser: currentUser,
        offer: null,
        conversationId: String(conversation._id),
        toUserId: String(recipient._id),
      };

      callModalRef.current = nextCall;
      setCallModal(nextCall);

      const peer = createPeerConnection(
        recipient._id,
        conversation._id
      );

      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      const offer = await peer.createOffer();

      await peer.setLocalDescription(offer);

      socket.emit("call_user", {
        toUserId: recipient._id,
        offer: peer.localDescription,
        conversationId: conversation._id,
        callType: type,
        fromUser: {
          _id: currentUser._id,
          name: currentUser.name,
          avatar: currentUser.avatar || "",
        },
      });

      updateCallState({ offer: peer.localDescription });

      // If nobody answers, record one missed call from the caller.
      clearCallTimeout();

      callTimeoutRef.current = setTimeout(async () => {
        const activeCall = callModalRef.current;

        if (
          !activeCall.open ||
          activeCall.mode !== "outgoing" ||
          activeCall.status === "connected" ||
          String(activeCall.conversationId) !== String(conversation._id)
        ) {
          return;
        }

        socket.emit("end_call", {
          toUserId: recipient._id,
          conversationId: conversation._id,
          reason: "missed",
        });

        await saveCallLog(
          type,
          "missed",
          conversation._id
        );

        closeCallModal();

        alert("No answer. Call marked as missed.");
      }, CALL_TIMEOUT);
    } catch (error) {
      console.error("startCall error:", error);

      closeCallModal();

      alert(error?.message || "Unable to start the call.");
    } finally {
      callStartingRef.current = false;
    }
  };

  // ==================================================
  // INCOMING CALL
  // ==================================================


const handleIncomingCall = async ({
  offer,
  conversationId,
  callType,
  fromUser,
}) => {
  console.log("Incoming student call:", {
    conversationId,
    callType,
    fromUser,
  });

  if (!offer || !conversationId || !fromUser?._id) {
    console.error("Invalid incoming call data.");
    return;
  }

  if (callModalRef.current.open) {
    socket.emit("reject_call", {
      toUserId: fromUser._id,
      conversationId,
      reason: "busy",
    });
    return;
  }

  let matchingConversation = conversationsRef.current.find(
    (item) => String(item._id) === String(conversationId)
  );

  if (!matchingConversation) {
    await fetchConversations();

    matchingConversation = conversationsRef.current.find(
      (item) => String(item._id) === String(conversationId)
    );
  }

  if (!matchingConversation) {
    socket.emit("reject_call", {
      toUserId: fromUser._id,
      conversationId,
      reason: "unavailable",
    });
    return;
  }

  if (
    matchingConversation.blockedBy &&
    String(matchingConversation.blockedBy) !==
      String(meRef.current?._id)
  ) {
    socket.emit("reject_call", {
      toUserId: fromUser._id,
      conversationId,
      reason: "blocked",
    });
    return;
  }

  clearCallTimeout();

  const nextCall = {
    open: true,
    type: callType === "video" ? "video" : "voice",
    mode: "incoming",
    status: "ringing",
    localStream: null,
    remoteStream: null,
    remoteUser: fromUser,
    fromUser,
    offer,
    conversationId: String(conversationId),
    toUserId: String(fromUser._id),
  };

  callModalRef.current = nextCall;
  setCallModal(nextCall);
};













  // ==================================================
  // ACCEPT CALL
  // ==================================================

  const acceptCall = async () => {
    const incomingCall = callModalRef.current;

    if (
      !incomingCall.open ||
      incomingCall.mode !== "incoming"
    ) {
      return;
    }

    const conversationId = incomingCall.conversationId;
    const callerId = incomingCall.fromUser?._id;

    if (!conversationId || !callerId || !incomingCall.offer) {
      alert("Incoming call information is incomplete.");
      return;
    }

    try {
      pendingIceCandidatesRef.current = [];

      const stream = await getCallMedia(incomingCall.type);

      localStreamRef.current = stream;

      updateCallState({
        status: "connecting",
        localStream: stream,
      });

      const peer = createPeerConnection(callerId, conversationId);

      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      await peer.setRemoteDescription(
        new RTCSessionDescription(incomingCall.offer)
      );

      const queuedCandidates = [
        ...pendingIceCandidatesRef.current,
      ];

      pendingIceCandidatesRef.current = [];

      for (const candidate of queuedCandidates) {
        try {
          await peer.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        } catch (error) {
          console.error("Queued ICE error:", error);
        }
      }

      const answer = await peer.createAnswer();

      await peer.setLocalDescription(answer);

      socket.emit("answer_call", {
        toUserId: callerId,
        answer: peer.localDescription,
        conversationId,
      });

      // Do not write call history here.
      // The caller writes the single answered entry.
      // The peer connection will update the status to connected.
      updateCallState({
        status: "connecting",
        localStream: stream,
      });
    } catch (error) {
      console.error("acceptCall error:", error);

      socket.emit("reject_call", {
        toUserId: callerId,
        conversationId,
        reason: "media_error",
      });

      closeCallModal();

      alert(error?.message || "Unable to accept the call.");
    }
  };

  // ==================================================
  // CALL ANSWERED
  // ==================================================

  const handleCallAnswered = async ({
    answer,
    conversationId,
  }) => {
    try {
      const activeCall = callModalRef.current;

      if (
        !activeCall.open ||
        String(activeCall.conversationId) !== String(conversationId) ||
        !peerRef.current ||
        !answer
      ) {
        return;
      }

      clearCallTimeout();

      await peerRef.current.setRemoteDescription(
        new RTCSessionDescription(answer)
      );

      const queuedCandidates = [
        ...pendingIceCandidatesRef.current,
      ];

      pendingIceCandidatesRef.current = [];

      for (const candidate of queuedCandidates) {
        try {
          await peerRef.current.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        } catch (error) {
          console.error("ICE candidate error:", error);
        }
      }

      updateCallState({
        status: "connecting",
      });

      // Only the caller writes the answered call history.
      await saveCallLog(
        activeCall.type,
        "answered",
        conversationId
      );
    } catch (error) {
      console.error("handleCallAnswered error:", error);
    }
  };

  // ==================================================
  // ICE CANDIDATES
  // ==================================================

  const handleIceCandidate = async ({
    candidate,
    conversationId,
  }) => {
    try {
      const activeCall = callModalRef.current;

      if (
        !activeCall.open ||
        String(activeCall.conversationId) !== String(conversationId) ||
        !candidate
      ) {
        return;
      }

      if (
        !peerRef.current ||
        !peerRef.current.remoteDescription
      ) {
        pendingIceCandidatesRef.current.push(candidate);
        return;
      }

      await peerRef.current.addIceCandidate(
        new RTCIceCandidate(candidate)
      );
    } catch (error) {
      console.error("ICE candidate error:", error);
    }
  };

  // ==================================================
  // REJECT CALL
  // ==================================================

  const rejectCall = async () => {
    const activeCall = callModalRef.current;

    if (!activeCall.open) return;

    clearCallTimeout();

    if (activeCall.toUserId && activeCall.conversationId) {
      socket.emit("reject_call", {
        toUserId: activeCall.toUserId,
        conversationId: activeCall.conversationId,
        reason: "rejected",
      });
    }

    // Receiver does not save a second call log.
    closeCallModal();
  };

  const handleCallRejected = async ({
    conversationId,
    reason,
  }) => {
    const activeCall = callModalRef.current;

    if (
      !activeCall.open ||
      String(activeCall.conversationId) !== String(conversationId)
    ) {
      return;
    }

    clearCallTimeout();

    const status =
      reason === "busy" ||
      reason === "unavailable" ||
      reason === "media_error"
        ? "missed"
        : "rejected";

    await saveCallLog(
      activeCall.type,
      status,
      activeCall.conversationId
    );

    closeCallModal();

    if (reason === "busy") {
      alert("The user is busy.");
    } else if (reason === "unavailable") {
      alert("The user is unavailable.");
    } else if (reason === "media_error") {
      alert("The other user's microphone or camera could not start.");
    } else {
      alert("Call rejected.");
    }
  };

  // ==================================================
  // END CALL
  // ==================================================

  const endCall = async () => {
    const activeCall = callModalRef.current;

    if (!activeCall.open) return;

    clearCallTimeout();

    if (activeCall.toUserId && activeCall.conversationId) {
      socket.emit("end_call", {
        toUserId: activeCall.toUserId,
        conversationId: activeCall.conversationId,
      });
    }

    // The initiator owns the call log.
    // If this participant is the receiver, do not create another entry.
    const isCaller =
      String(activeCall.fromUser?._id) ===
      String(meRef.current?._id);

    if (isCaller) {
      await saveCallLog(
        activeCall.type,
        "ended",
        activeCall.conversationId
      );
    }

    closeCallModal();
  };

  const handleCallEnded = async ({ conversationId }) => {
    const activeCall = callModalRef.current;

    if (
      !activeCall.open ||
      String(activeCall.conversationId) !== String(conversationId)
    ) {
      return;
    }

    clearCallTimeout();

    const isCaller =
      String(activeCall.fromUser?._id) ===
      String(meRef.current?._id);

    // If the receiver ended the call, the caller records the outcome.
    // If the caller ended it, that caller already saved the log locally.
    if (isCaller) {
      await saveCallLog(
        activeCall.type,
        "ended",
        activeCall.conversationId
      );
    }

    closeCallModal();
  };

  // ==================================================
  // CLOSE / CLEANUP CALL
  // ==================================================

  const closeCallModal = () => {
    clearCallTimeout();

    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.oniceconnectionstatechange = null;

      peerRef.current.close();
      peerRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      localStreamRef.current = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    pendingIceCandidatesRef.current = [];
    callStartedAtRef.current = null;
    callStartingRef.current = false;

    callModalRef.current = { ...EMPTY_CALL };
    setCallModal({ ...EMPTY_CALL });
  };

  // ==================================================
  // FORMATTING
  // ==================================================

  const formatTime = (dateString) => {
    if (!dateString) return "";

    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatConversationTime = (dateString) => {
    if (!dateString) return "";

    return new Date(dateString).toLocaleDateString([], {
      day: "numeric",
      month: "short",
    });
  };

  // ==================================================
  // MESSAGE RENDER
  // ==================================================

  const renderMessage = (message) => {
    const isMine =
      String(message.sender?._id || message.sender) ===
      String(me?._id);

    return (
      <div
        key={message._id}
        className={`chat-message-row ${
          isMine ? "mine" : "theirs"
        }`}
      >
        <div
          className={`chat-bubble ${
            isMine ? "mine" : "theirs"
          }`}
        >
          {message.messageType === "text" && (
            <p>{message.text}</p>
          )}

          {message.messageType === "image" && message.image && (
            <img
              src={message.image}
              alt="Chat attachment"
              className="chat-media"
            />
          )}

          {message.messageType === "video" && message.video && (
            <video
              src={message.video}
              controls
              className="chat-media"
            />
          )}

          {message.messageType === "audio" && message.audio && (
            <audio
              src={message.audio}
              controls
              className="chat-audio"
            />
          )}

          {message.messageType === "sticker" && (
            <div className="chat-sticker">
              {message.sticker}
            </div>
          )}

          {message.messageType === "call" && (
            <div className="chat-call-log">
              <span>📞 {message.text}</span>
            </div>
          )}

          <div className="chat-meta">
            <span>{formatTime(message.createdAt)}</span>

            {isMine && (
              <span className="seen-text">
                {message.seenBy?.length > 1 ? "Seen" : "Sent"}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==================================================
  // UI
  // ==================================================

  return (
    <div
      className={`student-chat-layout ${
        mobileChatOpen ? "mobile-chat-active" : ""
      }`}
    >
      {/* SIDEBAR */}

      <div className="chat-sidebar">
        <div className="chat-sidebar-top">
          <h2>Messages</h2>

          <div className="chat-search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search connections..."
              value={search}
              onChange={handleSearchChange}
            />
          </div>
        </div>

        <div className="chat-conversation-list">
          {loadingConversations ? (
            <div className="chat-empty">Loading...</div>
          ) : isSearchingConnections ? (
            searchedConnections.length === 0 ? (
              <div className="chat-empty">
                No connection found
              </div>
            ) : (
              searchedConnections.map((user) => (
                <div
                  key={user._id}
                  className="chat-conversation-item"
                  onClick={() =>
                    openConversationFromConnection(user)
                  }
                >
                  <img
                    src={
                      user.avatar ||
                      "https://ui-avatars.com/api/?name=User"
                    }
                    alt="avatar"
                    className="chat-avatar"
                  />

                  <div className="chat-conversation-content">
                    <div className="chat-conversation-header">
                      <h4>{user.name || "Unknown User"}</h4>
                    </div>

                    <div className="chat-conversation-sub">
                      <p>{user.headline || "Connection"}</p>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : filteredConversations.length === 0 ? (
            <div className="chat-empty">
              No conversations found
            </div>
          ) : (
            [...filteredConversations]
              .sort(
                (a, b) =>
                  Number(pinnedIds.includes(b._id)) -
                  Number(pinnedIds.includes(a._id))
              )
              .map((conversation) => {
                const isPinned = pinnedIds.includes(conversation._id);
                const isMuted = mutedIds.includes(conversation._id);

                const isUnread =
                  conversation.unseenCount > 0 ||
                  locallyUnreadIds.includes(conversation._id);

                return (
                  <div
                    key={conversation._id}
                    className={`chat-conversation-item ${
                      String(selectedConversation?._id) ===
                      String(conversation._id)
                        ? "active"
                        : ""
                    } ${
                      isUnread ? "chat-item-unread" : ""
                    }`}
                    onClick={() => {
                      if (longPressTriggeredRef.current) {
                        longPressTriggeredRef.current = false;
                        return;
                      }

                      setSelectedConversation(conversation);
                      setMobileChatOpen(true);
                      clearLocalUnread(conversation._id);
                      setActiveMenuId(null);
                    }}
                    onTouchStart={() =>
                      handleTouchStart(conversation._id)
                    }
                    onTouchEnd={handleTouchEnd}
                    onTouchMove={handleTouchMove}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setActiveMenuId(conversation._id);
                    }}
                  >
                    <img
                      src={
                        conversation.otherUser?.avatar ||
                        "https://ui-avatars.com/api/?name=User"
                      }
                      alt="avatar"
                      className="chat-avatar"
                    />

                    <div className="chat-conversation-content">
                      <div className="chat-conversation-header">
                        <h4>
                          {conversation.otherUser?.name ||
                            "Unknown User"}
                        </h4>

                        <span>
                          {formatConversationTime(
                            conversation.lastMessageAt
                          )}
                        </span>
                      </div>

                      <div className="chat-conversation-sub">
                        <p>
                          {conversation.lastMessage ||
                            "Start chatting"}
                        </p>

                        <div className="chat-row-indicators">
                          {isPinned && <Pin size={14} />}

                          {isMuted && <VolumeX size={14} />}

                          {isUnread && (
                            <span className="chat-badge">
                              {conversation.unseenCount || "•"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="chat-more-btn"
                      onClick={(event) => {
                        event.stopPropagation();

                        setActiveMenuId((previous) =>
                          previous === conversation._id
                            ? null
                            : conversation._id
                        );
                      }}
                    >
                      <MoreHorizontal size={21} />
                    </button>

                    {activeMenuId === conversation._id && (
                      <>
                        <div
                          className="chat-menu-dismiss"
                          onClick={(event) => {
                            event.stopPropagation();
                            setActiveMenuId(null);
                          }}
                        />

                        <div
                          className="chat-options-menu"
                          onClick={(event) =>
                            event.stopPropagation()
                          }
                        >
                          <button
                            onClick={() =>
                              markChatUnread(conversation._id)
                            }
                          >
                            <span>Mark as unread</span>
                            <span>✉</span>
                          </button>

                          <button
                            onClick={() =>
                              togglePinChat(conversation._id)
                            }
                          >
                            <span>
                              {isPinned ? "Unpin" : "Pin"}
                            </span>
                            <Pin size={18} />
                          </button>

                          <button
                            onClick={() =>
                              toggleMuteChat(conversation._id)
                            }
                          >
                            <span>
                              {isMuted ? "Unmute" : "Mute"}
                            </span>
                            <VolumeX size={18} />
                          </button>

                          <button
                            className="chat-delete-option"
                            onClick={() =>
                              handleDeleteConversation(conversation)
                            }
                          >
                            <span>Delete</span>
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
          )}
        </div>
      </div>

      {/* MAIN CHAT */}

      <div className="chat-main">
        {!selectedConversation ? (
          <div className="chat-main-empty">
            Select a conversation
          </div>
        ) : (
          <>
            <div className="chat-main-header">
              <button
                className="mobile-chat-back"
                onClick={() => setMobileChatOpen(false)}
                title="Back"
              >
                ←
              </button>

              <div className="chat-main-user">
                <img
                  src={
                    otherUser?.avatar ||
                    "https://ui-avatars.com/api/?name=User"
                  }
                  alt="avatar"
                  className="chat-avatar"
                />

                <div>
                  <h3>{otherUser?.name || "User"}</h3>

                  <p>
                    {typingUser ||
                      otherUser?.headline ||
                      "Connected"}
                  </p>
                </div>
              </div>

              <div className="chat-main-actions">
                <button
                  className="icon-btn"
                  onClick={() => startCall("voice")}
                  disabled={
                    !!isBlockedForMe ||
                    !!iBlockedThisUser ||
                    callModal.open
                  }
                  title="Voice Call"
                >
                  <Phone size={20} />
                </button>

                <button
                  className="icon-btn"
                  onClick={() => startCall("video")}
                  disabled={
                    !!isBlockedForMe ||
                    !!iBlockedThisUser ||
                    callModal.open
                  }
                  title="Video Call"
                >
                  <Video size={20} />
                </button>

                <button
                  className="icon-btn"
                  onClick={() =>
                    setShowDetails((previous) => !previous)
                  }
                  title="Details"
                >
                  <Info size={20} />
                </button>
              </div>
            </div>

            <div className="chat-messages-area">
              {loadingMessages ? (
                <div className="chat-empty">
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="chat-empty">
                  No messages yet
                </div>
              ) : (
                messages.map(renderMessage)
              )}

              <div ref={messagesEndRef} />
            </div>

            {audioPreview && (
              <div className="chat-audio-preview-bar">
                <audio src={audioPreview} controls />

                <button
                  className="send-audio-btn"
                  onClick={handleSendAudio}
                >
                  Send Voice
                </button>

                <button
                  className="cancel-audio-btn"
                  onClick={cancelAudioPreview}
                >
                  Cancel
                </button>
              </div>
            )}

            {isBlockedForMe ? (
              <div className="chat-blocked-banner">
                You are blocked. You cannot send messages or call
                this user.
              </div>
            ) : iBlockedThisUser ? (
              <div className="chat-blocked-banner">
                You blocked this user. Unblock to continue chat.
              </div>
            ) : (
              <div className="chat-composer">
                <button
                  className="icon-btn"
                  onClick={() =>
                    setShowStickerPicker((previous) => !previous)
                  }
                  title="Stickers"
                >
                  <Sticker size={20} />
                </button>

                <button
                  className="icon-btn"
                  onClick={() => mediaInputRef.current?.click()}
                  title="Choose photo or video"
                >
                  <ImageIcon size={20} />
                </button>

                <input
                  ref={mediaInputRef}
                  type="file"
                  accept="image/*,video/*"
                  hidden
                  onChange={handleMediaSelect}
                />

                <button
                  className={`icon-btn ${
                    recording ? "recording" : ""
                  }`}
                  onClick={
                    recording ? stopRecording : startRecording
                  }
                  title="Voice Record"
                >
                  <Mic size={20} />
                </button>

                <input
                  type="text"
                  placeholder="Message..."
                  value={text}
                  onChange={onTextChange}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      handleSendText();
                    }
                  }}
                />

                <button
                  className="send-btn"
                  onClick={handleSendText}
                >
                  <Send size={18} />
                </button>

                {showStickerPicker && (
                  <div className="sticker-picker">
                    {STICKERS.map((emoji) => (
                      <button
                        key={emoji}
                        className="sticker-btn"
                        onClick={() => handleSendSticker(emoji)}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* DETAILS PANEL */}

      {showDetails && selectedConversation && (
        <div className="chat-details-panel">
          <div className="chat-details-top">
            <img
              src={
                otherUser?.avatar ||
                "https://ui-avatars.com/api/?name=User"
              }
              alt="avatar"
              className="chat-details-avatar"
            />

            <h3>{otherUser?.name || "User"}</h3>

            <p>{otherUser?.headline || "Student"}</p>
          </div>

          <div className="chat-details-actions">
            <button
              className="details-action-btn"
              onClick={handleBlockToggle}
            >
              {iBlockedThisUser ? (
                <>
                  <ShieldCheck size={18} />
                  Unblock User
                </>
              ) : (
                <>
                  <ShieldBan size={18} />
                  Block User
                </>
              )}
            </button>

            <button
              className="details-action-btn warn"
              onClick={() => setShowReportModal(true)}
            >
              <Flag size={18} />
              Report
            </button>

            <button
              className="details-action-btn danger"
              onClick={handleDeleteChat}
            >
              <Trash2 size={18} />
              Delete Chat
            </button>
          </div>
        </div>
      )}

      {/* MEDIA MODAL */}

      {showMediaModal && selectedMedia && (
        <div className="chat-modal-overlay">
          <div className="chat-modal">
            <div className="chat-modal-head">
              <h3>Send Media</h3>

              <button
                className="icon-btn"
                onClick={cancelSelectedMedia}
              >
                <X size={18} />
              </button>
            </div>

            {selectedMedia.type.startsWith("image/") ? (
              <img
                src={mediaPreview}
                alt="Selected media preview"
                className="chat-media"
              />
            ) : (
              <video
                src={mediaPreview}
                controls
                className="chat-media"
              />
            )}

            <p>{selectedMedia.name}</p>

            <button
              className="chat-modal-btn"
              onClick={handleSendSelectedMedia}
              disabled={uploadingMedia}
            >
              {uploadingMedia ? "Sending..." : "Send"}
            </button>
          </div>
        </div>
      )}

      {/* REPORT MODAL */}

      {showReportModal && (
        <div className="chat-modal-overlay">
          <div className="chat-modal">
            <div className="chat-modal-head">
              <h3>Report User</h3>

              <button
                className="icon-btn"
                onClick={() => setShowReportModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <select
              value={reportReason}
              onChange={(event) =>
                setReportReason(event.target.value)
              }
            >
              <option value="">Select reason</option>
              <option value="spam">Spam</option>
              <option value="abuse">Abuse</option>
              <option value="harassment">Harassment</option>
              <option value="fake account">Fake account</option>
              <option value="other">Other</option>
            </select>

            <textarea
              rows="4"
              placeholder="Description"
              value={reportDescription}
              onChange={(event) =>
                setReportDescription(event.target.value)
              }
            />

            <button
              className="chat-modal-btn"
              onClick={handleReport}
            >
              Submit Report
            </button>
          </div>
        </div>
      )}

      {/* CALL MODAL */}

      <CallModal
        open={callModal.open}
        type={callModal.type}
        mode={callModal.mode}
        status={callModal.status}
        user={callModal.remoteUser || otherUser}
        localStream={callModal.localStream}
        remoteStream={callModal.remoteStream}
        onAccept={acceptCall}
        onReject={rejectCall}
        onEnd={endCall}
        remoteAudioRef={remoteAudioRef}
        remoteVideoRef={remoteVideoRef}
        localVideoRef={localVideoRef}
      />
    </div>
  );
}
