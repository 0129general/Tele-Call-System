import { Search } from "lucide-react";
import type { OnlineUser, ChatMessage } from "@shared/schema";

const AVATAR_GRADIENTS = [
  "from-blue-500 to-purple-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600",
  "from-pink-500 to-rose-600",
  "from-indigo-500 to-blue-600",
  "from-cyan-500 to-sky-600",
  "from-violet-500 to-purple-600",
];

export function getAvatarGradient(username: string) {
  const idx = username.charCodeAt(0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[idx];
}

export function getInitials(username: string) {
  return username.slice(0, 2).toUpperCase();
}

function formatTime(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

interface ChatSidebarProps {
  currentUser: string;
  users: OnlineUser[];
  conversations: Map<string, ChatMessage[]>;
  selectedUser: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectUser: (username: string) => void;
}

export function ChatSidebar({
  currentUser,
  users,
  conversations,
  selectedUser,
  searchQuery,
  onSearchChange,
  onSelectUser,
}: ChatSidebarProps) {
  const otherUsers = users.filter((u) => u.username !== currentUser);

  const conversationUsers = new Set<string>();
  conversations.forEach((_, key) => conversationUsers.add(key));
  otherUsers.forEach((u) => conversationUsers.add(u.username));

  const sortedUsers = Array.from(conversationUsers)
    .map((uname) => {
      const onlineInfo = users.find((u) => u.username === uname);
      const msgs = conversations.get(uname) || [];
      const lastMsg = msgs[msgs.length - 1] || null;
      return {
        username: uname,
        isOnline: !!onlineInfo,
        inCall: onlineInfo?.inCall || false,
        lastMessage: lastMsg,
        lastTime: lastMsg?.timestamp || 0,
      };
    })
    .filter((u) =>
      !searchQuery ||
      u.username.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => b.lastTime - a.lastTime);

  return (
    <div className="flex flex-col h-full bg-[#17212b] border-r border-[#0e1621]" data-testid="container-sidebar">
      <div className="px-3 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6c7883]" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-10 pl-10 pr-3 bg-[#242f3d] text-[#f5f5f5] placeholder-[#6c7883] rounded-full text-sm outline-none focus:ring-1 focus:ring-[#2b5278] transition-all"
            data-testid="input-search"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sortedUsers.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-[#6c7883]">No conversations yet</p>
            <p className="text-xs text-[#4e5d6b] mt-1">Waiting for other users to come online</p>
          </div>
        )}
        {sortedUsers.map((u) => {
          const isActive = selectedUser === u.username;
          const gradient = getAvatarGradient(u.username);
          const initials = getInitials(u.username);

          return (
            <button
              key={u.username}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? "bg-[#2b5278]"
                  : "hover:bg-[#202b36]"
              }`}
              onClick={() => onSelectUser(u.username)}
              data-testid={`button-conversation-${u.username}`}
            >
              <div className="relative flex-shrink-0">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                  <span className="text-sm font-semibold text-white select-none">{initials}</span>
                </div>
                {u.isOnline && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#4dcd5e] border-2 border-[#17212b]" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-medium truncate ${isActive ? "text-white" : "text-[#f5f5f5]"}`}>
                    {u.username}
                  </span>
                  {u.lastMessage && (
                    <span className="text-[10px] text-[#6c7883] flex-shrink-0">
                      {formatTime(u.lastMessage.timestamp)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6c7883] truncate mt-0.5">
                  {u.lastMessage
                    ? u.lastMessage.from === currentUser
                      ? `You: ${u.lastMessage.text}`
                      : u.lastMessage.text
                    : u.isOnline
                    ? "Online"
                    : "Offline"}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
