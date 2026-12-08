import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** The small label under a step: what is missing (orange), or done (green). */
export function StepNote({ done, icon: Icon, children }: { done: boolean; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs",
        done ? "bg-nq-okbg text-nq-ok" : "bg-nq-warnbg text-nq-warn",
      )}
    >
      <Icon className="size-3.5" strokeWidth={2} />
      {children}
    </span>
  );
}
