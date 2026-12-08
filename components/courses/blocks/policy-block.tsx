"use client";

import { useState } from "react";
import { ChevronRight, ScrollText } from "lucide-react";
import { Modal } from "@/components/app-shell/modal";
import { PolicyDates, PolicyText } from "@/components/policies/policy-text";
import type { PolicyBlock, PolicyLinks } from "@/lib/courses/content";
import { readCoursePolicy, type CoursePolicy } from "@/lib/courses/policy-view";

/** The card that opens a policy of the service in a window over the course, which stays where it was. */
export function PolicyCard({ block, policies }: { block: PolicyBlock; policies: PolicyLinks }) {
  const [open, setOpen] = useState(false);
  const [policy, setPolicy] = useState<CoursePolicy | null>(null);
  const label = policies[block.policyId];
  if (!label) {
    return (
      <p className="rounded-xl border border-nq-line px-4 py-3 text-[13px] text-nq-ink3">
        {block.topic ? `Policy about “${block.topic}”: ask your service for it.` : "This policy is not available."}
      </p>
    );
  }

  async function show() {
    setPolicy(null);
    setOpen(true);
    setPolicy(await readCoursePolicy(block.policyId).catch(() => ({ error: "Could not open the policy. Try again." })));
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="flex w-full items-center gap-3 rounded-xl border border-nq-line bg-white px-4 py-3 text-left hover:bg-nq-hover"
      >
        <ScrollText className="size-5 shrink-0 text-nq-ink3" strokeWidth={1.75} />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] uppercase tracking-wide text-nq-ink3">Policy</span>
          <span className="block font-medium">{label}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-nq-ink3" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={label} reading>
        <div className="max-h-[70vh] overflow-y-auto text-left">
          {!policy ? (
            <p className="text-[13px] text-nq-ink3">Opening...</p>
          ) : "error" in policy ? (
            <p className="text-[13px] text-nq-bad">{policy.error}</p>
          ) : (
            <>
              <p className="mb-4 text-xs text-nq-ink3">In force since {policy.since}</p>
              <PolicyText parts={policy.parts} />
              {policy.dates && <PolicyDates {...policy.dates} />}
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
