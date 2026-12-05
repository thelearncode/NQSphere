"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadToFolder } from "@/lib/files/upload";
import { sendMessage } from "@/lib/chat/actions";

// A voice message (docs/base-chat.md, point 6): hold nothing, press Record, then Send or Cancel. It goes as its own
// message with one audio file, through the common upload (lib/files/upload.ts). At most 3 minutes.

const MAX_SECONDS = 180;

export function VoiceButton({ conversationId, folder, onError }: { conversationId: string; folder: string; onError: (m: string | null) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "sending">("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const send = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  // At 3 minutes it stops and sends.
  useEffect(() => {
    if (seconds >= MAX_SECONDS && recorder.current?.state === "recording") {
      send.current = true;
      recorder.current.stop();
    }
  }, [seconds]);

  if (typeof window !== "undefined" && typeof window.MediaRecorder === "undefined") return null;

  async function start() {
    onError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      send.current = false;
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timer.current) clearInterval(timer.current);
        if (send.current) void finish(rec.mimeType);
        else setState("idle");
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
      setState("recording");
      timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      onError("The microphone could not be used. Check that the browser may use it.");
    }
  }

  function stop(andSend: boolean) {
    send.current = andSend;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function finish(mimeType: string) {
    setState("sending");
    // The bucket knows the type without its codecs ("audio/webm", not "audio/webm;codecs=opus").
    const type = (mimeType || "audio/webm").split(";")[0];
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("mpeg") ? "mp3" : "webm";
    const file = new File(chunks.current, `voice-message.${ext}`, { type });
    const up = await uploadToFolder(folder, file);
    if ("error" in up) {
      onError(up.error);
      setState("idle");
      return;
    }
    const r = await sendMessage({ conversationId, body: "", files: [up], mentions: [] });
    if (r.error !== undefined) onError(r.error);
    setState("idle");
  }

  if (state === "recording") {
    const mm = Math.floor(seconds / 60);
    const ss = String(seconds % 60).padStart(2, "0");
    return (
      <span className="inline-flex items-center gap-2 rounded-lg bg-nq-badbg px-2 py-1 text-[13px] text-nq-bad">
        <span className="size-2 animate-pulse rounded-full bg-nq-bad" />
        Recording {mm}:{ss}
        <button type="button" onClick={() => stop(false)} aria-label="Cancel the recording" className="rounded p-0.5 hover:bg-white/60">
          <X className="size-4" strokeWidth={2} />
        </button>
        <button type="button" onClick={() => stop(true)} aria-label="Send the voice message" className="rounded p-0.5 hover:bg-white/60">
          <Send className="size-4" strokeWidth={2} />
        </button>
      </span>
    );
  }

  return (
    <Button type="button" variant="outline" size="sm" disabled={state === "sending"} onClick={start}>
      <Mic strokeWidth={1.75} /> {state === "sending" ? "Sending..." : "Voice"}
    </Button>
  );
}
