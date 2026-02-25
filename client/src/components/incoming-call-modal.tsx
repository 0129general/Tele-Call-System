import { motion } from "framer-motion";
import { Phone, PhoneOff, Video } from "lucide-react";

interface IncomingCallModalProps {
  callerName: string;
  callType: "audio" | "video";
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingCallModal({
  callerName,
  callType,
  onAccept,
  onReject,
}: IncomingCallModalProps) {
  const initials = callerName.slice(0, 2).toUpperCase();

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="bg-[#1a1a2e] rounded-3xl p-8 flex flex-col items-center gap-6 shadow-2xl border border-white/10 min-w-[300px]"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
      >
        <div className="relative">
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-green-400/30"
            animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <span className="text-2xl font-semibold text-white select-none">{initials}</span>
          </div>
        </div>

        <div className="text-center">
          <h3 className="text-xl font-semibold text-white" data-testid="text-incoming-caller">
            {callerName}
          </h3>
          <p className="text-white/50 text-sm mt-1 flex items-center justify-center gap-1.5">
            {callType === "video" ? <Video className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
            Incoming {callType} call
          </p>
        </div>

        <div className="flex items-center gap-8 mt-2">
          <div className="flex flex-col items-center gap-2">
            <button
              className="w-14 h-14 rounded-full bg-red-500 flex items-center justify-center transition-transform active:scale-95"
              onClick={onReject}
              data-testid="button-modal-reject"
            >
              <PhoneOff className="w-6 h-6 text-white" />
            </button>
            <span className="text-xs text-white/50">Decline</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center transition-transform active:scale-95"
              onClick={onAccept}
              data-testid="button-modal-accept"
            >
              <Phone className="w-6 h-6 text-white" />
            </button>
            <span className="text-xs text-white/50">Accept</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
