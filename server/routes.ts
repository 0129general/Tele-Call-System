import type { Express } from "express";
import { type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import type { SignalMessage, OnlineUser } from "@shared/schema";
import { log } from "./index";

interface ConnectedClient {
  ws: WebSocket;
  username: string;
  inCall: boolean;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const clients = new Map<string, ConnectedClient>();

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  function broadcastUserList() {
    const userList: OnlineUser[] = Array.from(clients.values()).map((c) => ({
      username: c.username,
      inCall: c.inCall,
    }));

    const message: SignalMessage = {
      type: "user-list",
      payload: userList,
    };

    const msgStr = JSON.stringify(message);
    clients.forEach((client) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(msgStr);
      }
    });
  }

  function sendTo(username: string, message: SignalMessage) {
    const client = clients.get(username);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(message));
    }
  }

  wss.on("connection", (ws) => {
    let currentUsername: string | null = null;

    ws.on("message", (data) => {
      try {
        const message: SignalMessage = JSON.parse(data.toString());

        switch (message.type) {
          case "register": {
            const username = message.payload?.username;
            if (!username || typeof username !== "string") {
              ws.send(JSON.stringify({ type: "error", payload: "Invalid username" }));
              return;
            }

            if (clients.has(username)) {
              ws.send(JSON.stringify({ type: "error", payload: "Username already taken" }));
              return;
            }

            currentUsername = username;
            clients.set(username, { ws, username, inCall: false });
            log(`User registered: ${username}`, "ws");

            ws.send(JSON.stringify({ type: "register", payload: { success: true, username } }));
            broadcastUserList();
            break;
          }

          case "chat-message": {
            if (!currentUsername || !message.to) return;
            const target = clients.get(message.to);
            const msgPayload = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
              from: currentUsername,
              to: message.to,
              text: message.payload?.text || "",
              timestamp: Date.now(),
              delivered: !!target,
              read: false,
            };

            sendTo(message.to, {
              type: "chat-message",
              from: currentUsername,
              payload: msgPayload,
            });

            ws.send(JSON.stringify({
              type: "chat-message",
              from: currentUsername,
              to: message.to,
              payload: { ...msgPayload, isSelf: true },
            }));
            break;
          }

          case "call-offer": {
            if (!currentUsername || !message.to) return;
            const target = clients.get(message.to);
            if (!target || target.inCall) {
              sendTo(currentUsername, {
                type: "call-reject",
                from: message.to,
                payload: { reason: target?.inCall ? "User is busy" : "User not found" },
              });
              return;
            }

            const caller = clients.get(currentUsername);
            if (caller) caller.inCall = true;
            target.inCall = true;

            sendTo(message.to, {
              type: "call-offer",
              from: currentUsername,
              payload: message.payload,
            });

            broadcastUserList();
            break;
          }

          case "call-answer": {
            if (!currentUsername || !message.to) return;
            sendTo(message.to, {
              type: "call-answer",
              from: currentUsername,
              payload: message.payload,
            });
            break;
          }

          case "call-reject": {
            if (!currentUsername || !message.to) return;
            const rejecter = clients.get(currentUsername);
            const callerClient = clients.get(message.to);
            if (rejecter) rejecter.inCall = false;
            if (callerClient) callerClient.inCall = false;

            sendTo(message.to, {
              type: "call-reject",
              from: currentUsername,
              payload: message.payload,
            });

            broadcastUserList();
            break;
          }

          case "call-end": {
            if (!currentUsername || !message.to) return;
            const ender = clients.get(currentUsername);
            const other = clients.get(message.to);
            if (ender) ender.inCall = false;
            if (other) other.inCall = false;

            sendTo(message.to, {
              type: "call-end",
              from: currentUsername,
            });

            broadcastUserList();
            break;
          }

          case "webrtc-offer":
          case "webrtc-answer":
          case "webrtc-ice-candidate": {
            if (!currentUsername || !message.to) return;
            sendTo(message.to, {
              type: message.type,
              from: currentUsername,
              payload: message.payload,
            });
            break;
          }
        }
      } catch (err) {
        log(`WebSocket error: ${err}`, "ws");
      }
    });

    ws.on("close", () => {
      if (currentUsername) {
        const client = clients.get(currentUsername);
        if (client?.inCall) {
          clients.forEach((c) => {
            if (c.inCall && c.username !== currentUsername) {
              c.inCall = false;
              sendTo(c.username, {
                type: "call-end",
                from: currentUsername!,
              });
            }
          });
        }

        clients.delete(currentUsername);
        log(`User disconnected: ${currentUsername}`, "ws");
        broadcastUserList();
      }
    });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  return httpServer;
}
