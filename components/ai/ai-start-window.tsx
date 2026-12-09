"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/app-shell/modal";
import { FormError } from "@/components/app-shell/form-parts";
import { AiButton } from "@/components/ai/ai-button";
import { AI_MAX_SECONDS, audText, type AiDepth } from "@/lib/ai/depth";

// The window before using the AI, for every feature (docs/base-ai-credit.md): which of the two, the most each can
// cost and the credit of the person. Nothing is spent until they say so.

export type AiOption = { key: AiDepth; label: string; about: string; maxCents: number | null };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * While the AI works. It does not say how far it is, so the bar is the time gone out of the most it can take; it usually
 * ends before the bar is full.
 */
function AiProgress() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.min(AI_MAX_SECONDS, Math.round((Date.now() - started) / 1000))), 1000);
    // Closing or reloading the tab asks first.
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", stay);
    };
  }, []);

  return (
    <div className="space-y-1.5">
      <p className="flex justify-between gap-2 text-[13px] text-nq-ink2">
        <span>Reading and searching. Keep this page open.</span>
        <span className="whitespace-nowrap tabular-nums">
          {clock(seconds)} of up to {clock(AI_MAX_SECONDS)}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Time gone"
        aria-valuemin={0}
        aria-valuemax={AI_MAX_SECONDS}
        aria-valuenow={seconds}
        className="h-2 overflow-hidden rounded-full bg-[#F0ECFA]"
      >
        <div
          className="h-full animate-pulse rounded-full bg-[#8F79CF] transition-[width] duration-1000 ease-linear"
          style={{ width: `${Math.max(2, (seconds / AI_MAX_SECONDS) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function AiStartWindow({
  open,
  onClose,
  title,
  options,
  balanceCents,
  onRun,
  pending,
  error,
  problem,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  options: AiOption[];
  balanceCents: number | null;
  onRun: (depth: AiDepth) => void;
  pending: boolean;
  error: string | null;
  /** Why it can't be started now. */
  problem?: string | null;
  /** What the feature says and asks before running. */
  children?: React.ReactNode;
}) {
  const [depth, setDepth] = useState<AiDepth>("standard");
  const chosen = options.find((o) => o.key === depth);
  const short = balanceCents !== null && chosen?.maxCents != null && balanceCents < chosen.maxCents;

  return (
    <Modal open={open} onClose={onClose} title={title} locked={pending}>
      <div className="space-y-3 text-sm">
        {children}
        <div className="space-y-2">
          {options.map((o) => (
            <label
              key={o.key}
              className={`flex cursor-pointer gap-2.5 rounded-lg border px-3 py-2 ${depth === o.key ? "border-[#8F79CF] bg-[#F0ECFA]" : "border-nq-line2"}`}
            >
              <input type="radio" name="ai-depth" className="mt-1" checked={depth === o.key} disabled={pending} onChange={() => setDepth(o.key)} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap justify-between gap-2 font-medium">
                  {o.label}
                  {o.maxCents != null && <span className="font-normal text-nq-ink2">up to {audText(o.maxCents)}</span>}
                </span>
                <span className="block text-[13px] text-nq-ink3">{o.about}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-[13px] text-nq-ink2">
          {balanceCents === null ? "Your AI credit could not be read." : `Your AI credit: ${audText(balanceCents)}.`} You pay what is
          really used, never more than the amount shown.
        </p>
        {short && <p className="text-[13px] text-nq-warn">You don&apos;t have enough AI credit for this one.</p>}
        <FormError message={error ?? problem ?? null} />
        {pending ? (
          <AiProgress />
        ) : (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <AiButton disabled={short || Boolean(problem) || chosen?.maxCents == null} onClick={() => onRun(depth)}>
              Start
            </AiButton>
          </div>
        )}
      </div>
    </Modal>
  );
}
