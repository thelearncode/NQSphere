// The rows of "Follow-up" in the file of an educator: notes, contacts and to dos in ONE list that the tabs only filter
// (docs/base-notas-educadora.md, "Una con pestañas", Irene 20/12/2026). Pure: the server builds them, the screen shows them.

import { formatDate, type DateFormat } from "@/lib/date-format";
import { PRIORITY_LABEL, statusText, STATUS_TONE, type TicketRow } from "@/lib/helpdesk/types";
import { CLOSABLE, EVIDENCE, KINDS, isNoteKind, type EducatorTask, type Evidence, type LogEntry } from "@/lib/educator-log/types";

export type FollowTab = "notes" | "clarify" | "contacts" | "todo" | "helpdesk";

export type FollowItem = {
  /** "entry:<id>", "task:<id>", "ticket:<id>" or "auto:<n>". */
  id: string;
  source: "entry" | "task" | "auto" | "ticket";
  tab: FollowTab;
  kind: string;
  kindLabel: string;
  /** YYYY-MM-DD, to sort. */
  date: string;
  dateText: string;
  title: string;
  /** More text under the title: the details, the outcome, the evidence. */
  detail: string;
  by: string;
  /** Who reads it, in words. */
  visibleTo: string;
  status: { tone: "ok" | "warn" | "bad" | "accent" | "neutral"; label: string } | null;
  confidential: boolean;
  link: { label: string; href: string } | null;
  photos: { url: string; name: string; type: string }[];
  evidence: string | null;
  /** The check that closes a note, a situation or something to clarify (Irene, 20/12/2026): never deleted. */
  check: { label: string; checked: boolean; kind: "close" | "clarify" } | null;
  /** The buttons of the row. */
  actions: { correct: boolean; archive: boolean; done: "done" | "reopen" | null; remove: boolean };
  /** For the windows of the row: the to do it is and what was asked. */
  task: { evidence: Evidence; setBy: string } | null;
  /** For the correction window. */
  body: string;
  /** Still counts: not closed, not done. */
  open: boolean;
  /** A situation whose date passed: the person who wrote it confirms it is over (Irene, 21/12/2026). */
  toConfirm: boolean;
  archived: boolean;
};

/** An automatic to do of the educator: from her To do (every menu) or a notice of her file. */
export type AutoNotice = { text: string; detail?: string; href?: string; link?: string; urgency?: "red" | "orange"; area?: string; due?: string };

export function followItems(input: {
  entries: LogEntry[];
  tasks: EducatorTask[];
  notices: AutoNotice[];
  /** Her open and closed Helpdesk tickets (the ones the person who looks may see). */
  tickets: TicketRow[];
  photoUrls: Record<string, string>;
  me: { id: string; admin: boolean };
  format: DateFormat;
  zone: string;
  today: string;
}): FollowItem[] {
  const { me, format, zone, today } = input;
  const write = (d: string) => formatDate(d, format, zone);
  const items: FollowItem[] = [];

  for (const e of input.entries) {
    const note = isNoteKind(e.kind);
    const mine = e.createdBy === me.id;
    const archived = e.archivedAt !== null;
    const closable = CLOSABLE.includes(e.kind);
    // Its date only stops the pinning on top of the file; it is closed when the person who wrote it confirms it
    // (a to do for her, Irene 21/12/2026), never by itself.
    const over = e.state === "ended";
    const toConfirm = e.kind === "situation" && e.state === "current" && !e.archivedAt && e.untilOn !== null && e.untilOn < today;
    let status: FollowItem["status"] = null;
    let detail = e.body;
    let open = true;
    let check: FollowItem["check"] = null;
    if (e.kind === "clarify") {
      open = e.state === "open";
      status = open ? { tone: "warn", label: "To clarify" } : { tone: "ok", label: "Clarified" };
      if (e.outcome) detail = [e.body, `Outcome: ${e.outcome}`].filter(Boolean).join("\n");
      check = { label: "Clarified", checked: !open, kind: "clarify" };
    } else if (closable) {
      open = !over;
      if (e.kind === "situation") status = !open ? { tone: "neutral", label: "No longer applies" } : toConfirm ? { tone: "warn", label: "Date passed: confirm" } : { tone: "accent", label: "Current" };
      else if (!open) status = { tone: "neutral", label: "No longer applies" };
      if (e.kind === "situation" && e.untilOn && open) detail = [e.body, `Matters until ${write(e.untilOn)}`].filter(Boolean).join("\n");
      if (e.outcome) detail = [detail, `Closed: ${e.outcome}`].filter(Boolean).join("\n");
      check = { label: "No longer applies", checked: !open, kind: "close" };
    } else if (e.kind === "email") {
      detail = e.emailTo ? [`To ${e.emailTo}`, e.body].filter(Boolean).join("\n") : e.body;
    }
    if (archived) status = { tone: "bad", label: `Archived: ${e.archiveReason}` };
    items.push({
      id: `entry:${e.id}`,
      source: "entry",
      tab: e.kind === "clarify" ? "clarify" : note ? "notes" : "contacts",
      kind: e.kind,
      kindLabel: KINDS[e.kind],
      date: e.happenedOn,
      dateText: write(e.happenedOn),
      title: e.title,
      detail,
      by: e.createdByName,
      visibleTo: e.confidential ? "Service Admin and author" : e.kind === "email" ? "Coordinators and her" : "Coordinators",
      status,
      confidential: e.confidential,
      link: e.linkHref ? { label: e.linkLabel || "Open", href: e.linkHref } : null,
      photos: [],
      evidence: null,
      check: archived ? null : check,
      actions: {
        // A sent email, a notice and a link are not changed: they are what was sent or what was done.
        correct: !archived && (mine || me.admin) && !["link", "notice", "email"].includes(e.kind),
        archive: me.admin && !archived,
        done: null,
        remove: false,
      },
      task: null,
      body: e.body,
      open: open && !archived,
      toConfirm,
      archived,
    });
  }

  for (const t of input.tasks) {
    const done = t.doneAt !== null;
    const late = !done && t.due !== null && t.due < today;
    const setBy = t.sourceLabel || t.createdByName;
    items.push({
      id: `task:${t.id}`,
      source: "task",
      tab: "todo",
      kind: "task",
      kindLabel: "To do",
      date: t.due ?? t.createdAt.slice(0, 10),
      dateText: t.due ? write(t.due) : write(t.createdAt.slice(0, 10)),
      title: t.title,
      detail: [t.details, done && t.doneComment ? `Outcome (${t.doneByName}): ${t.doneComment}` : ""].filter(Boolean).join("\n"),
      by: setBy,
      visibleTo: "Coordinators and her",
      status: done
        ? { tone: "ok", label: `Done ${write(t.doneAt!.slice(0, 10))}` }
        : { tone: late ? "bad" : "warn", label: late ? "Overdue" : t.due ? `Open · by ${write(t.due)}` : "Open" },
      confidential: false,
      link: t.sourceHref ? { label: t.sourceLabel || "Open", href: t.sourceHref } : null,
      photos: t.photos.map((p) => ({ url: input.photoUrls[p.path] ?? "", name: p.name, type: p.type })).filter((p) => p.url),
      evidence: t.evidence === "none" ? null : `${EVIDENCE[t.evidence]}${done ? `: ${t.photos.length} ${t.photos.length === 1 ? "file" : "files"}` : t.photos.length ? "" : ": none yet"}`,
      check: null,
      actions: { correct: false, archive: false, done: done ? "reopen" : "done", remove: !done && (t.createdBy === me.id || me.admin) },
      task: { evidence: t.evidence, setBy },
      body: "",
      open: !done,
      toConfirm: false,
      archived: false,
    });
  }

  // Her Helpdesk tickets (Irene, 21/12/2026): what she asked NQSphere or her coordinators. The ticket opens in Helpdesk.
  for (const t of input.tickets) {
    const open = t.status !== "resolved" && t.status !== "closed";
    const day = t.createdAt.slice(0, 10);
    items.push({
      id: `ticket:${t.id}`,
      source: "ticket",
      tab: "helpdesk",
      kind: "ticket",
      kindLabel: t.typeName,
      date: day,
      dateText: write(day),
      title: t.subject,
      detail: `${t.code} · goes to ${t.goesToLabel}${t.priority === "high" || t.priority === "critical" ? ` · ${PRIORITY_LABEL[t.priority]}` : ""}`,
      by: t.requesterName,
      visibleTo: "Her and who handles it",
      status: { tone: STATUS_TONE[t.status], label: statusText(t.status, t.access, t.requesterName) },
      confidential: false,
      link: { label: `Open ${t.code}`, href: `/helpdesk/${t.code}` },
      photos: [],
      evidence: null,
      check: null,
      actions: { correct: false, archive: false, done: null, remove: false },
      task: null,
      body: "",
      open,
      toConfirm: false,
      archived: false,
    });
  }

  // The automatic to dos: what her own To do asks of her in every menu, and the notices of her file. No history: they
  // are calculated now and disappear when what they ask is done.
  input.notices.forEach((n, i) => {
    items.push({
      id: `auto:${i}`,
      source: "auto",
      tab: "todo",
      kind: "auto",
      kindLabel: "To do",
      date: n.due && n.due < today ? n.due : today,
      dateText: write(n.due && n.due < today ? n.due : today),
      title: n.text,
      detail: n.detail ?? "",
      by: n.area ? `Automatic · ${n.area}` : "Automatic",
      visibleTo: "Coordinators and her",
      status: n.urgency === "red" ? { tone: "bad", label: "Urgent" } : { tone: "warn", label: "Open" },
      confidential: false,
      link: n.href ? { label: n.link ?? "Open", href: n.href } : null,
      photos: [],
      evidence: null,
      check: null,
      actions: { correct: false, archive: false, done: null, remove: false },
      task: null,
      body: "",
      open: true,
      toConfirm: false,
      archived: false,
    });
  });

  return items.sort((a, b) => b.date.localeCompare(a.date));
}

/** The numbers of the top of the file, the header of the section and the tabs: only what still counts. */
export function followCounts(items: FollowItem[]) {
  const live = items.filter((i) => !i.archived);
  const open = (kind: string) => live.filter((i) => i.kind === kind && i.open).length;
  return {
    // Pinned ones: the situations whose date passed wait for the confirmation ("toConfirm").
    situations: live.filter((i) => i.kind === "situation" && i.open && !i.toConfirm).length,
    toConfirm: live.filter((i) => i.toConfirm).length,
    notes: open("note") + open("other"),
    toClarify: open("clarify"),
    contacts: live.filter((i) => i.tab === "contacts").length,
    todoOpen: live.filter((i) => i.tab === "todo" && i.open).length,
    helpdeskOpen: live.filter((i) => i.tab === "helpdesk" && i.open).length,
    late: live.filter((i) => i.tab === "todo" && i.status?.tone === "bad").length,
    all: live.length,
  };
}

export type FollowCounts = ReturnType<typeof followCounts>;
