import Link from "next/link";
import { HeartPulse } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import {
  boxState,
  outcomeLabel,
  periodText,
  statusOf,
  STATUS_LABELS,
  TODAY_LABELS,
  todayState,
  whenText,
} from "@/lib/medication/model";
import { nowIn, type MedicationForm } from "@/lib/medication/read";
import { Pill } from "@/components/app-shell/page-parts";
import type { ListColumn, ListRow } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";

// The columns and rows of the Medication list (docs/base-medication.md, NQSphere), for every role.

/** The next thing this person does with a form; it opens the form with that window. */
function nextAction(f: MedicationForm, today: string): { label: string; open: string } | null {
  const status = statusOf(f, today);
  if (status === "archived") return null;
  if (f.role === "parent") {
    return f.signedDay ? { label: "Last dose at home", open: "home" } : { label: "Sign", open: "sign" };
  }
  if (f.role !== "carer") return null;
  const box = boxState(f, today);
  if (status === "waiting") return { label: f.askedContactId ? "Remind" : "Get it signed", open: f.askedContactId ? "ask" : "" };
  if (box.state === "none") return { label: "Receive", open: "receive" };
  if (box.state === "expired") return { label: "Receive new box", open: "receive" };
  return { label: f.schedule.how === "set_days" ? "Give dose" : "Record a dose", open: "dose" };
}

export const formHref = (id: string, open = "") => `/care/medication/${id}${open ? `?do=${open}` : ""}`;

export function activeColumns(parentOnly: boolean, showEducator: boolean): ListColumn[] {
  return [
    { key: "child", label: "Child" },
    ...(showEducator ? [{ key: "educator", label: "Educator" }] : []),
    { key: "medicine", label: "Medicine" },
    { key: "when", label: "When" },
    { key: "period", label: "Period", type: "date" as const },
    parentOnly ? { key: "last", label: "Last dose" } : { key: "today", label: "Today" },
    { key: "status", label: "Status" },
    ...(parentOnly ? [] : [{ key: "box", label: "Medication" }]),
    { key: "action", label: "", align: "right" as const },
  ];
}

export function activeRows(me: CurrentUser, forms: MedicationForm[], today: string): ListRow[] {
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const day = (d: string) => formatDate(d, fmt, timeZone);
  const now = nowIn(timeZone);
  return forms.map((f) => {
    const s = f.schedule;
    const status = statusOf(f, today);
    const box = boxState(f, today);
    const state = todayState(f, today, now, day);
    const action = nextAction(f, today);
    const boxText =
      box.state === "none"
        ? "Not received"
        : box.state === "expired"
          ? "Expired"
          : box.state === "soon"
            ? `Expires in ${box.days} days`
            : "Received";
    const last = f.doseRows[0];
    const lastText = last ? `${day(last.day)} ${last.time} · ${outcomeLabel(last.outcome).toLowerCase()}` : "";
    return {
      id: f.id,
      cells: {
        child: {
          value: f.childName,
          show: (
            <Link href={formHref(f.id)} className="font-medium">
              {f.childName}
            </Link>
          ),
        },
        educator: { value: f.educators },
        medicine: {
          value: s.medicine,
          also: s.purpose,
          show: (
            <span className="flex items-center gap-1.5">
              {s.how === "if_needed" && <HeartPulse className="size-4 shrink-0 text-nq-bad" strokeWidth={1.75} aria-label="Only if needed" />}
              {s.medicine}
            </span>
          ),
        },
        when: { value: whenText(s) },
        period: { value: s.start, text: periodText(s, day), show: periodText(s, day) },
        today: {
          value: TODAY_LABELS[state.key],
          also: state.text,
          text: state.text,
          show: state.key === "none" ? <span className="text-nq-ink3">—</span> : <Pill tone={state.tone}>{state.text}</Pill>,
        },
        last: { value: lastText || null, show: lastText || <span className="text-nq-ink3">—</span> },
        status: {
          value: STATUS_LABELS[status],
          show: <Pill tone={status === "signed" ? "ok" : "warn"}>{STATUS_LABELS[status]}</Pill>,
        },
        box: {
          value: boxText,
          show: <Pill tone={box.state === "ok" ? "ok" : box.state === "soon" ? "warn" : box.state === "expired" ? "bad" : "neutral"}>{boxText}</Pill>,
        },
        action: {
          show: action ? (
            <Button asChild size="sm" variant={action.open === "dose" && state.key !== "if_needed" ? "default" : "outline"}>
              <Link href={formHref(f.id, action.open)}>{action.label}</Link>
            </Button>
          ) : null,
        },
      },
    };
  });
}
