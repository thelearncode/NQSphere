import Link from "next/link";
import { ArrowRight, Settings2, UsersRound } from "lucide-react";
import { MODE_LABEL, modeHref } from "@/lib/auth/modes";
import { getOtherModeWaiting } from "@/lib/todo/engine";

/**
 * Under To do, for a person who is both Coordinator and Service Admin: how many things wait in the OTHER mode, so nothing
 * gets lost when they work in one (mockup nqsphere-modes.html). Nothing when there is nothing there.
 */
export async function OtherModeLine() {
  const { count, mode } = await getOtherModeWaiting();
  if (!mode || count === 0) return null;
  const Icon = mode === "SERVICE_ADMIN" ? Settings2 : UsersRound;
  return (
    <Link
      href={modeHref(mode, "/todo")}
      className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-dashed border-nq-line2 px-3.5 py-2.5 text-[13px] text-nq-ink2 hover:border-nq-acc hover:text-nq-ink"
    >
      <Icon className="size-[18px] text-nq-acc" strokeWidth={1.75} />
      <span>
        <b className="font-medium text-nq-ink">{count} more</b> in {MODE_LABEL[mode]} mode
      </span>
      <span className="ml-auto inline-flex items-center gap-1 text-nq-acc">
        Open <ArrowRight className="size-3.5" strokeWidth={1.75} />
      </span>
    </Link>
  );
}
