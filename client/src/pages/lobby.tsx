import { useState, useCallback, useEffect } from "react";
import { useSignaling } from "@/hooks/use-signaling";
import { useWebRTC } from "@/hooks/use-webrtc";
import { CallScreen } from "@/components/call-screen";
import { IncomingCallModal } from "@/components/incoming-call-modal";
import type { CallState, OnlineUser, SignalMessage } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Phone,
  Video,
  Users,
  Wifi,
  WifiOff,
  LogIn,
  PhoneCall,
  Search,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function UserCard({
  user,
  currentUser,
  onAudioCall,
  onVideoCall,
}: {
  user: OnlineUser;
  currentUser: string;
  onAudioCall: (username: string) => void;
  onVideoCall: (username: string) => void;
}) {
  if (user.username === currentUser) return null;

  const initials = user.username.slice(0, 2).toUpperCase();
  const colors = [
    "from-blue-500 to-purple-600",
    "from-emerald-500 to-teal-600",
    "from-orange-500 to-red-600",
    "from-pink-500 to-rose-600",
    "from-indigo-500 to-blue-600",
    "from-cyan-500 to-blue-600",
    "from-violet-500 to-purple-600",
  ];
  const colorIndex = user.username.charCodeAt(0) % colors.length;

  return (
    <motion.div
      className="flex items-center gap-4 p-4 rounded-2xl bg-card border border-card-border"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      layout
      data-testid={`card-user-${user.username}`}
    >
      <div className="relative">
        <div
          className={`w-12 h-12 rounded-full bg-gradient-to-br ${colors[colorIndex]} flex items-center justify-center flex-shrink-0`}
        >
          <span className="text-sm font-semibold text-white select-none">{initials}</span>
        </div>
        <div
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-card ${
            user.inCall ? "bg-amber-400" : "bg-emerald-400"
          }`}
        />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-medium text-foreground truncate" data-testid={`text-username-${user.username}`}>
          {user.username}
        </p>
        <p className="text-xs text-muted-foreground">
          {user.inCall ? "In a call" : "Available"}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onAudioCall(user.username)}
          disabled={user.inCall}
          data-testid={`button-audio-call-${user.username}`}
          className="text-muted-foreground"
        >
          <Phone className="w-4 h-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onVideoCall(user.username)}
          disabled={user.inCall}
          data-testid={`button-video-call-${user.username}`}
          className="text-muted-foreground"
        >
          <Video className="w-4 h-4" />
        </Button>
      </div>
    </motion.div>
  );
}

export default function Lobby() {
  const { connected, username, onlineUsers, error, register, send, on } = useSignaling();
  const [inputName, setInputName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [callState, setCallState] = useState<CallState>({
    status: "idle",
    remoteUser: null,
    callType: "audio",
    startTime: null,
  });
  const [incomingCall, setIncomingCall] = useState<{ from: string; callType: "audio" | "video" } | null>(null);

  const webrtc = useWebRTC({ onSend: send, onMessage: on });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputName.trim()) {
      register(inputName.trim());
    }
  };

  const initiateCall = useCallback(
    (targetUser: string, callType: "audio" | "video") => {
      setCallState({
        status: "ringing",
        remoteUser: targetUser,
        callType,
        startTime: null,
      });

      send({
        type: "call-offer",
        to: targetUser,
        payload: { callType },
      });

      webrtc.prepareCaller(targetUser, callType);
    },
    [send, webrtc]
  );

  const acceptCall = useCallback(() => {
    if (!incomingCall) return;

    setCallState({
      status: "connected",
      remoteUser: incomingCall.from,
      callType: incomingCall.callType,
      startTime: Date.now(),
    });

    send({
      type: "call-answer",
      to: incomingCall.from,
      payload: { accepted: true },
    });

    webrtc.answerCall(incomingCall.from, incomingCall.callType);
    setIncomingCall(null);
  }, [incomingCall, send, webrtc]);

  const rejectCall = useCallback(() => {
    if (!incomingCall) return;

    send({
      type: "call-reject",
      to: incomingCall.from,
      payload: { reason: "Declined" },
    });

    setIncomingCall(null);
    setCallState({
      status: "idle",
      remoteUser: null,
      callType: "audio",
      startTime: null,
    });
  }, [incomingCall, send]);

  const endCall = useCallback(() => {
    if (callState.remoteUser) {
      send({
        type: "call-end",
        to: callState.remoteUser,
      });
    }

    webrtc.cleanup();
    setCallState({
      status: "idle",
      remoteUser: null,
      callType: "audio",
      startTime: null,
    });
  }, [callState.remoteUser, send, webrtc]);

  useEffect(() => {
    const unsubOffer = on("call-offer", (msg: SignalMessage) => {
      if (callState.status !== "idle") return;
      setIncomingCall({
        from: msg.from!,
        callType: msg.payload?.callType || "audio",
      });
    });

    const unsubAnswer = on("call-answer", (msg: SignalMessage) => {
      setCallState((prev) => {
        if (prev.remoteUser) {
          webrtc.sendOffer(prev.remoteUser);
        }
        return {
          ...prev,
          status: "connected",
          startTime: Date.now(),
        };
      });
    });

    const unsubReject = on("call-reject", (_msg: SignalMessage) => {
      webrtc.cleanup();
      setCallState({
        status: "idle",
        remoteUser: null,
        callType: "audio",
        startTime: null,
      });
    });

    const unsubEnd = on("call-end", (_msg: SignalMessage) => {
      webrtc.cleanup();
      setCallState({
        status: "idle",
        remoteUser: null,
        callType: "audio",
        startTime: null,
      });
      setIncomingCall(null);
    });

    return () => {
      unsubOffer();
      unsubAnswer();
      unsubReject();
      unsubEnd();
    };
  }, [on, callState.status, webrtc]);

  const otherUsers = onlineUsers.filter((u) => u.username !== username);
  const filteredUsers = searchQuery
    ? otherUsers.filter((u) =>
        u.username.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : otherUsers;

  if (!username) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-col items-center gap-8">
            <div className="flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center">
                <PhoneCall className="w-8 h-8 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-foreground">WebRTC Calls</h1>
              <p className="text-sm text-muted-foreground text-center">
                Enter your name to start making audio and video calls
              </p>
            </div>

            <form onSubmit={handleRegister} className="w-full flex flex-col gap-3">
              <Input
                placeholder="Your display name"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                className="h-12 text-base"
                autoFocus
                data-testid="input-username"
              />
              <Button
                type="submit"
                className="h-12 text-base gap-2"
                disabled={!inputName.trim() || !connected}
                data-testid="button-join"
              >
                <LogIn className="w-4 h-4" />
                Join
              </Button>
            </form>

            {error && (
              <motion.p
                className="text-sm text-destructive text-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                data-testid="text-error"
              >
                {error}
              </motion.p>
            )}

            <div className="flex items-center gap-2 text-sm">
              {connected ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-muted-foreground">Connected to server</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-destructive" />
                  <span className="text-muted-foreground">Connecting...</span>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto">
        <div className="sticky top-0 z-20 bg-background border-b border-border">
          <div className="px-4 py-4 flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-foreground">Calls</h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                {username} · {otherUsers.length} online
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Wifi className="w-3.5 h-3.5 text-emerald-500" />
            </div>
          </div>

          {otherUsers.length > 3 && (
            <div className="px-4 pb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search contacts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search"
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 flex flex-col gap-2">
          <AnimatePresence mode="popLayout">
            {filteredUsers.length === 0 ? (
              <motion.div
                className="flex flex-col items-center justify-center py-20 gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <Users className="w-7 h-7 text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">No one else is online</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Share this page with someone to start a call
                  </p>
                </div>
              </motion.div>
            ) : (
              filteredUsers.map((user) => (
                <UserCard
                  key={user.username}
                  user={user}
                  currentUser={username}
                  onAudioCall={(u) => initiateCall(u, "audio")}
                  onVideoCall={(u) => initiateCall(u, "video")}
                />
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {incomingCall && callState.status === "idle" && (
          <IncomingCallModal
            callerName={incomingCall.from}
            callType={incomingCall.callType}
            onAccept={acceptCall}
            onReject={rejectCall}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {callState.status !== "idle" && (
          <CallScreen
            callState={callState}
            localStream={webrtc.localStream}
            remoteStream={webrtc.remoteStream}
            isMuted={webrtc.isMuted}
            isVideoOff={webrtc.isVideoOff}
            isSpeakerOff={webrtc.isSpeakerOff}
            onToggleMute={webrtc.toggleMute}
            onToggleVideo={webrtc.toggleVideo}
            onToggleSpeaker={webrtc.toggleSpeaker}
            onEndCall={endCall}
            onAcceptCall={
              callState.status === "incoming" ? acceptCall : undefined
            }
            onRejectCall={
              callState.status === "incoming" ? rejectCall : undefined
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}
