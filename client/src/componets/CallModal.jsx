
import React, { useEffect, useRef } from "react";
import { Phone, PhoneOff, Video } from "lucide-react";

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

  const isVideoCall = type === "video";

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject =
        isVideoCall && localStream ? localStream : null;

      if (isVideoCall && localStream) {
        localVideoRef.current.play().catch(() => {});
      }
    }

    if (remoteVideoRef?.current) {
      remoteVideoRef.current.srcObject =
        isVideoCall && remoteStream ? remoteStream : null;

      if (isVideoCall && remoteStream) {
        remoteVideoRef.current.play().catch(() => {});
      }
    }

    if (remoteAudioRef?.current) {
      remoteAudioRef.current.srcObject =
        !isVideoCall && remoteStream ? remoteStream : null;

      if (!isVideoCall && remoteStream) {
        remoteAudioRef.current.play().catch(() => {});
      }
    }
  }, [
    localStream,
    remoteStream,
    isVideoCall,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
  ]);

  if (!open) return null;

  return (
    <div className="call-modal-overlay">
      <div className="call-modal-box">
        <div className="call-user-top">
          <img
            src={
              user?.avatar ||
              user?.profilePicture ||
              "https://ui-avatars.com/api/?name=User"
            }
            alt="user"
            className="call-user-avatar"
          />

          <h3>
            {user?.name ||
              user?.companyName ||
              user?.company ||
              "User"}
          </h3>

          <p>
            {isVideoCall ? "Video Call" : "Voice Call"} • {status}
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
          {mode === "incoming" && status === "ringing" ? (
            <>
              <button
                type="button"
                className="call-accept-btn"
                onClick={onAccept}
                aria-label="Accept call"
              >
                {isVideoCall ? (
                  <Video size={20} />
                ) : (
                  <Phone size={20} />
                )}
              </button>

              <button
                type="button"
                className="call-reject-btn"
                onClick={onReject}
                aria-label="Reject call"
              >
                <PhoneOff size={20} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="call-reject-btn"
              onClick={onEnd}
              aria-label="End call"
            >
              <PhoneOff size={20} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
