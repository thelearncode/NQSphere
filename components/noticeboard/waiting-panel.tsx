import Link from "next/link";
import { CircleAlert, FilePen, Inbox } from "lucide-react";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { CONFIRM_TEXT, STATUS_TEXT, type Confirm, type PostStatus } from "@/lib/noticeboard/types";

// The column on the right of the Board, "Waiting for you" (docs/base-updates.md): what she has to confirm, the updates
// waiting for her approval, and her own updates that are not published yet.

export function WaitingPanel({
  toConfirm,
  approvals,
  mine,
  dates,
}: {
  toConfirm: { id: string; title: string; confirm: Confirm; confirmBy: string | null }[];
  approvals: number;
  mine: { id: string; title: string; status: PostStatus }[];
  dates: { dateFormat: DateFormat; timeZone: string; today: string };
}) {
  const nothing = !toConfirm.length && !approvals && !mine.length;
  return (
    <div>
      <SectionLabel label="Waiting for you" />
      <Panel className="space-y-1 px-2 py-2">
        {nothing && <p className="px-3 py-2 text-[13px] text-nq-ink3">Nothing is waiting for you.</p>}
        {toConfirm.map((t) => {
          const late = Boolean(t.confirmBy && t.confirmBy < dates.today);
          return (
            <Link key={t.id} href={`/noticeboard/${t.id}`} className="flex items-start gap-2.5 rounded-lg px-3 py-2 hover:bg-nq-page">
              <CircleAlert className={late ? "mt-0.5 size-4 shrink-0 text-nq-bad" : "mt-0.5 size-4 shrink-0 text-nq-warn"} strokeWidth={1.75} />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{t.title}</span>
                <span className="block text-xs text-nq-ink3">
                  {CONFIRM_TEXT[t.confirm].todo}
                  {t.confirmBy && ` · ${late ? "was due" : "by"} ${formatDate(t.confirmBy, dates.dateFormat, dates.timeZone)}`}
                </span>
              </span>
            </Link>
          );
        })}
        {approvals > 0 && (
          <Link href="/approvals" className="flex items-start gap-2.5 rounded-lg px-3 py-2 hover:bg-nq-page">
            <Inbox className="mt-0.5 size-4 shrink-0 text-nq-acc" strokeWidth={1.75} />
            <span className="text-[13px]">
              <span className="font-medium">
                {approvals} update{approvals === 1 ? "" : "s"} to approve
              </span>
              <span className="block text-xs text-nq-ink3">In Approvals</span>
            </span>
          </Link>
        )}
        {mine.map((m) => (
          <Link key={m.id} href={`/noticeboard/${m.id}`} className="flex items-start gap-2.5 rounded-lg px-3 py-2 hover:bg-nq-page">
            <FilePen className="mt-0.5 size-4 shrink-0 text-nq-ink3" strokeWidth={1.75} />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-medium">{m.title}</span>
              <span className="mt-0.5 block">
                <Pill tone={STATUS_TEXT[m.status].tone}>{STATUS_TEXT[m.status].label}</Pill>
              </span>
            </span>
          </Link>
        ))}
      </Panel>
    </div>
  );
}
