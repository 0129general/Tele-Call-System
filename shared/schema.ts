import { z } from "zod";

export const SignalType = z.enum([
  "register",
  "user-list",
  "chat-message",
  "call-offer",
  "call-answer",
  "call-reject",
  "call-end",
  "webrtc-offer",
  "webrtc-answer",
  "webrtc-ice-candidate",
  "error",
]);

export type SignalType = z.infer<typeof SignalType>;

export interface SignalMessage {
  type: SignalType;
  from?: string;
  to?: string;
  payload?: any;
}

export interface OnlineUser {
  username: string;
  inCall: boolean;
}

export interface ChatMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: number;
  delivered: boolean;
  read: boolean;
}

export interface CallOffer {
  from: string;
  callType: "audio" | "video";
}

export interface CallState {
  status: "idle" | "ringing" | "incoming" | "connected" | "ended";
  remoteUser: string | null;
  callType: "audio" | "video";
  startTime: number | null;
}

export type InsertUser = { username: string; password: string };
export type User = { id: string; username: string; password: string };
