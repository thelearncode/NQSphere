import "server-only";
import Link from "next/link";
import type { CurrentUser } from "@/lib/auth/current-user";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { peopleICheck, readDocumentsOf, readExceptions, readTypes, type TeamPerson } from "@/lib/documents/read";
import type { DocItem } from "@/lib/documents/view";
import { personItems } from "@/lib/documents/view";
import { KIND_LABEL, isCurrent, type LinkKind } from "@/lib/team/types";
import { createClient } from "@/lib/supabase/server";
import { STATUS_LABEL } from "@/lib/approvals/kinds";
import { effectiveForm } from "@/lib/forms/read";
import { answerText, isEmpty, listFields } from "@/lib/forms/answers";
import { DEVICE_ENDED } from "@/lib/forms/records";
import type { Answers } from "@/lib/forms/types";
import { Pill } from "@/components/app-shell/page-parts";
import type { ListColumn, ListRow } from "@/components/list/data-list";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth } from "@/lib/auth/current-user";
import { careOf, readChildren, readContacts, type AppLogin } from "@/lib/children/read";
import {
  STATUS_LABEL as CHILD_STATUS,
  NEEDS,
  TICKS,
  ageOf,
  childStatus,
  daysText,
  fullName,
  hoursText,
  openRows,
  relationshipLabel,
  type CareRow,
} from "@/lib/children/types";
import type { FieldDef } from "@/lib/forms/types";

// The data of each report (lib/reports/registry.ts). Everything is read with the person's session (RLS) and covers the
// people she looks after: the whole team with SERVICE.ALL_DATA, otherwise the educators she coordinates. The same rule
// and the same function as the Documents screen (peopleICheck), so a report never shows more than the screens do.

export type ReportKpi = { label: string; value: number; tone?: "ok" | "warn" | "bad" | "accent" };

export type ReportData = {
  kpis: ReportKpi[];
  columns: ListColumn[];
  rows: ListRow[];
  noun: [string, string];
  empty: string;
};

export type ReportContext = {
  me: CurrentUser;
  serviceId: string;
  /** YYYY-MM-DD in the service's time zone. */
  today: string;
  dateFormat: DateFormat;
  timeZone: string;
  /** Names link to the person's file only for who can open The Team. */
  canOpenTeam: boolean;
};

type Tone = "neutral" | "accent" | "ok" | "warn" | "bad";

function personCell(ctx: ReportContext, id: string, name: string, also?: string) {
  return {
    value: name,
    also,
    show: ctx.canOpenTeam ? (
      <Link href={`/master-data/the-team/${id}`} className="font-medium hover:text-nq-acc hover:underline">
        {name}
      </Link>
    ) : (
      <span className="font-medium">{name}</span>
    ),
  };
}

function dateCell(ctx: ReportContext, day: string | null | undefined, empty = "") {
  if (!day) return { value: null, show: empty ? <span className="text-nq-ink3">{empty}</span> : "", text: empty };
  const text = formatDate(day, ctx.dateFormat, ctx.timeZone);
  return { value: day, show: text, also: text, text };
}

const pill = (label: string, tone: Tone) => ({ value: label, show: <Pill tone={tone}>{label}</Pill> });

// ---- Team documents

/** Where a document stands, in one word, with the same tones as the person's documents. */
function docStatus(item: DocItem): { label: string; tone: Tone } {
  const s = item.standing;
  if (s.waiting) return { label: "Waiting to be checked", tone: "accent" };
  if (s.sentBack) return { label: "Sent back", tone: "bad" };
  if (s.state === "valid") return { label: "Valid", tone: "ok" };
  if (s.state === "soon") return { label: "Expires soon", tone: "warn" };
  if (s.state === "expired") return { label: "Expired", tone: item.rule.required ? "bad" : "warn" };
  return item.rule.required ? { label: "Missing", tone: "bad" } : { label: "Optional, not uploaded", tone: "neutral" };
}

async function teamDocuments(ctx: ReportContext, people: TeamPerson[]): Promise<ReportData> {
  const ids = people.map((p) => p.id);
  const [types, docs, exceptions] = await Promise.all([
    readTypes(ctx.serviceId),
    readDocumentsOf(ids),
    readExceptions(ids),
  ]);

  const rows: ListRow[] = [];
  const count = { required: 0, valid: 0, soon: 0, bad: 0, waiting: 0 };
  for (const p of people) {
    const items = personItems(
      types,
      docs.filter((d) => d.personId === p.id),
      p.roles,
      exceptions.filter((e) => e.personId === p.id),
      ctx.today,
      [],
      p.flags,
    );
    const roles = p.roleNames.join(", ") + (p.relief ? " · relief" : "");
    for (const item of items) {
      const status = docStatus(item);
      if (item.rule.required) count.required += 1;
      if (status.label === "Valid") count.valid += 1;
      if (status.label === "Expires soon") count.soon += 1;
      if (status.tone === "bad") count.bad += 1;
      if (status.label === "Waiting to be checked") count.waiting += 1;
      const doc = item.standing.current;
      const waiting = item.standing.waiting;
      const sentBack = item.standing.sentBack;
      const day = (iso: string | null | undefined) => (iso ? formatDate(iso, ctx.dateFormat, ctx.timeZone) : "");
      rows.push({
        id: `${p.id}:${item.key}`,
        cells: {
          person: personCell(ctx, p.id, p.name, roles),
          roles: { value: p.roleNames, text: roles },
          document: { value: item.rule.name },
          asked: { value: item.other ? "Other" : item.rule.required ? "Required" : "Optional" },
          status: { ...pill(status.label, status.tone), text: status.label },
          expires: dateCell(ctx, doc?.expiresOn, doc ? "No expiry" : ""),
          number: { value: doc?.number ?? null },
          // Only in Export to Excel, until the person shows them with Columns (Irene, 05/12/2026).
          issued: dateCell(ctx, doc?.issuedOn),
          files: { value: doc?.files.map((f) => f.name).join(", ") || null },
          uploadedBy: { value: doc?.uploadedByName ?? null },
          uploadedOn: { value: doc ? doc.createdAt.slice(0, 10) : null, text: day(doc?.createdAt) },
          checkedBy: { value: doc?.checkedByName ?? null },
          checkedOn: { value: doc?.checkedAt ? doc.checkedAt.slice(0, 10) : null, text: day(doc?.checkedAt) },
          waitingSince: { value: waiting ? waiting.createdAt.slice(0, 10) : null, text: day(waiting?.createdAt) },
          sentBackComment: { value: sentBack?.comment ?? null },
        },
      });
    }
  }

  return {
    kpis: [
      { label: people.length === 1 ? "person" : "people", value: people.length },
      { label: "documents required", value: count.required },
      { label: "valid", value: count.valid, tone: "ok" },
      { label: "expire in 30 days or less", value: count.soon, tone: "warn" },
      { label: "missing, expired or sent back", value: count.bad, tone: "bad" },
      { label: "waiting to be checked", value: count.waiting, tone: "accent" },
    ],
    columns: [
      { key: "person", label: "Person" },
      { key: "roles", label: "Roles" },
      { key: "document", label: "Document" },
      { key: "asked", label: "Asked as" },
      { key: "status", label: "Status" },
      { key: "expires", label: "Expires", type: "date" },
      { key: "number", label: "Number" },
      { key: "issued", label: "Issued on", type: "date", exportOnly: true },
      { key: "files", label: "Files", exportOnly: true },
      { key: "uploadedBy", label: "Uploaded by", exportOnly: true },
      { key: "uploadedOn", label: "Uploaded on", type: "date", exportOnly: true },
      { key: "checkedBy", label: "Checked by", exportOnly: true },
      { key: "checkedOn", label: "Checked on", type: "date", exportOnly: true },
      { key: "waitingSince", label: "New one waiting since", type: "date", exportOnly: true },
      { key: "sentBackComment", label: "Sent back because", exportOnly: true },
    ],
    rows,
    noun: ["document", "documents"],
    empty: "No documents are asked of these people yet.",
  };
}

// ---- Who works with whom

type LinkRow = {
  id: string;
  kind: LinkKind;
  member_id: string;
  educator_id: string;
  starts_on: string | null;
  ends_on: string | null;
  member: { full_name: string } | null;
  educator: { full_name: string } | null;
};

async function teamLinks(ctx: ReportContext, people: TeamPerson[]): Promise<ReportData> {
  const ids = people.map((p) => p.id);
  let data: LinkRow[] = [];
  if (ids.length > 0) {
    const supabase = await createClient();
    const result = await supabase
      .from("team_links")
      .select(
        "id, kind, member_id, educator_id, starts_on, ends_on, member:app_users!team_links_member_id_fkey(full_name), educator:app_users!team_links_educator_id_fkey(full_name)",
      )
      .in("educator_id", ids);
    if (result.error) throw new Error(`Could not read who works with whom: ${result.error.message}`);
    data = result.data as unknown as LinkRow[];
  }

  const roleNames = new Map(people.map((p) => [p.id, p.roleNames.join(", ")]));
  const educators = new Set<string>();
  const current = { coordinator: 0, assistant: 0, relief: 0 } as Record<LinkKind, number>;
  const rows: ListRow[] = data.map((l) => {
    const live = isCurrent({ startsOn: l.starts_on, endsOn: l.ends_on }, ctx.today);
    const status = live
      ? pill("Current", "ok")
      : l.starts_on && l.starts_on > ctx.today
        ? pill("Starts later", "accent")
        : pill("Ended", "neutral");
    if (live) {
      educators.add(l.educator_id);
      current[l.kind] += 1;
    }
    const educator = l.educator?.full_name ?? "Unknown";
    const member = l.member?.full_name ?? "Unknown";
    return {
      id: l.id,
      cells: {
        educator: personCell(ctx, l.educator_id, educator),
        kind: { value: KIND_LABEL[l.kind].one },
        member: personCell(ctx, l.member_id, member, roleNames.get(l.member_id)),
        // Only in Export to Excel, until the person shows them with Columns (Irene, 05/12/2026).
        educatorRoles: { value: roleNames.get(l.educator_id) ?? null },
        memberRoles: { value: roleNames.get(l.member_id) ?? null },
        from: dateCell(ctx, l.starts_on, "Always"),
        until: dateCell(ctx, l.ends_on, "No end"),
        status: { ...status, text: String(status.value) },
      },
    };
  });

  return {
    kpis: [
      { label: "educators with someone today", value: educators.size },
      { label: "coordinator links today", value: current.coordinator },
      { label: "assistant links today", value: current.assistant },
      { label: "relief links today", value: current.relief },
    ],
    columns: [
      { key: "educator", label: "Educator" },
      { key: "kind", label: "Works as" },
      { key: "member", label: "Person" },
      { key: "from", label: "From", type: "date" },
      { key: "until", label: "Until", type: "date" },
      { key: "status", label: "Status" },
      { key: "educatorRoles", label: "Educator's roles", exportOnly: true },
      { key: "memberRoles", label: "Person's roles", exportOnly: true },
    ],
    rows,
    noun: ["link", "links"],
    empty: "Nobody works with these educators yet.",
  };
}

// ---- Digital devices

type DeviceRow = {
  id: string;
  person_id: string;
  answers: Answers | null;
  archived_at: string | null;
  archived_reason: string | null;
  approval_status: keyof typeof STATUS_LABEL | null;
  sent_at: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  conditions: string | null;
  decision_comment: string | null;
  decided_by_name: string | null;
  decided_at: string | null;
  archived_by_name: string | null;
};

/**
 * Every device registered by the people she looks after, active and archived (Irene, 05/12/2026: "todos los digital
 * devices que se han dado de alta, con los datos básicos, el estado y cuándo se aprobó"; docs/base-digital-devices.md,
 * point 11). The basic data are the questions "Show in the list" of the service's design, as on the list itself.
 */
async function digitalDevices(ctx: ReportContext, people: TeamPerson[]): Promise<ReportData> {
  const ids = people.map((p) => p.id);
  const form = await effectiveForm("digital_devices", ctx.serviceId);
  const fields = listFields(form.content, ["name"]);
  // Export to Excel takes every question of the service's design, not only the ones in the list (Irene, 05/12/2026:
  // "en el csv deberían bajarse todos los campos de la tabla. Todos").
  const shownKeys = new Set(fields.map((f) => f.key));
  const extra = form.content.sections
    .flatMap((sec) => sec.fields)
    .filter((f) => f.type !== "info" && f.key !== "name" && !shownKeys.has(f.key));
  let data: DeviceRow[] = [];
  if (ids.length > 0) {
    const supabase = await createClient();
    const result = await supabase
      .from("digital_devices")
      .select(
        "id, person_id, answers, archived_at, archived_reason, archived_by_name, approval_status, sent_at, approved_by_name, approved_at, conditions, decision_comment, decided_by_name, decided_at",
      )
      .in("person_id", ids)
      .order("created_at");
    if (result.error) throw new Error(`Could not read the devices: ${result.error.message}`);
    data = result.data as DeviceRow[];
  }

  const byId = new Map(people.map((p) => [p.id, p]));
  const count = { approved: 0, waiting: 0, changes_requested: 0, rejected: 0 };
  const owners = new Set<string>();
  const rows: ListRow[] = data.map((d) => {
    const p = byId.get(d.person_id);
    const answers = d.answers ?? {};
    const roles = p ? p.roleNames.join(", ") + (p.relief ? " · relief" : "") : "";
    owners.add(d.person_id);
    if (!d.archived_at && d.approval_status && d.approval_status in count) {
      count[d.approval_status as keyof typeof count] += 1;
    }
    const status = d.approval_status ? STATUS_LABEL[d.approval_status] : { label: "Not sent", tone: "neutral" as const };
    const reason = DEVICE_ENDED.find((r) => r.key === d.archived_reason)?.label ?? "";
    const ended = d.archived_at ? [reason, formatDate(d.archived_at, ctx.dateFormat, ctx.timeZone)].filter(Boolean).join(" · ") : "";
    const cells: ListRow["cells"] = {
      person: personCell(ctx, d.person_id, p?.name ?? "Unknown", roles),
      roles: { value: p?.roleNames ?? [], text: roles },
      device: { value: typeof answers.name === "string" && answers.name ? answers.name : "(no name)" },
      approval: { ...pill(status.label, status.tone), text: status.label },
      approvedBy: { value: d.approved_by_name },
      approvedOn: dateCell(ctx, d.approved_at ? d.approved_at.slice(0, 10) : null),
      sentOn: dateCell(ctx, d.sent_at ? d.sent_at.slice(0, 10) : null),
      active: d.archived_at
        ? {
            value: "Archived",
            also: ended,
            text: ended ? `Archived (${ended})` : "Archived",
            show: (
              <span className="block">
                <Pill>Archived</Pill>
                {ended && <span className="mt-0.5 block text-xs text-nq-ink3">{ended}</span>}
              </span>
            ),
          }
        : pill("Active", "ok"),
    };
    for (const f of [...fields, ...extra]) {
      const v = answers[f.key];
      cells[`q_${f.key}`] = isEmpty(v) ? { value: null } : { value: answerText(f, v) };
    }
    const day = (iso: string | null) => (iso ? formatDate(iso, ctx.dateFormat, ctx.timeZone) : "");
    cells.conditions = { value: d.conditions };
    cells.lastDecision = {
      value: d.decided_at ? [d.decided_by_name, day(d.decided_at)].filter(Boolean).join(" · ") : null,
    };
    cells.decisionComment = { value: d.decision_comment };
    cells.archivedBy = { value: d.archived_by_name };
    return { id: d.id, cells };
  });

  return {
    kpis: [
      { label: data.length === 1 ? "device" : "devices", value: data.length },
      { label: owners.size === 1 ? "person" : "people", value: owners.size },
      { label: "approved", value: count.approved, tone: "ok" },
      { label: "waiting", value: count.waiting, tone: "accent" },
      { label: "changes requested", value: count.changes_requested, tone: "warn" },
      { label: "rejected", value: count.rejected, tone: "bad" },
    ],
    columns: [
      { key: "person", label: "Person" },
      { key: "roles", label: "Roles" },
      { key: "device", label: "Device" },
      ...fields.map((f): ListColumn => ({ key: `q_${f.key}`, label: f.label })),
      { key: "approval", label: "Approval" },
      { key: "approvedBy", label: "Approved by" },
      { key: "approvedOn", label: "Approved on", type: "date" },
      { key: "sentOn", label: "Sent on", type: "date" },
      { key: "active", label: "Active" },
      // Only in Export to Excel: the rest of the questions and of the approval.
      ...extra.map((f): ListColumn => ({ key: `q_${f.key}`, label: f.label, exportOnly: true })),
      { key: "conditions", label: "Conditions of use", exportOnly: true },
      { key: "lastDecision", label: "Last decision by", exportOnly: true },
      { key: "decisionComment", label: "Decision comment", exportOnly: true },
      { key: "archivedBy", label: "Archived by", exportOnly: true },
    ],
    rows,
    noun: ["device", "devices"],
    empty: "No devices are registered for these people yet.",
  };
}

// ---- Children and Parents (docs/base-ninos-padres.md; Irene, 05/12/2026: "dos reports más, uno para los padres y
// otro para los niños"). The same children and adults as the screens Children and Parents (readChildren, readContacts:
// the database decides who sees whom), so a report never shows more than the screens. Every question of the
// registration forms goes to Export to Excel; the person shows the ones she wants with Columns.

/** The questions of a registration form that go as columns of Excel: all but the ones the report already has. */
function formColumns(content: { sections: { fields: FieldDef[] }[] }, skip: string[]): FieldDef[] {
  return content.sections.flatMap((s) => s.fields).filter((f) => f.type !== "info" && !skip.includes(f.key));
}

/** The answers of the registration forms (child_forms, contact_forms), by the child or the adult. */
async function formAnswers(table: "child_forms" | "contact_forms", idColumn: string, ids: string[]): Promise<Map<string, Answers>> {
  if (ids.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).select(`${idColumn}, answers`).in(idColumn, ids);
  if (error) throw new Error(`Could not read the registration forms: ${error.message}`);
  return new Map((data as unknown as Record<string, unknown>[]).map((r) => [r[idColumn] as string, (r.answers ?? {}) as Answers]));
}

/** An answer of a registration form as a cell: dates as the person reads them. */
function answerCell(ctx: ReportContext, f: FieldDef, v: Answers[string] | undefined) {
  if (isEmpty(v)) return { value: null };
  if (f.type === "date" && typeof v === "string") return dateCell(ctx, v);
  return { value: answerText(f, v) };
}

function childCell(ctx: ReportContext, id: string, name: string, also?: string) {
  return {
    value: name,
    also,
    show: hasAuth(ctx.me, AUTH.MASTER_DATA_CHILDREN) ? (
      <Link href={`/master-data/children/${id}`} className="font-medium hover:text-nq-acc hover:underline">
        {name}
      </Link>
    ) : (
      <span className="font-medium">{name}</span>
    ),
  };
}

function adultCell(ctx: ReportContext, id: string, name: string, also?: string) {
  return {
    value: name,
    also,
    show: hasAuth(ctx.me, AUTH.MASTER_DATA_PARENTS) ? (
      <Link href={`/master-data/parents/${id}`} className="font-medium hover:text-nq-acc hover:underline">
        {name}
      </Link>
    ) : (
      <span className="font-medium">{name}</span>
    ),
  };
}

/** Several names in one cell: each one filters on its own, and they read as one line in Excel. */
const namesCell = (names: string[]) => ({ value: names, text: names.join(", "), show: names.join(", ") });

const yesNo = (b: boolean) => ({ value: b ? "Yes" : "No", show: b ? "Yes" : "" });

/** Whole years, for the column Age (it sorts and filters as a number). */
function yearsOf(dob: string | null, today: string): number | null {
  const age = ageOf(dob, today, true);
  return age === null ? null : Number(age.split(" ")[0]);
}

/** The rows of Cared for by that tell who cares for the child now (or last, if the child left). */
const careNow = (rows: CareRow[], today: string) => (openRows(rows, today).length ? openRows(rows, today) : rows);

type ChildLinkRow = {
  child_id: string;
  relationship: Parameters<typeof relationshipLabel>[0]["relationship"];
  relationship_other: string | null;
  parent_guardian: boolean;
  emergency_contact: boolean;
  can_collect: boolean;
  must_not_collect: boolean;
  must_not_collect_note: string | null;
  contacts: { first_name: string; last_name: string; phone: string | null } | null;
};

/** One row per child: who cares for them, their people and every answer of the Child Registration Form. */
async function childrenReport(ctx: ReportContext): Promise<ReportData> {
  const children = await readChildren(ctx.me);
  const ids = children.map((c) => c.id);
  const supabase = await createClient();
  const [form, answers, links] = await Promise.all([
    effectiveForm("child", ctx.serviceId),
    formAnswers("child_forms", "child_id", ids),
    ids.length
      ? supabase
          .from("child_contacts")
          .select(
            "child_id, relationship, relationship_other, parent_guardian, emergency_contact, can_collect, must_not_collect, must_not_collect_note, contacts(first_name, last_name, phone)",
          )
          .in("child_id", ids)
          .order("created_at")
      : null,
  ]);
  if (links?.error) throw new Error(`Could not read the people of the children: ${links.error.message}`);
  const linkRows = ((links?.data ?? []) as unknown as ChildLinkRow[]).filter((l) => l.contacts);
  const questions = formColumns(form.content, ["first_name", "last_name", "date_of_birth"]);
  const day = (d: string | null) => (d ? formatDate(d, ctx.dateFormat, ctx.timeZone) : "");

  const count = { active: 0, starting: 0, leaving: 0, left: 0, none: 0, noEmergency: 0 };
  const rows: ListRow[] = children.map((c) => {
    count[c.status] += 1;
    const now = careNow(c.care, ctx.today);
    const mine = linkRows.filter((l) => l.child_id === c.id);
    const names = (pick: (l: ChildLinkRow) => boolean, phone = false) =>
      mine.filter(pick).map((l) => {
        const name = `${l.contacts!.first_name} ${l.contacts!.last_name}`.trim();
        return phone && l.contacts!.phone ? `${name} (${l.contacts!.phone})` : name;
      });
    const emergency = names((l) => l.emergency_contact, true);
    if (emergency.length === 0 && c.status !== "left") count.noEmergency += 1;
    const notCollect = mine.filter((l) => l.must_not_collect);
    const status = CHILD_STATUS[c.status];
    const age = ageOf(c.dateOfBirth, ctx.today, true);
    const a = answers.get(c.id) ?? {};
    const started = c.care.map((r) => r.startsOn).sort()[0] ?? null;
    const lastDay = c.status === "leaving" || c.status === "left" ? c.statusDay : null;

    const cells: ListRow["cells"] = {
      child: childCell(ctx, c.id, fullName(c), c.parents.join(", ")),
      archived: { value: c.archived ? "Yes" : "No" },
      dob: dateCell(ctx, c.dateOfBirth),
      age: { value: yearsOf(c.dateOfBirth, ctx.today), show: age ?? "", text: age ?? "" },
      status: { ...pill(status.label, status.tone), text: status.label },
      educators: namesCell([...new Set(now.map((r) => r.educatorName))]),
      days: { value: daysText([...new Set(now.flatMap((r) => r.days))]) || null },
      parents: namesCell(c.parents),
      emergency: namesCell(emergency),
      needs: namesCell(c.needs.map((n) => NEEDS.find((x) => x.key === n.need)?.label ?? n.need)),
      mustNotCollect: {
        ...namesCell(notCollect.map((l) => `${l.contacts!.first_name} ${l.contacts!.last_name}`.trim())),
        show: notCollect.length ? (
          <span className="font-medium text-nq-bad">
            {notCollect.map((l) => `${l.contacts!.first_name} ${l.contacts!.last_name}`.trim()).join(", ")}
          </span>
        ) : (
          ""
        ),
      },
      // Only in Export to Excel, until the person shows them with Columns.
      needsSince: {
        value:
          c.needs
            .map((n) => `${NEEDS.find((x) => x.key === n.need)?.label ?? n.need}: ${day(n.since)}`)
            .join(" · ") || null,
      },
      canCollect: namesCell(names((l) => l.can_collect)),
      mustNotCollectNote: {
        value: notCollect.map((l) => l.must_not_collect_note).filter(Boolean).join(" · ") || null,
      },
      care: {
        value:
          c.care
            .map((r) =>
              [
                r.educatorName,
                daysText(r.days),
                hoursText(r.startTime, r.endTime),
                `from ${day(r.startsOn)}`,
                r.endsOn ? `until ${day(r.endsOn)}` : "",
              ]
                .filter(Boolean)
                .join(" "),
            )
            .join(" · ") || null,
      },
      started: dateCell(ctx, started),
      lastDay: dateCell(ctx, lastDay),
    };
    for (const f of questions) {
      const v = a[f.key];
      cells[`q_${f.key}`] = answerCell(ctx, f, v);
    }
    return { id: c.id, cells };
  });

  return {
    kpis: [
      { label: children.length === 1 ? "child" : "children", value: children.length },
      { label: "active", value: count.active, tone: "ok" },
      { label: "starting", value: count.starting, tone: "accent" },
      { label: "leaving", value: count.leaving, tone: "warn" },
      { label: "without an educator", value: count.none, tone: "bad" },
      { label: "without an emergency contact", value: count.noEmergency, tone: "bad" },
      { label: "needing a document", value: children.filter((c) => c.needs.length > 0).length, tone: "warn" },
    ],
    columns: [
      { key: "child", label: "Child" },
      { key: "archived", label: "Archived", exportOnly: true },
      { key: "dob", label: "Date of birth", type: "date" },
      { key: "age", label: "Age", type: "number" },
      { key: "status", label: "Status" },
      { key: "educators", label: "Educators" },
      { key: "days", label: "Days" },
      { key: "parents", label: "Parents and guardians" },
      { key: "emergency", label: "Emergency contacts" },
      { key: "mustNotCollect", label: "Must not collect" },
      { key: "needs", label: "Documents it needs" },
      { key: "needsSince", label: "Needed since", exportOnly: true },
      { key: "canCollect", label: "Can collect", exportOnly: true },
      { key: "mustNotCollectNote", label: "Must not collect: why", exportOnly: true },
      { key: "care", label: "Cared for by", exportOnly: true },
      { key: "started", label: "Started", type: "date", exportOnly: true },
      { key: "lastDay", label: "Last day", type: "date", exportOnly: true },
      ...questions.map((f): ListColumn => ({ key: `q_${f.key}`, label: f.label, type: f.type === "date" ? "date" : undefined, exportOnly: true })),
    ],
    rows,
    noun: ["child", "children"],
    empty: "No children yet.",
  };
}

function appState(login: AppLogin, email: string | null): { label: string; tone: Tone } {
  if (login.state === "in") return { label: "In the app", tone: "ok" };
  if (login.state === "invited") return { label: "Invited", tone: "warn" };
  if (!email) return { label: "No email", tone: "bad" };
  return { label: "Not invited", tone: "neutral" };
}

/**
 * One row per adult and child (the ticks are of each child: the same mother can be an emergency contact of one child
 * and not of another), with every answer of the Parent Registration Form. An adult without children: one row.
 */
async function parentsReport(ctx: ReportContext): Promise<ReportData> {
  const people = await readContacts(ctx.me);
  const childIds = [...new Set(people.flatMap((p) => p.children.map((c) => c.childId)))];
  const [form, answers, care] = await Promise.all([
    effectiveForm("contact", ctx.serviceId),
    formAnswers("contact_forms", "contact_id", people.map((p) => p.id)),
    careOf(childIds),
  ]);
  const questions = formColumns(form.content, ["first_name", "last_name", "phone", "email"]);
  const count = { parents: 0, in: 0, invited: 0, notIn: 0, mustNot: 0 };
  const rows: ListRow[] = [];
  for (const p of people) {
    const name = fullName(p);
    const app = appState(p.login, p.email);
    if (p.isParent) {
      count.parents += 1;
      if (p.login.state === "in") count.in += 1;
      else if (p.login.state === "invited") count.invited += 1;
      else count.notIn += 1;
    }
    const a = answers.get(p.id) ?? {};
    const own: ListRow["cells"] = {
      person: adultCell(ctx, p.id, name, [p.email, p.phone].filter(Boolean).join(" ")),
      archived: { value: p.archived ? "Yes" : "No" },
      phone: { value: p.phone },
      app: { ...pill(app.label, app.tone), text: app.label },
      email: { value: p.email },
      appSince: p.login.state === "none" ? { value: null } : dateCell(ctx, p.login.since.slice(0, 10)),
    };
    for (const f of questions) {
      const v = a[f.key];
      own[`q_${f.key}`] = answerCell(ctx, f, v);
    }
    const links = p.children.length ? p.children : [null];
    for (const c of links) {
      if (c?.link.mustNotCollect) count.mustNot += 1;
      const status = c ? childStatus(care.get(c.childId) ?? [], ctx.today) : null;
      const label = status ? CHILD_STATUS[status.status] : null;
      const cells: ListRow["cells"] = {
        ...own,
        child: c ? childCell(ctx, c.childId, fullName(c)) : { value: null, show: <span className="text-nq-ink3">No children</span> },
        childStatus: label ? { ...pill(label.label, label.tone), text: label.label } : { value: null },
        relationship: { value: c ? relationshipLabel(c.link) : null },
        livesWith: c ? yesNo(c.link.livesWith) : { value: null },
        mustNotCollect: c?.link.mustNotCollect
          ? { value: "Yes", show: <span className="font-medium text-nq-bad">Must not collect</span> }
          : { value: c ? "No" : null, show: "" },
        mustNotCollectNote: { value: c?.link.mustNotCollectNote ?? null },
        childLastDay: dateCell(ctx, status && (status.status === "leaving" || status.status === "left") ? status.day : null),
      };
      for (const t of TICKS) cells[t.key] = c ? yesNo(c.link[t.key]) : { value: null };
      rows.push({ id: `${p.id}:${c?.childId ?? "none"}`, cells });
    }
  }

  return {
    kpis: [
      { label: people.length === 1 ? "person" : "people", value: people.length },
      { label: "parents and guardians", value: count.parents },
      { label: "in the app", value: count.in, tone: "ok" },
      { label: "invited, not accepted", value: count.invited, tone: "warn" },
      { label: "parents not in the app", value: count.notIn, tone: "bad" },
      { label: "must not collect", value: count.mustNot, tone: "bad" },
    ],
    columns: [
      { key: "person", label: "Person" },
      { key: "archived", label: "Archived", exportOnly: true },
      { key: "child", label: "Child" },
      { key: "childStatus", label: "Child's status" },
      { key: "relationship", label: "Relationship" },
      ...TICKS.map((t): ListColumn => ({ key: t.key, label: t.short })),
      { key: "mustNotCollect", label: "Must not collect" },
      { key: "phone", label: "Phone" },
      { key: "app", label: "App" },
      // Only in Export to Excel, until the person shows them with Columns.
      { key: "email", label: "Email", exportOnly: true },
      { key: "livesWith", label: "Lives with the child", exportOnly: true },
      { key: "mustNotCollectNote", label: "Must not collect: why", exportOnly: true },
      { key: "childLastDay", label: "Child's last day", type: "date", exportOnly: true },
      { key: "appSince", label: "Invited or in the app since", type: "date", exportOnly: true },
      ...questions.map((f): ListColumn => ({ key: `q_${f.key}`, label: f.label, type: f.type === "date" ? "date" : undefined, exportOnly: true })),
    ],
    rows,
    noun: ["row", "rows"],
    empty: "No parents or contacts yet.",
  };
}

const LOADERS: Record<string, (ctx: ReportContext, people: TeamPerson[]) => Promise<ReportData>> = {
  "team-documents": teamDocuments,
  "who-works-with-whom": teamLinks,
  "digital-devices": digitalDevices,
  children: childrenReport,
  parents: parentsReport,
};

/** The data of a report for the person logged in; null if the report has no data yet. */
export async function reportData(slug: string, ctx: ReportContext): Promise<ReportData | null> {
  const load = LOADERS[slug];
  if (!load) return null;
  return load(ctx, await peopleICheck(ctx.me));
}
