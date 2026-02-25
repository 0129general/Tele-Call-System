# WebRTC Calls - Audio & Video Calling

## Overview
A Telegram-style audio and video call system built with React, Node.js, TypeScript, and WebRTC. Users enter a display name, see online users, and can initiate audio or video calls with real-time peer-to-peer communication.

## Architecture
- **Frontend**: React + TypeScript with Tailwind CSS and shadcn/ui components
- **Backend**: Express server with WebSocket signaling server
- **Real-time**: WebSocket for signaling, WebRTC for peer-to-peer media
- **Storage**: In-memory only (no database - purely real-time application)

## Key Files
- `shared/schema.ts` - Shared types for signaling messages and call state
- `server/routes.ts` - WebSocket signaling server (user registration, call routing, ICE relay)
- `client/src/pages/lobby.tsx` - Main page with login, user list, and call management
- `client/src/components/call-screen.tsx` - Telegram-style call UI (audio and video)
- `client/src/components/incoming-call-modal.tsx` - Incoming call notification modal
- `client/src/hooks/use-signaling.ts` - WebSocket connection and message handling hook
- `client/src/hooks/use-webrtc.ts` - WebRTC peer connection management hook

## How It Works
1. User enters display name and connects via WebSocket
2. Server broadcasts online user list to all connected clients
3. User clicks phone/video icon next to another user's name
4. WebSocket relays signaling messages (offer, answer, ICE candidates)
5. WebRTC establishes direct peer-to-peer media connection
6. Call screen shows Telegram-style dark UI with controls

## Running
- `npm run dev` starts the Express + Vite dev server on port 5000
- WebSocket endpoint at `/ws`
