
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Phone, PhoneOff } from "lucide-react";

export default function CallModal({
  open,
  type,
  mode,
  status,
  user,
  localStream,
  remoteStream,
  onAccept,
  onReject,
  onEnd,
  remoteAudioRef,
  remoteVideoRef,
  localVideoRef: suppliedLocalVideoRef,
}) {
  const internalLocalVideoRef = useRef(null);
  const localVideoRef =
    suppliedLocalVideoRef || internalLocalVideoRef;

  const [actionLoading, setActionLoading] = useState(false);

  const isVideoCall = type === "video";
  const isIncoming = mode === "incoming";
  const isRinging = status === "ringing";

  const displayName =
    user?.name ||
    user?.companyName ||
    user?.company ||
    "User";

  const avatar =
    user?.avatar ||
    user?.profilePicture ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      displayName
    )}&background=random`;

  const statusText = {
    ringing: isIncoming ? "Incoming call..." : "Calling...",
    connecting: "Connecting...",
    accepted: "Connected",
    connected: "Connected",
    rejected: "Call rejected",
    ended: "Call ended",
    missed: "Missed call",
    busy: "User is busy",
    failed: "Connection failed",
  };

  useEffect(() => {
    if (!open) {
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null;
      }

      if (remoteVideoRef?.current) {
        remoteVideoRef.current.srcObject = null;
      }

      if (remoteAudioRef?.current) {
        remoteAudioRef.current.srcObject = null;
      }

      setActionLoading(false);
      return;
    }

    const localVideo = localVideoRef.current;
    const remoteVideo = remoteVideoRef?.current;
    const remoteAudio = remoteAudioRef?.current;

    if (localVideo) {
      localVideo.srcObject =
        isVideoCall && localStream ? localStream : null;

      if (isVideoCall && localStream) {
        localVideo.play().catch(() => {});
      }
    }

    if (remoteVideo) {
      remoteVideo.srcObject =
        isVideoCall && remoteStream ? remoteStream : null;

      if (isVideoCall && remoteStream) {
        remoteVideo.play().catch(() => {});
      }
    }

    if (remoteAudio) {
      remoteAudio.srcObject =
        !isVideoCall && remoteStream ? remoteStream : null;

      if (!isVideoCall && remoteStream) {
        remoteAudio.play().catch(() => {});
      }
    }
  }, [
    open,
    localStream,
    remoteStream,
    isVideoCall,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
  ]);

  useEffect(() => {
    setActionLoading(false);
  }, [status, mode, open]);

  if (!open) return null;

  const handleAccept = async () => {
    if (actionLoading) return;

    setActionLoading(true);

    try {
      await onAccept?.();
    } catch (error) {
      console.error("Accept call error:", error);
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (actionLoading) return;

    setActionLoading(true);

    try {
      await onReject?.();
    } catch (error) {
      console.error("Reject call error:", error);
      setActionLoading(false);
    }
  };

  const handleEnd = async () => {
    if (actionLoading) return;

    setActionLoading(true);

    try {
      await onEnd?.();
    } catch (error) {
      console.error("End call error:", error);
      setActionLoading(false);
    }
  };

  return createPortal(
    <div className="call-modal-overlay">
      <div className="call-modal-box">

        <div className="call-user-top">
          <img
            src={avatar}
            alt={displayName}
            className="call-user-avatar"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src =
                "https://ui-avatars.com/api/?name=User";
            }}
          />

          <h3>{displayName}</h3>

          <p>
            {isVideoCall ? "Video Call" : "Voice Call"}
            {" • "}
            {statusText[status] || status || "Connecting..."}
          </p>
        </div>

        {isVideoCall ? (
          <div className="call-video-area">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="call-local-video"
            />

            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="call-remote-video"
            />
          </div>
        ) : (
          <audio
            ref={remoteAudioRef}
            autoPlay
            playsInline
          />
        )}

        <div className="call-actions">
          {isIncoming && isRinging ? (
            <>
              <button
                type="button"
                className="call-accept-btn"
                onClick={handleAccept}
                disabled={actionLoading}
                aria-label="Accept call"
              >
                <Phone size={20} />
              </button>

              <button
                type="button"
                className="call-reject-btn"
                onClick={handleReject}
                disabled={actionLoading}
                aria-label="Reject call"
              >
                <PhoneOff size={20} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="call-reject-btn"
              onClick={handleEnd}
              disabled={actionLoading}
              aria-label="End call"
            >
              <PhoneOff size={20} />
            </button>
          )}
        </div>

      </div>
    </div>,
    document.body
  );
}
