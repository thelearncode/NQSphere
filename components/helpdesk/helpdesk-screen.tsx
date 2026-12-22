"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { NewDot, PriorityPill, Segmented, StatusPill } from "@/components/helpdesk/bits";
import { NewTicketWindow } from "@/components/helpdesk/new-ticket-window";
import { TypesWindow } from "@/components/helpdesk/types-window";
import { takeTicket } from "@/lib/helpdesk/actions";
import { formatDate, type DateFormat } from "@/lib/date-format";
import {
  isOpen,
  PRIORITY_LABEL,
  statusText,
  ticketHref,
  type Family,
  type HdType,
  type RoleOption,
  type TicketRow,
} from "@/lib/helpdesk/types";

// The Helpdesk list, one screen for every role (docs/base-helpdesk.md, decided 05/12/2026). What changes is what each
// person has: who only asks sees her tickets with "Goes to"; who handles tickets has "To handle" (what reaches her and
// nobody has taken, and what she has), "I asked" and, with every ticket of the service, "All"; NQSphere support sees the
// tickets of every service. Open / Resolved for everybody. The list is the common one (components/list/data-list.tsx).

type View = "handle" | "all" | "asked";
type Side = "open" | "resolved";

export function HelpdeskScreen({
  rows,
  types,
  roles,
  families,
  serviceId,
  handles,
  seesAll,
  support,
  isParent,
  dates,
  initial,
}: {
  rows: TicketRow[];
  types: HdType[];
  roles: RoleOption[];
  families: Family[];
  /** Her service (null for NQSphere support: she does not open tickets). */
  serviceId: string | null;
  /** She handles tickets (a coordinator, the office, NQSphere support). */
  handles: boolean;
  /** Every ticket of the service (COMMUNICATION.HELPDESK.ALL): "All" and the types. */
  seesAll: boolean;
  support: boolean;
  isParent: boolean;
  dates: { dateFormat: DateFormat; timeZone: string };
  initial: { view: View | null; side: Side; openNew: boolean; appProblem: boolean };
}) {
  const router = useRouter();
  const [view, setView] = useState<View>(initial.view ?? (handles ? "handle" : "asked"));
  const [side, setSide] = useState<Side>(initial.side);
  const [writing, setWriting] = useState(initial.openNew && serviceId !== null);
  const [typesOpen, setTypesOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const taking = useAction();
  const day = (iso: string) => formatDate(iso, dates.dateFormat, dates.timeZone);
  const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: dates.timeZone }).format(new Date(iso));

  // The view and the side go in the address, so "← Helpdesk" from a ticket comes back to them.
  function remember(next: { view?: View; side?: Side }) {
    const url = new URL(window.location.href);
    if (next.view) url.searchParams.set("view", next.view);
    if (next.side) url.searchParams.set("side", next.side);
    url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url.toString());
  }

  const inView = (r: TicketRow) =>
    view === "handle" ? r.toHandle : view === "asked" ? r.access === "requester" : true;
  const shown = rows.filter((r) => inView(r) && (side === "open" ? isOpen(r.status) : !isOpen(r.status)));
  const asker = !handles || view === "asked";
  const handleCount = rows.filter((r) => r.toHandle && r.isNew).length;

  const columns: ListColumn[] = [
    { key: "ticket", label: "Ticket" },
    ...(support ? [{ key: "service", label: "Service" }] : []),
    ...(asker ? [] : [{ key: "from", label: "From" }]),
    { key: "type", label: "Type" },
    ...(asker ? [{ key: "goes", label: "Goes to" }] : []),
    { key: "status", label: "Status" },
    { key: "priority", label: "Priority" },
    ...(asker ? [] : [{ key: "assigned", label: "Assigned to" }]),
    { key: "last", label: "Last activity", type: "date" as const },
    ...(asker ? [] : [{ key: "take", label: "", className: "w-20 text-right" }]),
  ];

  const list: ListRow[] = shown.map((r) => {
    const status = statusText(r.status, r.access, r.requesterName);
    const from = r.writtenByName ? `${r.requesterName} (written by ${r.writtenByName})` : r.requesterName;
    return {
      id: r.id,
      onClick: () => router.push(ticketHref(r)),
      cells: {
        ticket: {
          value: `${r.code} ${r.subject}`,
          show: (
            <span className="flex items-center gap-2">
              <NewDot on={r.isNew} />
              <span>
                <span className="block font-medium">{r.subject}</span>
                <span className="text-xs text-nq-ink3">{r.code}</span>
              </span>
            </span>
          ),
          text: `${r.code} ${r.subject}`,
        },
        service: { value: r.serviceName },
        from: {
          value: r.requesterName,
          show: (
            <span>
              <span className="block">{from}</span>
              <span className="text-xs text-nq-ink3">{r.requesterRole}</span>
            </span>
          ),
          text: from,
        },
        type: { value: r.typeName },
        goes: { value: r.goesToLabel },
        status: { value: status, show: <StatusPill status={r.status} access={r.access} requesterName={r.requesterName} /> },
        priority: { value: PRIORITY_LABEL[r.priority], show: <PriorityPill priority={r.priority} /> },
        assigned: {
          value: r.assignedName ?? "Nobody yet",
          show: r.assignedName ?? <span className="text-nq-ink3">Nobody yet</span>,
        },
        last: { value: dayKey(r.lastAt), show: day(r.lastAt), text: day(r.lastAt) },
        take: {
          show:
            r.toHandle && !r.assignedTo ? (
              <Button
                size="sm"
                variant="outline"
                disabled={taking.pending}
                onClick={(e) => {
                  e.stopPropagation();
                  taking.run(() => takeTicket(r.id), (m) => setNotice(`${r.code}: ${m}`));
                }}
              >
                Take
              </Button>
            ) : null,
        },
      },
    };
  });

  const views: { key: View; label: string; count?: number }[] = support
    ? [
        { key: "handle", label: "To handle", count: handleCount },
        { key: "all", label: "All" },
      ]
    : [
        { key: "handle", label: "To handle", count: handleCount },
        ...(seesAll ? [{ key: "all" as View, label: "All" }] : []),
        { key: "asked", label: "I asked" },
      ];

  const canWrite = serviceId !== null && types.some((t) => !t.archived && (t.mine || families.length > 0));

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3 pr-28">
        <h1 className="text-2xl font-medium">{support ? "Helpdesk · NQSphere support" : "Helpdesk"}</h1>
        {seesAll && (
          <button
            type="button"
            onClick={() => setTypesOpen(true)}
            title="Ticket types"
            aria-label="Ticket types"
            className="rounded-md p-1.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
          >
            <Settings className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </div>
      <p className="-mt-3 mb-5 text-nq-ink2">
        {support
          ? "Questions the services send to NQSphere."
          : handles
            ? "What reaches you, and what you asked."
            : "Ask your service. The type of your question decides who answers it."}
      </p>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={taking.error} />
      <DataList
        id="tickets"
        columns={columns}
        rows={list}
        empty={side === "open" ? "No open tickets." : "No resolved tickets."}
        noun={["ticket", "tickets"]}
        actions={
          <>
            {handles && (
              <Segmented
                options={views}
                value={view}
                onChange={(v) => {
                  setView(v);
                  remember({ view: v });
                }}
              />
            )}
            <Segmented
              options={[
                { key: "open", label: "Open" },
                { key: "resolved", label: "Resolved" },
              ]}
              value={side}
              onChange={(s) => {
                setSide(s);
                remember({ side: s });
              }}
            />
            {canWrite && (
              <Button onClick={() => setWriting(true)}>
                <Plus strokeWidth={2} /> New ticket
              </Button>
            )}
          </>
        }
      />
      {serviceId && (
        <NewTicketWindow
          open={writing}
          onClose={() => setWriting(false)}
          onCreated={(href) => {
            setWriting(false);
            router.push(href);
          }}
          types={types}
          families={families}
          serviceId={serviceId}
          isParent={isParent}
          appProblem={initial.appProblem}
        />
      )}
      {seesAll && <TypesWindow open={typesOpen} onClose={() => setTypesOpen(false)} types={types} roles={roles} />}
    </>
  );
}
