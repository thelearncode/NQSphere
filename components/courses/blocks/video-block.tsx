"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Check, Eye } from "lucide-react";
import type { VideoBlock } from "@/lib/courses/content";
import { addWatched, videoSource, watchedProgress } from "@/lib/courses/video";
import { isRequired } from "@/lib/courses/rules";
import type { Learner } from "../learner";
import { StepNote } from "./step-note";

// A YouTube or Vimeo video (docs/base-cursos.md, point 5). The player tells the time with messages (no script of theirs
// runs in our page); the video counts as watched when 90% of it has been played, not by jumping to the end. It is the
// browser who says so: good for training, not proof against cheating.

/** Seconds after the player loads without a single message before we let the learner say they watched it. */
const GIVE_UP_AFTER = 12000;

type PlayerMessage = {
  event?: string;
  info?: { currentTime?: number; duration?: number } | null;
  data?: { seconds?: number; duration?: number };
};

export function Video({ block, learner }: { block: VideoBlock; learner: Learner }) {
  const source = videoSource(block.url);
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [silent, setSilent] = useState(false);
  const [share, setShare] = useState(0);
  const required = isRequired(block);
  const done = learner.progress.done.includes(block.id);
  const watched = useEffectEvent(() => {
    if (!done) learner.markDone(block.id);
  });

  const provider = source?.provider;
  const origin = source?.origin;
  useEffect(() => {
    const iframe = frame.current;
    if (!loaded || !provider || !origin || !iframe) return;
    const seen = new Set<number>();
    let last: number | null = null;
    let duration = 0;
    let heard = false;
    const send = (message: object) => iframe.contentWindow?.postMessage(JSON.stringify(message), origin);
    const listen = () =>
      send(
        provider === "youtube"
          ? { event: "listening", id: block.id, channel: "widget" }
          : { method: "addEventListener", value: "timeupdate" },
      );
    const at = (time: number) => {
      addWatched(seen, last, time);
      last = time;
      const progress = watchedProgress(seen, duration);
      setShare(progress);
      if (progress >= 1) watched();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== iframe.contentWindow) return;
      let message: PlayerMessage;
      try {
        message = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!message) return;
      if (!heard) {
        heard = true;
        setSilent(false);
      }
      if (provider === "youtube") {
        if (typeof message.info?.duration === "number") duration = message.info.duration;
        if (typeof message.info?.currentTime === "number") at(message.info.currentTime);
      } else if (message.event === "ready") {
        listen();
      } else if (message.event === "timeupdate" && typeof message.data?.seconds === "number") {
        duration = message.data.duration ?? duration;
        at(message.data.seconds);
      }
    };
    window.addEventListener("message", onMessage);
    listen();
    const retry = window.setInterval(() => {
      if (!heard) listen();
    }, 1000);
    const giveUp = window.setTimeout(() => {
      if (!heard) setSilent(true);
    }, GIVE_UP_AFTER);
    return () => {
      // Also when Next hides the page (it keeps it): stop the video.
      send(provider === "youtube" ? { event: "command", func: "pauseVideo", args: [] } : { method: "pause" });
      window.removeEventListener("message", onMessage);
      window.clearInterval(retry);
      window.clearTimeout(giveUp);
    };
  }, [loaded, provider, origin, block.id]);

  if (!source) {
    return (
      <div className="rounded-xl border border-dashed border-nq-line2 p-4 text-sm text-nq-ink3">
        This video link is not from YouTube or Vimeo.
      </div>
    );
  }

  return (
    <figure>
      <div className="aspect-video overflow-hidden rounded-[14px] bg-black">
        <iframe
          ref={frame}
          src={source.embedUrl}
          title={block.caption || "Video"}
          onLoad={() => setLoaded(true)}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full border-0"
        />
      </div>
      {block.caption && <figcaption className="mt-2 text-[13px] text-nq-ink3">{block.caption}</figcaption>}
      {required && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <StepNote done={done} icon={done ? Check : Eye}>
            {done ? "Watched" : share > 0 ? `Watched ${Math.round(share * 100)}% of what is needed` : "Watch the video to continue"}
          </StepNote>
          {!done && silent && (
            <button type="button" onClick={() => learner.markDone(block.id)} className="text-[13px] text-[color:var(--course-acc)] underline underline-offset-2">
              The player can&apos;t tell us. I have watched it
            </button>
          )}
        </div>
      )}
    </figure>
  );
}
