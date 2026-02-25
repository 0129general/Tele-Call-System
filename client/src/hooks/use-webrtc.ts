import { useCallback, useEffect, useRef, useState } from "react";
import type { SignalMessage } from "@shared/schema";

interface UseWebRTCOptions {
  onSend: (message: SignalMessage) => void;
  onMessage: (type: string, listener: (msg: SignalMessage) => void) => () => void;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTC({ onSend, onMessage }: UseWebRTCOptions) {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isSpeakerOff, setIsSpeakerOff] = useState(false);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const callerReadyResolveRef = useRef<(() => void) | null>(null);

  const cleanup = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setIsMuted(false);
    setIsVideoOff(false);
    setIsSpeakerOff(false);
    pendingCandidatesRef.current = [];
    pendingOfferRef.current = null;
    callerReadyResolveRef.current = null;
  }, []);

  const createPeerConnection = useCallback((targetUser: string) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    const remote = new MediaStream();
    remoteStreamRef.current = remote;
    setRemoteStream(remote);

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => {
        remote.addTrack(track);
      });
      setRemoteStream(new MediaStream(remote.getTracks()));
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        onSend({
          type: "webrtc-ice-candidate",
          to: targetUser,
          payload: event.candidate.toJSON(),
        });
      }
    };

    return pc;
  }, [onSend]);

  const prepareCaller = useCallback(async (targetUser: string, callType: "audio" | "video") => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      localStreamRef.current = stream;
      setLocalStream(stream);

      createPeerConnection(targetUser);
      const pc = pcRef.current!;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    } catch (err) {
      console.error("Failed to prepare caller:", err);
      cleanup();
    }
  }, [createPeerConnection, cleanup]);

  const sendOffer = useCallback(async (targetUser: string) => {
    if (!pcRef.current) return;
    try {
      const offer = await pcRef.current.createOffer();
      await pcRef.current.setLocalDescription(offer);

      onSend({
        type: "webrtc-offer",
        to: targetUser,
        payload: offer,
      });
    } catch (err) {
      console.error("Failed to send offer:", err);
    }
  }, [onSend]);

  const answerCall = useCallback(async (targetUser: string, callType: "audio" | "video") => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      localStreamRef.current = stream;
      setLocalStream(stream);

      const pc = createPeerConnection(targetUser);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      if (pendingOfferRef.current) {
        await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current));
        pendingOfferRef.current = null;

        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
        pendingCandidatesRef.current = [];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        onSend({
          type: "webrtc-answer",
          to: targetUser,
          payload: answer,
        });
      }
    } catch (err) {
      console.error("Failed to answer call:", err);
      cleanup();
    }
  }, [createPeerConnection, cleanup, onSend]);

  const toggleMute = useCallback(() => {
    const audioTrack = localStreamRef.current?.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
    }
  }, []);

  const toggleVideo = useCallback(() => {
    const videoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsVideoOff(!videoTrack.enabled);
    }
  }, []);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOff((prev) => !prev);
  }, []);

  useEffect(() => {
    const unsubOffer = onMessage("webrtc-offer", async (msg) => {
      if (!msg.from) return;

      if (!pcRef.current) {
        pendingOfferRef.current = msg.payload;
        return;
      }

      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.payload));

        for (const candidate of pendingCandidatesRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
        pendingCandidatesRef.current = [];

        const answer = await pcRef.current.createAnswer();
        await pcRef.current.setLocalDescription(answer);

        onSend({
          type: "webrtc-answer",
          to: msg.from,
          payload: answer,
        });
      } catch (err) {
        console.error("Error handling offer:", err);
      }
    });

    const unsubAnswer = onMessage("webrtc-answer", async (msg) => {
      if (!pcRef.current) return;
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.payload));

        for (const candidate of pendingCandidatesRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
        pendingCandidatesRef.current = [];
      } catch (err) {
        console.error("Error handling answer:", err);
      }
    });

    const unsubIce = onMessage("webrtc-ice-candidate", async (msg) => {
      try {
        if (pcRef.current && pcRef.current.remoteDescription) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.payload));
        } else {
          pendingCandidatesRef.current.push(msg.payload);
        }
      } catch (err) {
        console.error("Error adding ICE candidate:", err);
      }
    });

    return () => {
      unsubOffer();
      unsubAnswer();
      unsubIce();
    };
  }, [onMessage, onSend]);

  return {
    localStream,
    remoteStream,
    isMuted,
    isVideoOff,
    isSpeakerOff,
    prepareCaller,
    sendOffer,
    answerCall,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    cleanup,
  };
}
