import { CalendarClock } from "lucide-react";
import { formatDate, type DateFormat } from "@/lib/date-format";
import type { FollowCounts } from "@/lib/educator-log/rows";
import type { LogEntry } from "@/lib/educator-log/types";

const SHOWN = 2;

/**
 * On top of her file, above the sections (docs/base-notas-educadora.md; Opción, Claude 20/12/2026): a summary of what is
 * open about her ("5 situations · 4 notes · 2 to clarify · 3 to do open"; Irene, 20/12/2026) and the latest Situations
 * that are current, in blue. What can't wait; the rest is in the Follow-up section.
 */
export function SituationBanner({
  entries,
  today,
  format,
  zone,
  counts,
}: {
  entries: LogEntry[];
  today: string;
  format: DateFormat;
  zone: string;
  counts: FollowCounts;
}) {
  const current = entries.filter((e) => e.kind === "situation" && e.state === "current" && !e.archivedAt && (!e.untilOn || e.untilOn >= today));
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const parts = [
    counts.situations ? plural(counts.situations, "situation", "situations") : "",
    counts.notes ? plural(counts.notes, "note", "notes") : "",
    counts.toClarify ? `${counts.toClarify} to clarify with her` : "",
    counts.toConfirm ? `${counts.toConfirm} to confirm it is over` : "",
    counts.todoOpen ? `${counts.todoOpen} to do open${counts.late ? ` (${counts.late} urgent)` : ""}` : "",
  ].filter(Boolean);
  if (!current.length && !parts.length) return null;
  return (
    <div className="mb-4 space-y-2">
      {parts.length > 0 && (
        <p className="rounded-[14px] border border-nq-line bg-white px-4 py-2.5 text-[13px]">
          <b className="font-medium">Follow-up:</b> {parts.join(" · ")}
        </p>
      )}
      {current.slice(0, SHOWN).map((e) => (
        <div key={e.id} className="flex items-start gap-2.5 rounded-[14px] border border-[#B5D4F4] bg-nq-accbg px-4 py-3 text-[13px]">
          <CalendarClock className="mt-0.5 size-4 shrink-0 text-nq-acc" strokeWidth={1.75} />
          <div className="min-w-0">
            <p>
              <b className="font-medium">Situation: {e.title}</b>
              {e.body && <span className="ml-1">{e.body}</span>}
            </p>
            <p className="mt-0.5 text-xs text-nq-ink2">
              {e.createdByName} · {formatDate(e.happenedOn, format, zone)}
              {e.confidential ? " · Confidential: only you and the Service Admin see it" : ""}
            </p>
          </div>
        </div>
      ))}
      {current.length > SHOWN && <p className="px-1 text-xs text-nq-ink2">and {current.length - SHOWN} more current situations in Follow-up</p>}
    </div>
  );
}
