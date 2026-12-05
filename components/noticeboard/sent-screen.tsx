"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/app-shell/form-parts";
import { Pill } from "@/components/app-shell/page-parts";
import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Composer } from "@/components/noticeboard/composer";
import { formatDate, type DateFormat } from "@/lib/date-format";
import type { SentRow } from "@/lib/noticeboard/read";
import { STATUS_TEXT, type Writer } from "@/lib/noticeboard/types";

// Sent (docs/base-updates.md): what I wrote and, if I sign as the service, everything signed by the service. The common
// list (components/list/data-list.tsx). A row opens the update with who has read it.

function Bar({ n, of }: { n: number; of: number }) {
  const pct = of ? Math.round((n / of) * 100) : 0;
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-nq-page">
        <span className="block h-full rounded-full bg-nq-acc" style={{ width: `${pct}%` }} />
      </span>
      <span className="whitespace-nowrap text-xs text-nq-ink2">
        {n} of {of}
      </span>
    </span>
  );
}

const COLUMNS: ListColumn[] = [
  { key: "title", label: "Title" },
  { key: "to", label: "To" },
  { key: "from", label: "From" },
  { key: "status", label: "Status" },
  { key: "published", label: "Published", type: "date" },
  { key: "seen", label: "Seen", type: "number" },
  { key: "confirmed", label: "Confirmed", type: "number" },
];

export function SentScreen({
  rows,
  writer,
  dates,
}: {
  rows: SentRow[];
  writer: Writer;
  dates: { dateFormat: DateFormat; timeZone: string; today: string };
}) {
  const router = useRouter();
  const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const day = (iso: string) => formatDate(iso, dates.dateFormat, dates.timeZone);
  const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: dates.timeZone }).format(new Date(iso));

  const list: ListRow[] = rows.map((r) => {
    const s = STATUS_TEXT[r.status];
    const from = r.asService ? `${writer.serviceName} (${r.authorName})` : r.authorName;
    return {
      id: r.id,
      onClick: () => router.push(`/noticeboard/${r.id}`),
      cells: {
        title: { value: r.title, show: <span className="font-medium">{r.title}</span> },
        to: { value: r.audienceLabel || "—" },
        from: { value: from },
        status: { value: s.label, show: <Pill tone={s.tone}>{s.label}</Pill> },
        published: r.publishedAt
          ? { value: dayKey(r.publishedAt), show: day(r.publishedAt), text: day(r.publishedAt) }
          : { value: null, show: <span className="text-nq-ink3">—</span> },
        seen: r.stats
          ? { value: r.stats.seen, show: <Bar n={r.stats.seen} of={r.stats.reach} />, text: `${r.stats.seen} of ${r.stats.reach}` }
          : { value: null, show: <span className="text-nq-ink3">—</span> },
        confirmed:
          r.stats && r.confirm
            ? {
                value: r.stats.confirmed,
                show: <Bar n={r.stats.confirmed} of={r.stats.reach} />,
                text: `${r.stats.confirmed} of ${r.stats.reach}`,
              }
            : { value: null, show: <span className="text-nq-ink3">—</span> },
      },
    };
  });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3 pr-28">
        <h1 className="text-2xl font-medium">Noticeboard</h1>
        <SegmentedLinks
          options={[
            { href: "/noticeboard", label: "Board" },
            { href: "/noticeboard/sent", label: "Sent" },
          ]}
        />
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList
        id="sent"
        columns={COLUMNS}
        rows={list}
        empty="You have not written any update yet."
        noun={["update", "updates"]}
        actions={
          <Button onClick={() => setWriting(true)}>
            <Plus strokeWidth={2} /> New update
          </Button>
        }
      />
      <Composer
        open={writing}
        onClose={() => setWriting(false)}
        onDone={(m) => {
          setWriting(false);
          setNotice(m);
        }}
        writer={writer}
        today={dates.today}
        post={null}
        audience={[]}
      />
    </>
  );
}
