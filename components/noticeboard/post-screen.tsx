"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { BackLink, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { PostCard, type CardDates } from "@/components/noticeboard/post-card";
import { Composer } from "@/components/noticeboard/composer";
import { decideApproval } from "@/app/(app)/approvals/actions";
import { audienceOf, deletePost, markSeen, withdrawPost } from "@/lib/noticeboard/actions";
import type { ReaderRow } from "@/lib/noticeboard/read";
import { formatDate } from "@/lib/date-format";
import { STATUS_TEXT, type AudiencePick, type PostView, type Writer } from "@/lib/noticeboard/types";
import type { ApprovalDecision } from "@/lib/approvals/kinds";

// One update on its own page (docs/base-updates.md): for who reads it, the update; for who wrote it, also who has
// seen and confirmed it ("Quién lo ha leído"); for who approves, the update and the panel to decide (Review in
// Approvals opens this page: lib/approvals/kinds.ts, decidesOnRecord).

const READER_COLUMNS: ListColumn[] = [
  { key: "name", label: "Person" },
  { key: "roles", label: "Role" },
  { key: "seen", label: "Seen", type: "date" },
  { key: "confirmed", label: "Confirmed", type: "date" },
];

function Readers({ readers, post, dates }: { readers: ReaderRow[]; post: PostView; dates: CardDates }) {
  const day = (iso: string) => formatDate(iso, dates.dateFormat, dates.timeZone);
  const key = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: dates.timeZone }).format(new Date(iso));
  const columns = post.confirm ? READER_COLUMNS : READER_COLUMNS.filter((c) => c.key !== "confirmed");
  const no = { value: null, show: <span className="text-nq-ink3">No</span>, text: "No" };
  const rows: ListRow[] = readers.map((r) => ({
    id: r.id,
    cells: {
      name: { value: r.name, show: <span className="font-medium">{r.name}</span> },
      roles: { value: r.roles ? r.roles.split(", ") : [], show: r.roles },
      seen: r.seenAt ? { value: key(r.seenAt), show: day(r.seenAt), text: day(r.seenAt) } : no,
      confirmed: r.confirmedAt
        ? { value: key(r.confirmedAt), show: <span className="text-nq-ok">{day(r.confirmedAt)}</span>, text: day(r.confirmedAt) }
        : no,
    },
  }));
  const s = post.stats;
  return (
    <div>
      <SectionLabel
        label="Who it reaches"
        note={s ? `Seen by ${s.seen} of ${s.reach}${post.confirm ? ` · Confirmed by ${s.confirmed} of ${s.reach}` : ""}` : undefined}
      />
      <DataList
        id="readers"
        columns={columns}
        rows={rows}
        empty="It does not reach anybody today."
        noun={["person", "people"]}
        output={{ title: `Who has read "${post.title}"`, fileName: "noticeboard-readers" }}
      />
    </div>
  );
}

function DecidePanel({ requestId, onDone }: { requestId: string; onDone: (m: string) => void }) {
  const [comment, setComment] = useState("");
  const { pending, error, run } = useAction();
  const decide = (d: ApprovalDecision) => run(() => decideApproval(requestId, d, d === "approved" ? "" : comment), onDone);
  return (
    <div className="space-y-3 rounded-[14px] border border-nq-acc/30 bg-nq-accbg px-4 py-3.5">
      <p className="text-[13px] font-medium">Waiting for your approval</p>
      <p className="text-[13px] text-nq-ink2">Approve it and it shows on the Noticeboard at once, to the people it is for.</p>
      <label className="block text-[13px] text-nq-ink2">
        Comment (to request changes or reject)
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          maxLength={2000}
          className="mt-1 block w-full rounded-lg border border-nq-line2 bg-white px-3 py-2 text-sm text-nq-ink"
        />
      </label>
      <FormError message={error} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={pending} onClick={() => decide("rejected")}>
          Reject
        </Button>
        <Button variant="outline" disabled={pending} onClick={() => decide("changes_requested")}>
          Request changes
        </Button>
        <Button disabled={pending} onClick={() => decide("approved")}>
          {pending ? "Saving..." : "Approve"}
        </Button>
      </div>
    </div>
  );
}

export function PostScreen({
  post: initial,
  readers,
  dates,
  serviceName,
  myName,
  writer,
  canDecide,
  backHref,
}: {
  post: PostView;
  readers: ReaderRow[] | null;
  dates: CardDates;
  serviceName: string;
  myName: string;
  writer: Writer | null;
  /** The update waits for approval and this person may decide (not who wrote it). */
  canDecide: boolean;
  backHref: string;
}) {
  const router = useRouter();
  const [base, setBase] = useState(initial);
  const [post, setPost] = useState(initial);
  if (base !== initial) {
    setBase(initial);
    setPost(initial);
  }
  const [notice, setNotice] = useState<string | null>(null);
  const [writing, setWriting] = useState<{ audience: AudiencePick[] } | null>(null);
  const { pending, error, run } = useAction();
  // Opened on its own page: it is seen.
  const unseen = post.status === "published" && !post.seenAt && !post.canManage;
  useEffect(() => {
    if (unseen) void markSeen([post.id]);
  }, [unseen, post.id]);
  const canEdit = post.canManage && writer && post.status !== "waiting" && (post.status !== "published" || writer.direct);

  async function edit() {
    setWriting({ audience: await audienceOf(post.id) });
  }

  const status = STATUS_TEXT[post.status];
  return (
    <>
      <BackLink
        href={backHref}
        label={backHref.endsWith("/sent") ? "Sent" : backHref === "/approvals" ? "Approvals" : "Noticeboard"}
      />
      <h1 className="mb-5 mt-1 pr-28 text-2xl font-medium">{post.title}</h1>
      <Notice message={notice} onClose={() => setNotice(null)} />

      {post.canManage && post.status !== "published" && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[14px] border border-nq-line bg-white px-4 py-3 text-[13px]">
          <Pill tone={status.tone}>{status.label}</Pill>
          <span className="text-nq-ink2">
            {post.status === "draft" && "Only you can see it. Send it when it is ready."}
            {post.status === "waiting" && "Nobody else sees it until it is approved."}
            {(post.status === "changes_requested" || post.status === "rejected") &&
              `${post.decidedByName ?? "The service"}${post.decisionComment ? `: "${post.decisionComment}"` : ""}`}
          </span>
          <span className="ml-auto flex gap-2">
            {post.status === "waiting" && post.approvalRequestId && (
              <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => withdrawPost(post.approvalRequestId!), setNotice)}>
                Withdraw
              </Button>
            )}
            {canEdit && (
              <Button size="sm" onClick={() => void edit()}>
                Edit
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Delete "${post.title}"?`)) run(() => deletePost(post.id), () => router.push(backHref));
              }}
            >
              Delete
            </Button>
          </span>
        </div>
      )}
      <FormError message={error} />

      <div className={readers ? "grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(420px,35%)]" : "max-w-[860px] space-y-4"}>
        {readers && <Readers readers={readers} post={post} dates={dates} />}
        <div className="space-y-4">
          {canDecide && post.approvalRequestId && <DecidePanel requestId={post.approvalRequestId} onDone={setNotice} />}
          <PostCard
            post={post}
            dates={dates}
            serviceName={serviceName}
            myName={myName}
            onChange={setPost}
            onEdit={canEdit ? () => void edit() : undefined}
            onDeleted={post.canManage ? () => router.push(backHref) : undefined}
            linkTitle={false}
          />
        </div>
      </div>

      {writer && (
        <Composer
          open={writing !== null}
          onClose={() => setWriting(null)}
          onDone={(m) => {
            setWriting(null);
            setNotice(m);
          }}
          writer={writer}
          today={dates.today}
          post={post}
          audience={writing?.audience ?? []}
        />
      )}
    </>
  );
}
