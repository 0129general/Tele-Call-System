import { useCallback, useEffect, useRef, useState } from "react";
import type { SignalMessage, OnlineUser, ChatMessage } from "@shared/schema";

export function useSignaling() {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const listenersRef = useRef<Map<string, Set<(msg: SignalMessage) => void>>>(new Map());

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => {
      setConnected(false);
      setUsername(null);
      setTimeout(connect, 3000);
    };

    ws.onmessage = (event) => {
      try {
        const message: SignalMessage = JSON.parse(event.data);

        if (message.type === "user-list") {
          setOnlineUsers(message.payload || []);
        }

        if (message.type === "error") {
          setError(message.payload);
        }

        if (message.type === "register" && message.payload?.success) {
          setUsername(message.payload.username);
          setError(null);
        }

        const typeListeners = listenersRef.current.get(message.type);
        if (typeListeners) {
          typeListeners.forEach((listener) => listener(message));
        }

        const allListeners = listenersRef.current.get("*");
        if (allListeners) {
          allListeners.forEach((listener) => listener(message));
        }
      } catch (err) {
        console.error("Failed to parse message:", err);
      }
    };
  }, []);

  const register = useCallback((name: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "register",
        payload: { username: name },
      }));
    }
  }, []);

  const send = useCallback((message: SignalMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const sendChat = useCallback((to: string, text: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "chat-message",
        to,
        payload: { text },
      }));
    }
  }, []);

  const on = useCallback((type: string, listener: (msg: SignalMessage) => void) => {
    if (!listenersRef.current.has(type)) {
      listenersRef.current.set(type, new Set());
    }
    listenersRef.current.get(type)!.add(listener);

    return () => {
      listenersRef.current.get(type)?.delete(listener);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  return { connected, username, onlineUsers, error, register, send, sendChat, on };
}
