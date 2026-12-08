import { notFound } from "next/navigation";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import type { PrintInput } from "@/lib/forms/print-html";
import { readRecord, type ListView, type RecordView } from "@/lib/forms/records";
import { approvalPrintLines } from "@/lib/forms/approval-lines";
import { recordName } from "@/lib/forms/answers";
import { recordCell, recordColumns } from "@/lib/forms/list-columns";
import { todayIn } from "@/lib/time-zones";
import { STATUS_LABEL } from "@/lib/approvals/kinds";
import { FormSheet, type FormSheetProps } from "@/components/forms/form-sheet";

// The sheet of one record of any master (the professional details of a person, a home...), and the same record for
// the printed file of a person. `about`: who or what the record is about, e.g. ["Educator", "Sarah Jones"]: under the
// title, on screen and on paper.

type About = [string, string] | undefined;

const formatOf = (me: CurrentUser) => me.profile?.dateFormat ?? "dd/mm/yyyy";

/** The lines under the title of the printed sheet ("Printed" is added when it is printed). */
function printLinesOf(record: RecordView, me: CurrentUser, about: About): [string, string][] {
  return [
    ...(about ? [about] : []),
    ...(record.updatedAt
      ? ([["Last changed", formatDate(record.updatedAt, formatOf(me), timeZoneOf(me))]] as [string, string][])
      : []),
  ];
}

export function sheetProps(kindKey: string, recordId: string, record: RecordView, me: CurrentUser, about: About): FormSheetProps {
  const dateFormat = formatOf(me);
  const timeZone = timeZoneOf(me);
  return {
    kindKey,
    recordId,
    title: record.form.kind.sheetTitle,
    subtitle: about ? `${about[0]}: ${about[1]}` : undefined,
    note: record.updatedAt ? `Last changed ${formatDateTime(record.updatedAt, dateFormat, timeZone)}` : "Not filled in yet.",
    serviceName: me.service?.name,
    printLines: printLinesOf(record, me, about),
    content: record.form.content,
    answers: record.answers,
    links: record.links,
    ctx: record.ctx,
    serviceId: record.serviceId,
    canEdit: record.canEdit,
    editSections: record.editSections,
    dateFormat,
    timeZone,
  };
}

/** One record as a printed sheet, for printing several together (the file of a person). */
export function printInputOf(record: RecordView, me: CurrentUser, about: About): PrintInput {
  return {
    title: record.form.kind.sheetTitle,
    serviceName: me.service?.name,
    lines: printLinesOf(record, me, about),
    content: record.form.content,
    answers: record.answers,
    links: record.links,
    ctx: record.ctx,
    dateFormat: formatOf(me),
    timeZone: timeZoneOf(me),
  };
}

/**
 * The records of a list (her animals...) as printed sheets, one per record, archived ones left out (docs/base-animals.md):
 * for printing her file. itemLabel: "Animal".
 */
export function printInputsOfList(list: ListView, me: CurrentUser, about: [string, string], itemLabel: string): PrintInput[] {
  const dateFormat = formatOf(me);
  const timeZone = timeZoneOf(me);
  return list.items
    .filter((i) => !i.archived)
    .map((i) => ({
      title: list.form.kind.sheetTitle,
      serviceName: me.service?.name,
      lines: [
        about,
        [itemLabel, recordName(i.answers, list.shape.nameKey, list.shape.lastNameKey)],
        ["Last changed", formatDate(i.updatedAt, dateFormat, timeZone)],
        ...(list.shape.approval ? approvalPrintLines(i.approval, { dateFormat, timeZone }, list.shape.approval.texts) : []),
      ],
      content: list.form.content,
      answers: i.answers,
      links: list.links,
      ctx: list.ctx,
      dateFormat,
      timeZone,
    }));
}

/**
 * The active records of a list as ONE printed page with a table (Other Adults: "The list, on one page", the register
 * for a compliance visit; docs/base-other-adults.md point 8): the name, the columns of the list and the approval.
 * A service that wants more on paper (the WWC number) marks it "Show in the list" in its design.
 */
export function printListOf(list: ListView, me: CurrentUser, about: [string, string], title: string): PrintInput {
  const dateFormat = formatOf(me);
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const shape = list.shape;
  const columns = recordColumns(list.form.content, shape);
  const active = list.items.filter((i) => !i.archived);
  const approvalText = (i: (typeof active)[number]) => {
    const a = i.approval;
    if (!a?.status) return "Not sent";
    if (a.status === "approved") return [a.approvedBy, a.approvedAt && formatDate(a.approvedAt, dateFormat, timeZone)].filter(Boolean).join(" · ");
    return STATUS_LABEL[a.status].label;
  };
  return {
    title,
    serviceName: me.service?.name,
    lines: [about, ["People", String(active.length)]],
    content: list.form.content,
    answers: {},
    ctx: list.ctx,
    dateFormat,
    timeZone,
    table: {
      headers: ["Name", ...columns.map((c) => c.label), ...(shape.approval ? ["Approved"] : [])],
      rows: active.map((i) => [
        recordName(i.answers, shape.nameKey, shape.lastNameKey),
        ...columns.map((c) => {
          const cell = recordCell(c, i, shape, { dateFormat, timeZone, today });
          return [cell.text, cell.note].filter(Boolean).join(" · ");
        }),
        ...(shape.approval ? [approvalText(i)] : []),
      ]),
      note: "Archived people are left out.",
    },
  };
}

/** Reads the record and draws its sheet. Not found or not visible = the page is not found. */
export async function RecordSheet({
  kindKey,
  recordId,
  me,
  about,
}: {
  kindKey: string;
  recordId: string;
  me: CurrentUser;
  about?: [string, string];
}) {
  const record = await readRecord(kindKey, recordId, me);
  if (!record) notFound();
  return <FormSheet {...sheetProps(kindKey, recordId, record, me, about)} />;
}
