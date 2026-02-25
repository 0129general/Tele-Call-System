import { useEffect, useRef, useState } from "react";
import type { ChatMessage, OnlineUser } from "@shared/schema";
import { Phone, Video, Send, Paperclip, Smile, Check, CheckCheck, MessageSquare } from "lucide-react";
import { getAvatarGradient, getInitials } from "./chat-sidebar";
import { motion } from "framer-motion";

function formatMessageTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

interface ChatPanelProps {
  currentUser: string;
  selectedUser: string;
  userInfo: OnlineUser | undefined;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onAudioCall: () => void;
  onVideoCall: () => void;
}

function MessageBubble({ msg, currentUser }: { msg: ChatMessage; currentUser: string }) {
  const isSelf = msg.from === currentUser;

  return (
    <motion.div
      className={`flex ${isSelf ? "justify-end" : "justify-start"} mb-1`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
    >
      <div
        className={`max-w-[70%] px-3 py-1.5 rounded-xl relative ${
          isSelf
            ? "bg-[#2b5278] text-white rounded-br-sm"
            : "bg-[#182533] text-[#f5f5f5] rounded-bl-sm"
        }`}
        data-testid={`message-bubble-${msg.id}`}
      >
        <span className="text-[13.5px] leading-relaxed break-words whitespace-pre-wrap">{msg.text}</span>
        <span className={`inline-flex items-center gap-1 ml-2 float-right mt-1 ${
          isSelf ? "text-[#6eb4e6]/70" : "text-[#6c7883]"
        }`}>
          <span className="text-[10px]">{formatMessageTime(msg.timestamp)}</span>
          {isSelf && (
            msg.delivered
              ? <CheckCheck className="w-3.5 h-3.5" />
              : <Check className="w-3.5 h-3.5" />
          )}
        </span>
      </div>
    </motion.div>
  );
}

export function ChatPanel({
  currentUser,
  selectedUser,
  userInfo,
  messages,
  onSendMessage,
  onAudioCall,
  onVideoCall,
}: ChatPanelProps) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [selectedUser]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const gradient = getAvatarGradient(selectedUser);
  const initials = getInitials(selectedUser);
  const isOnline = !!userInfo;

  return (
    <div className="flex flex-col h-full bg-[#0e1621]" data-testid="container-chat-panel">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#17212b] border-b border-[#0e1621]">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0`}>
            <span className="text-xs font-semibold text-white select-none">{initials}</span>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#f5f5f5]" data-testid="text-chat-username">
              {selectedUser}
            </h2>
            <p className="text-xs text-[#6c7883]" data-testid="text-chat-status">
              {userInfo?.inCall ? "In a call" : isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#6c7883] hover:text-[#4dcd5e] hover:bg-[#202b36] transition-colors"
            onClick={onAudioCall}
            data-testid="button-header-audio-call"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#6c7883] hover:text-[#4dcd5e] hover:bg-[#202b36] transition-colors"
            onClick={onVideoCall}
            data-testid="button-header-video-call"
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3" data-testid="container-messages">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="w-16 h-16 rounded-full bg-[#182533] flex items-center justify-center">
              <MessageSquare className="w-7 h-7 text-[#4e5d6b]" />
            </div>
            <p className="text-sm text-[#6c7883]">No messages yet</p>
            <p className="text-xs text-[#4e5d6b]">Send a message to start the conversation</p>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} msg={msg} currentUser={currentUser} />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 px-3 py-2.5 bg-[#17212b] border-t border-[#0e1621]"
      >
        <button
          type="button"
          className="w-9 h-9 flex items-center justify-center rounded-full text-[#6c7883] hover:text-[#8b9baa] transition-colors flex-shrink-0"
          data-testid="button-attach"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        <input
          ref={inputRef}
          type="text"
          placeholder="Type a message..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 h-10 px-4 bg-[#242f3d] text-[#f5f5f5] placeholder-[#6c7883] rounded-full text-sm outline-none focus:ring-1 focus:ring-[#2b5278] transition-all"
          data-testid="input-message"
        />

        <button
          type="button"
          className="w-9 h-9 flex items-center justify-center rounded-full text-[#6c7883] hover:text-[#8b9baa] transition-colors flex-shrink-0"
          data-testid="button-emoji"
        >
          <Smile className="w-5 h-5" />
        </button>

        <button
          type="submit"
          disabled={!inputText.trim()}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-[#4dcd5e] text-white disabled:opacity-30 disabled:cursor-not-allowed transition-opacity flex-shrink-0"
          data-testid="button-send"
        >
          <Send className="w-4.5 h-4.5" />
        </button>
      </form>
    </div>
  );
}

export function EmptyChatPanel() {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-[#0e1621]" data-testid="container-empty-chat">
      <div className="flex flex-col items-center gap-4 text-center px-8">
        <div className="w-20 h-20 rounded-full bg-[#182533] flex items-center justify-center">
          <MessageSquare className="w-9 h-9 text-[#4e5d6b]" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[#f5f5f5]">Select a conversation</h2>
          <p className="text-sm text-[#6c7883] mt-1">Choose a contact from the sidebar to start chatting</p>
        </div>
      </div>
    </div>
  );
}
