import type { CalendarKind } from "@/lib/calendar/types";

// The kinds of things on the calendar and their colours (mockup docs/mockups/koolanga-educator-calendar.html).
// Due dates are orange, like the warnings; the appointments have their own colour.

export type KindStyle = { label: string; sub: string; text: string; bg: string; fill: string; border: string };

export const KINDS: Record<CalendarKind, KindStyle> = {
  due: {
    label: "Due dates",
    sub: "Renewals and expiry dates from your menus",
    text: "text-nq-warn",
    bg: "bg-nq-warnbg",
    fill: "bg-nq-warnfill",
    border: "border-nq-warnfill",
  },
  meeting: {
    label: "Meetings",
    sub: "Appointments with other people",
    text: "text-nq-acc",
    bg: "bg-nq-accbg",
    fill: "bg-nq-acc",
    border: "border-nq-acc",
  },
  programming: {
    label: "Programming",
    sub: "Planning time",
    text: "text-[#993556]",
    bg: "bg-[#FBEAF0]",
    fill: "bg-[#D4537E]",
    border: "border-[#D4537E]",
  },
  other: {
    label: "Other",
    sub: "Anything else",
    text: "text-[#0F6E56]",
    bg: "bg-[#E1F5EE]",
    fill: "bg-[#1D9E75]",
    border: "border-[#1D9E75]",
  },
};

export const KIND_KEYS = Object.keys(KINDS) as CalendarKind[];

/** "Meetings" -> "Meeting": the name of ONE of them. */
export const kindName = (k: CalendarKind) => KINDS[k].label.replace(/s$/, "");
