import { useState, useCallback, useEffect, useRef } from "react";
import { useSignaling } from "@/hooks/use-signaling";
import { useWebRTC } from "@/hooks/use-webrtc";
import { CallScreen } from "@/components/call-screen";
import { IncomingCallModal } from "@/components/incoming-call-modal";
import { ChatSidebar } from "@/components/chat-sidebar";
import { ChatPanel, EmptyChatPanel } from "@/components/chat-panel";
import type { CallState, ChatMessage, SignalMessage } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  LogIn,
  PhoneCall,
  Wifi,
  WifiOff,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Lobby() {
  const { connected, username, onlineUsers, error, register, send, sendChat, on } = useSignaling();
  const [inputName, setInputName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Map<string, ChatMessage[]>>(new Map());
  const [callState, setCallState] = useState<CallState>({
    status: "idle",
    remoteUser: null,
    callType: "audio",
    startTime: null,
  });
  const [incomingCall, setIncomingCall] = useState<{ from: string; callType: "audio" | "video" } | null>(null);
  const [isMobileShowChat, setIsMobileShowChat] = useState(false);

  const webrtc = useWebRTC({ onSend: send, onMessage: on });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputName.trim()) {
      register(inputName.trim());
    }
  };

  const handleSendMessage = useCallback((text: string) => {
    if (!selectedUser || !username) return;
    sendChat(selectedUser, text);
  }, [selectedUser, username, sendChat]);

  const handleSelectUser = useCallback((uname: string) => {
    setSelectedUser(uname);
    setIsMobileShowChat(true);
  }, []);

  useEffect(() => {
    const unsub = on("chat-message", (msg: SignalMessage) => {
      const chatMsg: ChatMessage = msg.payload;
      if (!chatMsg) return;

      const isSelf = chatMsg.from === username;
      const otherUser = isSelf ? chatMsg.to : chatMsg.from;

      setConversations((prev) => {
        const next = new Map(prev);
        const existing = next.get(otherUser) || [];
        const alreadyExists = existing.some((m) => m.id === chatMsg.id);
        if (!alreadyExists) {
          next.set(otherUser, [...existing, chatMsg]);
        }
        return next;
      });
    });
    return unsub;
  }, [on, username]);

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

    const unsubAnswer = on("call-answer", () => {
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

    const unsubReject = on("call-reject", () => {
      webrtc.cleanup();
      setCallState({
        status: "idle",
        remoteUser: null,
        callType: "audio",
        startTime: null,
      });
    });

    const unsubEnd = on("call-end", () => {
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

  if (!username) {
    return (
      <div className="min-h-screen bg-[#0e1621] flex items-center justify-center p-4">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-col items-center gap-8">
            <div className="flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-[#4dcd5e] flex items-center justify-center">
                <PhoneCall className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-[#f5f5f5]">WebRTC Chat & Calls</h1>
              <p className="text-sm text-[#6c7883] text-center">
                Enter your name to start chatting and making calls
              </p>
            </div>

            <form onSubmit={handleRegister} className="w-full flex flex-col gap-3">
              <input
                placeholder="Your display name"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                className="w-full h-12 px-4 bg-[#242f3d] text-[#f5f5f5] placeholder-[#6c7883] rounded-xl text-base outline-none focus:ring-2 focus:ring-[#2b5278] transition-all"
                autoFocus
                data-testid="input-username"
              />
              <button
                type="submit"
                disabled={!inputName.trim() || !connected}
                className="h-12 bg-[#4dcd5e] text-white rounded-xl text-base font-medium flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                data-testid="button-join"
              >
                <LogIn className="w-4 h-4" />
                Join
              </button>
            </form>

            {error && (
              <motion.p
                className="text-sm text-red-400 text-center"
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
                  <Wifi className="w-3.5 h-3.5 text-[#4dcd5e]" />
                  <span className="text-[#6c7883]">Connected to server</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-red-400" />
                  <span className="text-[#6c7883]">Connecting...</span>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const selectedUserInfo = onlineUsers.find((u) => u.username === selectedUser);
  const currentMessages = selectedUser ? (conversations.get(selectedUser) || []) : [];

  return (
    <div className="h-screen flex bg-[#0e1621]">
      <div className={`w-full md:w-[360px] flex-shrink-0 ${isMobileShowChat ? "hidden md:flex" : "flex"} flex-col`}>
        <ChatSidebar
          currentUser={username}
          users={onlineUsers}
          conversations={conversations}
          selectedUser={selectedUser}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectUser={handleSelectUser}
        />
      </div>

      <div className={`flex-1 ${!isMobileShowChat ? "hidden md:flex" : "flex"} flex-col min-w-0`}>
        {isMobileShowChat && selectedUser && (
          <div className="flex md:hidden items-center gap-2 px-2 py-2 bg-[#17212b] border-b border-[#0e1621]">
            <button
              onClick={() => setIsMobileShowChat(false)}
              className="w-9 h-9 flex items-center justify-center rounded-full text-[#6c7883] hover:text-[#f5f5f5] transition-colors"
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
        )}
        {selectedUser ? (
          <ChatPanel
            currentUser={username}
            selectedUser={selectedUser}
            userInfo={selectedUserInfo}
            messages={currentMessages}
            onSendMessage={handleSendMessage}
            onAudioCall={() => initiateCall(selectedUser, "audio")}
            onVideoCall={() => initiateCall(selectedUser, "video")}
          />
        ) : (
          <EmptyChatPanel />
        )}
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
            onAcceptCall={callState.status === "incoming" ? acceptCall : undefined}
            onRejectCall={callState.status === "incoming" ? rejectCall : undefined}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
