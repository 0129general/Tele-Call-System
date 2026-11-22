# Contra portfolio entry: WebRTC Chat & Calls

Everything below maps to the fields in the "Work details" form and the content editor.
Text inside `[brackets]` is the only thing you need to personalise.

---

## 1. Title

```
WebRTC Chat & Calls: Real-Time Messaging and Video Calling App
```

Alternatives:
- `Telegram-Style Chat App with Audio & Video Calls (React, Node.js, WebRTC)`
- `Real-Time Chat & Video Calling Web App`

## 2. Cover

Upload `images/01-cover-1600x1200.png` (4:3, which matches the cover box in the form).

## 3. Verify this work

Skip it. It is for paid work or invoices from Contra.

## 4. Summary (optional field)

```
A Telegram-style web app for real-time chat with built-in peer-to-peer audio and video calls: live presence, delivery ticks, a ring / accept / decline call flow, in-call controls and a responsive mobile layout. Built with React, TypeScript, Node.js WebSockets and WebRTC.
```

271 characters. The field also asks for your contribution, and the project files cannot tell me what yours was.
Add one sentence after the summary, and use only the one that is true:
- `I built the front end, the WebSocket signaling server and the WebRTC call flow.`
- `I worked on [the chat UI / the call flow / the mobile layout].` (fill in the brackets)
- `I extended an existing prototype with chat, a Telegram-style UI and the call flow.`

## 5. Skills (0/3)

I cannot see Contra's dropdown, so pick the closest match to each:
1. Full-Stack Development
2. Front-End Development
3. Back-End Development

Alternates: Web Development, React Development, UI Design.

## 6. Tools (0/3)

1. React
2. TypeScript
3. Node.js

Alternates: Tailwind CSS, Express, Vite, Replit.

## 7. Industry (0/1)

Technology (software). Alternate: Telecommunications.

## 8. Completed work link

Use whichever works for a stranger, a live demo is best:
- The live Replit deployment URL (the app was published from Replit). Reviewers can open it in two tabs and call themselves.
- Or the GitHub repo: `https://github.com/0129general/Tele-Call-System` (make sure it is public).

## 9. Collaborators

Leave empty if you worked alone. If anyone else worked on the project with you (for example the Replit account that created it), add them here.

## 10. "I confirm this is my original work"

Tick it only if it is accurate for you. If part of the project came from a teammate, a client or AI-assisted tooling, say so in one line in the description and list collaborators above.

---

## 11. Content editor (paste in this order)

In the editor, paste each text block as-is, and type `/` to insert an image where it says "IMAGE".
Plain-text headings are used on purpose so nothing breaks when pasted; use `/` to turn them into heading blocks if you like.

### Text block A

```
WebRTC Chat & Calls is a real-time messenger with built-in audio and video calling, inspired by Telegram's look and feel. Join with a display name, see who is online, chat instantly and start a call from the conversation header. No sign-up and nothing to install.
```

Optional, only if your live link works:

```
Try it: open the live demo in two browser tabs, join with two different names and call yourself.
```

### IMAGE: `images/02-chat.png`
Caption: `Two-panel chat with live presence, delivery ticks and one-click call buttons.`

### Text block B

```
What it does

• Instant join: pick a display name and you are online. The server keeps names unique.
• Live presence: every user's online or in-a-call status updates in real time.
• Real-time chat: one-to-one messages over WebSockets with timestamps, delivery ticks, message previews, latest-first ordering and search.
• Audio and video calls: start either from the chat header. The caller sees a ringing screen; the other person gets an incoming-call prompt with Accept and Decline.
• In-call controls: mute, speaker, camera on/off, hang up, a live timer and a picture-in-picture self view.
• Responsive: two panels on desktop; on phones the list and chat swap with a back button and calls go full screen.
```

### IMAGES (in this order)
| File | Caption |
|---|---|
| `images/03-join-and-presence.png` | `Join with just a name and see everyone who is online.` |
| `images/04-call-flow.png` | `The full call flow: ringing, incoming call, live call.` |
| `images/05-video-call.png` | `Video call with a picture-in-picture self view and call controls.` |
| `images/06-mobile-responsive.png` | `The same app on a phone: conversation list, chat and video call.` |

### Text block C

```
How it works

A Node.js and Express server hosts a WebSocket signaling endpoint. It tracks connected users in memory, broadcasts who is online, relays chat messages and routes call events (offer, answer, reject, end). When a call starts, the two browsers exchange WebRTC session descriptions and ICE candidates through that server, then connect directly using public STUN servers. Audio and video travel peer-to-peer, encrypted by WebRTC, and never pass through the server.
```

### IMAGE: `images/07-architecture.png`
Caption: `Signaling goes through the server; audio and video go peer-to-peer.`

### Text block D

```
Engineering details

• Typed signaling protocol shared by the client and the server (TypeScript and a Zod enum), so message types cannot drift apart.
• Race-safe call setup: offers and ICE candidates that arrive before the other side is ready are queued, then applied in order.
• Busy handling: the server rejects a call to a user who is already in one.
• Clean teardown: if someone drops mid-call, the other side is notified and returned to the chat.
• Call logic isolated in two React hooks, useSignaling (WebSocket, chat, presence) and useWebRTC (peer connection, media, mute, camera, speaker).

Tech stack

React 18, TypeScript, Vite, Tailwind CSS, framer-motion, Node.js, Express, ws (WebSocket), WebRTC, Zod. Built and deployed on Replit.

What I would add next

Persistent history and accounts, a TURN server for restrictive networks, typing indicators and read receipts, file attachments and group calls.

Screenshots show demo users; the video feed is an illustrated stand-in for a camera.
```

---

## Files in this folder

- `images/` 7 portfolio-ready images, each under 700 KB (cover is 1600x1200, the rest 1600x900).
- `raw-screenshots/` the same app screens without frames or captions (desktop 2560x1440, mobile 1170x2532), in case you want to re-crop or use them in a README.

How these were made: the app was run locally and driven by two real browser sessions plus a few scripted "teammates" to get real chat, ringing, incoming-call, audio-call and video-call states. All names are fictional, chat timestamps were set to a mid-morning conversation, and the video feed is an illustrated stand-in because the capture ran without a camera.

## Checklist

1. Upload the cover (`01-cover-1600x1200.png`).
2. Fill Title, Summary (with your role), Skills, Tools, Industry and the link.
3. Paste text blocks A to D and insert the images in the order above.
4. Decide on the "original work" checkbox and Collaborators (see sections 9 and 10).
5. Publish.
