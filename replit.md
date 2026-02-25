# WebRTC Chat & Calls

## Overview
A Telegram-style chat and calling application built with React, Node.js, TypeScript, and WebRTC. Features a dark-themed two-panel layout with a conversation sidebar and chat panel. Users can send real-time messages and initiate audio/video calls directly from the chat header.

## Architecture
- **Frontend**: React + TypeScript with Tailwind CSS, framer-motion animations
- **Backend**: Express server with WebSocket signaling server
- **Real-time**: WebSocket for chat messaging + call signaling, WebRTC for peer-to-peer media
- **Storage**: In-memory only (no database - purely real-time application)

## Key Files
- `shared/schema.ts` - Shared types for signaling messages, chat messages, and call state
- `server/routes.ts` - WebSocket signaling server (user registration, chat relay, call routing, ICE relay)
- `client/src/pages/lobby.tsx` - Main page with login screen, chat layout, and call management
- `client/src/components/chat-sidebar.tsx` - Left sidebar with conversation list, search, avatars
- `client/src/components/chat-panel.tsx` - Right panel with chat header (call buttons), messages, input
- `client/src/components/call-screen.tsx` - Telegram-style call UI (audio and video)
- `client/src/components/incoming-call-modal.tsx` - Incoming call notification modal
- `client/src/hooks/use-signaling.ts` - WebSocket connection, chat, and message handling hook
- `client/src/hooks/use-webrtc.ts` - WebRTC peer connection management hook

## How It Works
1. User enters display name and connects via WebSocket
2. Server broadcasts online user list to all connected clients
3. Left sidebar shows conversations with online status indicators
4. User clicks a contact to open chat, sends messages in real time
5. Audio/Video call buttons in chat header initiate calls via WebRTC
6. Call screen shows Telegram-style dark UI with controls
7. Responsive: mobile view toggles between sidebar and chat panel

## Running
- `npm run dev` starts the Express + Vite dev server on port 5000
- WebSocket endpoint at `/ws`
