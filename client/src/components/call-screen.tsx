import { useEffect, useRef, useState } from "react";
import type { CallState } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface CallScreenProps {
  callState: CallState;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isVideoOff: boolean;
  isSpeakerOff: boolean;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
  onAcceptCall?: () => void;
  onRejectCall?: () => void;
}

function CallTimer({ startTime }: { startTime: number | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startTime) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  if (!startTime) return null;

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  return (
    <span data-testid="text-call-duration">
      {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
    </span>
  );
}

function AvatarCircle({ username, isRinging }: { username: string; isRinging: boolean }) {
  const initials = username.slice(0, 2).toUpperCase();
  const colors = [
    "from-blue-500 to-purple-600",
    "from-emerald-500 to-teal-600",
    "from-orange-500 to-red-600",
    "from-pink-500 to-rose-600",
    "from-indigo-500 to-blue-600",
  ];
  const colorIndex = username.charCodeAt(0) % colors.length;

  return (
    <div className="relative flex items-center justify-center">
      {isRinging && (
        <>
          <motion.div
            className="absolute w-32 h-32 rounded-full border-2 border-white/20"
            animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.div
            className="absolute w-32 h-32 rounded-full border-2 border-white/20"
            animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.6 }}
          />
          <motion.div
            className="absolute w-32 h-32 rounded-full border-2 border-white/20"
            animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 1.2 }}
          />
        </>
      )}
      <div
        className={`w-28 h-28 rounded-full bg-gradient-to-br ${colors[colorIndex]} flex items-center justify-center shadow-2xl`}
        data-testid="img-avatar"
      >
        <span className="text-3xl font-semibold text-white select-none">{initials}</span>
      </div>
    </div>
  );
}

function ControlButton({
  icon: Icon,
  active,
  variant = "default",
  onClick,
  testId,
  label,
}: {
  icon: any;
  active?: boolean;
  variant?: "default" | "destructive" | "accept";
  onClick: () => void;
  testId: string;
  label: string;
}) {
  const baseClasses = "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200";

  let colorClasses: string;
  if (variant === "destructive") {
    colorClasses = "bg-red-500 text-white";
  } else if (variant === "accept") {
    colorClasses = "bg-green-500 text-white";
  } else if (active) {
    colorClasses = "bg-white/30 text-white";
  } else {
    colorClasses = "bg-white/10 text-white/70";
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        className={`${baseClasses} ${colorClasses}`}
        onClick={onClick}
        data-testid={testId}
      >
        <Icon className="w-6 h-6" />
      </button>
      <span className="text-xs text-white/60">{label}</span>
    </div>
  );
}

export function CallScreen({
  callState,
  localStream,
  remoteStream,
  isMuted,
  isVideoOff,
  isSpeakerOff,
  onToggleMute,
  onToggleVideo,
  onToggleSpeaker,
  onEndCall,
  onAcceptCall,
  onRejectCall,
}: CallScreenProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (callState.callType === "video" && remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
    if (callState.callType === "audio" && remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, callState.callType]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = isSpeakerOff;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = isSpeakerOff;
    }
  }, [isSpeakerOff]);

  const isVideoCall = callState.callType === "video";
  const isIncoming = callState.status === "incoming";
  const isRinging = callState.status === "ringing" || callState.status === "incoming";
  const isConnected = callState.status === "connected";

  const statusText = isRinging
    ? isIncoming
      ? "Incoming call..."
      : "Ringing..."
    : isConnected
    ? ""
    : "Connecting...";

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex flex-col"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        {isVideoCall && isConnected && remoteStream ? (
          <div className="absolute inset-0 bg-black" data-testid="container-video-call">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
              data-testid="video-remote"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

            {localStream && !isVideoOff && (
              <motion.div
                className="absolute top-16 right-4 w-32 h-44 rounded-2xl overflow-hidden shadow-2xl border border-white/20"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                data-testid="video-local-pip"
              >
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover mirror"
                  style={{ transform: "scaleX(-1)" }}
                />
              </motion.div>
            )}
          </div>
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#1a1a2e] via-[#16213e] to-[#0f3460]"
            data-testid="container-audio-call"
          />
        )}

        <div className="relative z-10 flex flex-col items-center justify-between h-full py-16 px-6">
          <div className="flex flex-col items-center gap-1">
            {isConnected && (
              <div className="text-white/50 text-sm font-medium tracking-wide" data-testid="text-call-type">
                {isVideoCall ? "Video Call" : "Audio Call"}
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-6">
            {(!isVideoCall || !isConnected) && (
              <AvatarCircle
                username={callState.remoteUser || ""}
                isRinging={isRinging}
              />
            )}

            <div className="flex flex-col items-center gap-2">
              <h2 className="text-2xl font-semibold text-white" data-testid="text-remote-username">
                {callState.remoteUser}
              </h2>
              <p className="text-white/50 text-sm" data-testid="text-call-status">
                {statusText}
                {isConnected && <CallTimer startTime={callState.startTime} />}
              </p>
            </div>
          </div>

          <div className="w-full max-w-xs">
            {isIncoming ? (
              <motion.div
                className="flex items-center justify-center gap-12"
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <ControlButton
                  icon={PhoneOff}
                  variant="destructive"
                  onClick={onRejectCall || onEndCall}
                  testId="button-reject-call"
                  label="Decline"
                />
                <ControlButton
                  icon={Phone}
                  variant="accept"
                  onClick={onAcceptCall || (() => {})}
                  testId="button-accept-call"
                  label="Accept"
                />
              </motion.div>
            ) : (
              <motion.div
                className="flex items-center justify-center gap-6"
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <ControlButton
                  icon={isMuted ? MicOff : Mic}
                  active={!isMuted}
                  onClick={onToggleMute}
                  testId="button-toggle-mute"
                  label={isMuted ? "Unmute" : "Mute"}
                />
                <ControlButton
                  icon={isSpeakerOff ? VolumeX : Volume2}
                  active={!isSpeakerOff}
                  onClick={onToggleSpeaker}
                  testId="button-toggle-speaker"
                  label={isSpeakerOff ? "Speaker" : "Speaker"}
                />
                {isVideoCall && (
                  <ControlButton
                    icon={isVideoOff ? VideoOff : Video}
                    active={!isVideoOff}
                    onClick={onToggleVideo}
                    testId="button-toggle-video"
                    label={isVideoOff ? "Camera" : "Camera"}
                  />
                )}
                <ControlButton
                  icon={PhoneOff}
                  variant="destructive"
                  onClick={onEndCall}
                  testId="button-end-call"
                  label="End"
                />
              </motion.div>
            )}
          </div>
        </div>

        <audio ref={remoteAudioRef} autoPlay className="hidden" />
      </motion.div>
    </AnimatePresence>
  );
}
