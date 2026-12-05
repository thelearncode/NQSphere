"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BackLink, Panel } from "@/components/app-shell/page-parts";
import { FormError, Notice, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { MessageBox } from "@/components/messages/message-box";
import { MessageList, type ThreadItem } from "@/components/messages/message-list";
import { PriorityPill, StatusPill } from "@/components/helpdesk/bits";
import {
  answerResolved,
  assignTicket,
  markTicketSeen,
  postMessage,
  releaseTicket,
  setPriority,
  setStatus,
  takeTicket,
} from "@/lib/helpdesk/actions";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { GOES_TO_LABEL, helpdeskFolder, PRIORITIES, type Candidate, type HdPriority, type TicketView } from "@/lib/helpdesk/types";

// One ticket, on its own page (Irene, 05/12/2026: "Página propia"; docs/base-helpdesk.md, points 8 to 10). The
// conversation on the left (the common piece of Chat and Helpdesk, components/messages/), the details on the right.
// Who handles it: reply or internal note (yellow), "Send and resolve", status, Take / Release / Reassign, priority.
// Who asked: her messages and, once resolved, "Did this solve it?". The database decides what each one sees.

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

export function TicketScreen({
  ticket,
  candidates,
  myId,
  dates,
}: {
  ticket: TicketView;
  candidates: Candidate[];
  myId: string;
  dates: { dateFormat: DateFormat; timeZone: string };
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const action = useAction();
  const handles = ticket.access !== "requester";
  const closed = ticket.status === "closed";
  const forFamily = ticket.writtenByName !== null;
  const requester = first(ticket.requesterName);

  // Opening it (and every change while it is open) takes away the blue dot and the Help number.
  const last = ticket.messages.at(-1)?.id ?? "";
  useEffect(() => {
    void markTicketSeen(ticket.id);
  }, [ticket.id, last]);

  const items: ThreadItem[] = ticket.messages.map((m) =>
    m.kind === "event"
      ? { id: m.id, kind: "activity", text: m.body, at: m.createdAt }
      : {
          id: m.id,
          kind: m.kind,
          authorName: m.authorName,
          authorRole: m.authorRole,
          at: m.createdAt,
          body: m.body,
          files: m.files.map((f) => ({ name: f.name, type: f.type, size: f.size, url: f.url })),
          mine: m.authorId === myId,
        },
  );

  const run = (fn: () => ReturnType<typeof takeTicket>) => action.run(fn, (m) => setNotice(m));
  const send = (kind: "message" | "note", resolve: boolean) => async (s: { text: string; files: { path: string; name: string; size: number; type: string }[] }) => {
    const r = await postMessage(ticket.id, kind, s.text, s.files, resolve);
    if (r.error !== undefined) return r.error;
    setNotice(r.ok);
    return null;
  };

  // Files: from her own service's folder. NQSphere support (no service) cannot attach yet.
  const folder = ticket.access === "support" ? null : helpdeskFolder(ticket.serviceId);

  return (
    <>
      <BackLink href="/helpdesk" label="Helpdesk" />
      <div className="mb-5 pr-28">
        <h1 className="text-2xl font-medium">{ticket.subject}</h1>
        <p className="mt-1 text-nq-ink2">
          {ticket.code} · {ticket.typeName}
          {ticket.access === "support" && ` · ${ticket.serviceName}`} · created {formatDateTime(ticket.createdAt, dates.dateFormat, dates.timeZone)}
        </p>
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={action.error} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel className="space-y-4">
          {ticket.access === "requester" && ticket.status === "resolved" && (
            <ResolvedBanner ticket={ticket} dates={dates} onDone={setNotice} />
          )}
          <MessageList items={items} look="rows" dates={dates} />
          {closed ? (
            <p className="rounded-lg bg-nq-page px-3 py-2.5 text-[13px] text-nq-ink2">
              This ticket is closed. {handles ? "" : "Open a new one if you still need help."}
            </p>
          ) : handles ? (
            <MessageBox
              folder={folder}
              modes={[
                { key: "message", label: forFamily ? "Reply" : `Reply to ${requester}` },
                { key: "note", label: "Internal note", note: true },
              ]}
              buttons={[
                { label: "Send and resolve", modes: ["message"], onClick: send("message", true) },
                { label: "Add note", primary: true, modes: ["note"], onClick: send("note", false) },
                { label: "Send", primary: true, modes: ["message"], onClick: send("message", false) },
              ]}
              hint={(mode) =>
                mode === "note"
                  ? `Only the people who handle tickets see it; ${requester} never does.`
                  : forFamily
                    ? "Written for a family: they do not see this ticket."
                    : `${requester} gets an email saying there is a reply (never the text).`
              }
              placeholder="Write here"
            />
          ) : ticket.status !== "resolved" ? (
            <MessageBox folder={folder} buttons={[{ label: "Send", primary: true, onClick: send("message", false) }]} placeholder="Write a message" />
          ) : null}
        </Panel>

        <Panel className="h-fit space-y-4 text-[13px]">
          <Row label="Status">
            <StatusPill status={ticket.status} access={ticket.access} requesterName={ticket.requesterName} />
            {handles && !closed && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ticket.status !== "in_progress" && ticket.status !== "new" && (
                  <Button size="sm" variant="outline" disabled={action.pending} onClick={() => run(() => setStatus(ticket.id, "in_progress"))}>
                    In progress
                  </Button>
                )}
                {ticket.status !== "waiting" && ticket.status !== "resolved" && !forFamily && (
                  <Button size="sm" variant="outline" disabled={action.pending} onClick={() => run(() => setStatus(ticket.id, "waiting"))}>
                    Waiting for {requester}
                  </Button>
                )}
                {ticket.status !== "resolved" && (
                  <Button size="sm" variant="outline" disabled={action.pending} onClick={() => run(() => setStatus(ticket.id, "resolved"))}>
                    Resolve
                  </Button>
                )}
              </div>
            )}
          </Row>

          {handles ? (
            <Row label="Assigned to">
              <span>{ticket.assignedName ?? <span className="text-nq-ink3">Nobody yet</span>}</span>
              {!closed && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {!ticket.assignedTo && (
                    <Button size="sm" disabled={action.pending} onClick={() => run(() => takeTicket(ticket.id))}>
                      Take
                    </Button>
                  )}
                  {ticket.assignedTo && (
                    <Button size="sm" variant="outline" disabled={action.pending} onClick={() => run(() => releaseTicket(ticket.id))}>
                      Release
                    </Button>
                  )}
                  {candidates.length > 0 && (
                    <select
                      aria-label="Reassign to"
                      className={selectClass + " h-8 w-auto text-[13px]"}
                      value=""
                      disabled={action.pending}
                      onChange={(e) => e.target.value && run(() => assignTicket(ticket.id, e.target.value))}
                    >
                      <option value="">Reassign to…</option>
                      {candidates
                        .filter((c) => c.id !== ticket.assignedTo)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                            {c.role ? ` (${c.role})` : ""}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              )}
            </Row>
          ) : (
            <Row label="Goes to">
              {ticket.assignedName ??
                (ticket.goesTo === "coordinator" && ticket.receivers ? ticket.receivers : GOES_TO_LABEL[ticket.goesTo === "coordinator" ? "office" : ticket.goesTo])}
            </Row>
          )}

          <Row label="Priority">
            {handles && !closed ? (
              <select
                aria-label="Priority"
                className={selectClass + " h-8 w-auto text-[13px]"}
                value={ticket.priority}
                disabled={action.pending}
                onChange={(e) => run(() => setPriority(ticket.id, e.target.value as HdPriority))}
              >
                {PRIORITIES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            ) : (
              <PriorityPill priority={ticket.priority} />
            )}
          </Row>

          {handles && (
            <Row label="From">
              {ticket.requesterName}
              <span className="block text-xs text-nq-ink3">
                {ticket.requesterRole}
                {forFamily && ` · written by ${ticket.writtenByName}`}
              </span>
            </Row>
          )}

          {handles && ticket.requesterIsParent && ticket.aboutName && (
            <Row label="About">
              {ticket.aboutName}
              <span className="mt-1 flex items-start gap-1.5 text-xs text-nq-ink3">
                <Lock className="mt-0.5 size-3 shrink-0" strokeWidth={2} />
                The educator cannot see this ticket. Families&apos; tickets never reach the educator.
              </span>
            </Row>
          )}

          <Row label="Type">{ticket.typeName}</Row>

          {handles && (
            <Row label="Went to">
              {ticket.goesTo === "coordinator" ? ticket.receivers : GOES_TO_LABEL[ticket.goesTo]}
              {ticket.goesTo !== "nqsphere" && (
                <span className="block text-xs text-nq-ink3">Who sees every ticket of the service can also see it.</span>
              )}
            </Row>
          )}
        </Panel>
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-2">
      <span className="text-nq-ink3">{label}</span>
      <div>{children}</div>
    </div>
  );
}

/** "Did this solve it?" (Irene, 05/12/2026: "Sí, sin estrellas"): yes closes it; no reopens it with her message. */
function ResolvedBanner({
  ticket,
  dates,
  onDone,
}: {
  ticket: TicketView;
  dates: { dateFormat: DateFormat; timeZone: string };
  onDone: (message: string) => void;
}) {
  const [more, setMore] = useState(false);
  const [text, setText] = useState("");
  const action = useAction();
  const closesOn = ticket.resolvedAt ? new Date(new Date(ticket.resolvedAt).getTime() + 7 * 86_400_000) : null;
  const who = ticket.messages.findLast((m) => m.kind === "event" && m.body.endsWith("marked it as resolved"))?.authorName;

  return (
    <div className="rounded-xl border border-nq-line bg-nq-okbg/60 px-4 py-3">
      <div className="flex flex-wrap items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-nq-ok" strokeWidth={1.75} />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{who ? `${who} marked this as resolved.` : "This ticket is resolved."}</p>
          <p className="text-[13px] text-nq-ink2">
            Did this solve it?
            {closesOn && ` If you don't answer, it closes on ${formatDate(closesOn, dates.dateFormat, dates.timeZone)}.`}
          </p>
        </div>
        {!more && (
          <span className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setMore(true)}>
              No, I still need help
            </Button>
            <Button size="sm" disabled={action.pending} onClick={() => action.run(() => answerResolved(ticket.id, true, ""), onDone)}>
              Yes, close it
            </Button>
          </span>
        )}
      </div>
      {more && (
        <div className="mt-3 space-y-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="What is still missing?"
            className={textareaClass}
          />
          <FormError message={action.error} />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setMore(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={action.pending} onClick={() => action.run(() => answerResolved(ticket.id, false, text), onDone)}>
              Send
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
