import { addDays, weekdayOf } from "@/lib/calendar/days";
import type { Answers, FormContent, SectionDef } from "@/lib/forms/types";

// The rules of Care -> Medication (docs/base-medication.md, NQSphere; Irene, 13/12/2026: "monta medicacion"). Pure: the
// screens, the server and To do use the same ones. One form = one child, one medicine, one period, signed once; then it
// is received, and each dose is a row of its own.

export const MEDICATION_KIND = "medication";

/** When a section of the form is asked (FormKind.moments). */
export const MOMENT = { form: "form", receipt: "receipt", dose: "dose" } as const;
export type Moment = (typeof MOMENT)[keyof typeof MOMENT];

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** A dose is late this long after its time. */
const LATE_MINUTES = 30;
/** A box that expires within this many days is "expiring". */
const SOON_DAYS = 30;
/** How far back a dose with no record is still asked for. */
export const MISSED_DAYS = 14;

export type Schedule = {
  medicine: string;
  purpose: string;
  prescribed: boolean;
  /** The expiry written on the form; the box received says it for sure. */
  expiry: string | null;
  how: "set_days" | "if_needed";
  days: string[];
  start: string;
  /** Only set days. */
  end: string | null;
  dosage: string;
  timesText: string;
  /** The hours of the form (on set days); none if only if needed. */
  times: string[];
  /** Doses a day (set days), or the most in a day (only if needed). */
  perDay: number;
  method: string;
  instructions: string;
  lastHome: string;
};

const text = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string).trim() : "");


export function scheduleOf(answers: Answers): Schedule {
  const how = answers.how === "if_needed" ? "if_needed" : "set_days";
  // On set days: the hours written in the form ("times", "08:00"). Only if needed: no hours.
  const times = how === "set_days" && Array.isArray(answers.times) ? (answers.times as string[]) : [];
  return {
    medicine: text(answers, "medicine") || "Medicine",
    purpose: text(answers, "purpose"),
    prescribed: answers.prescribed === "yes",
    expiry: text(answers, "expiry_date") || null,
    how,
    days: Array.isArray(answers.days) ? (answers.days as string[]) : [],
    start: text(answers, "start_date"),
    end: how === "set_days" ? text(answers, "end_date") || null : null,
    dosage: text(answers, "dosage"),
    timesText: times.join(", "),
    times,
    // The doses of a day are the hours of the form. Only if needed: no maximum, it is an emergency (Irene, 16/12/2026).
    perDay: how === "if_needed" ? 0 : times.length,
    method: text(answers, "method"),
    instructions: text(answers, "instructions"),
    lastHome: text(answers, "last_home"),
  };
}

/** What the form says is wrong between its answers (each answer on its own is checked by the forms engine). */
export function scheduleProblem(answers: Answers): string | null {
  const s = scheduleOf(answers);
  if (s.end && s.end < s.start) return "The last day is before the first one.";
  if (s.how === "set_days" && s.end && addDays(s.start, 366) < s.end) return "The period can't be longer than a year.";
  if (s.how === "if_needed") return null;
  if (s.times.length < 1) return "Write at least one time to give it.";
  if (s.times.length > 24) return "At most 24 times a day.";
  return null;
}

/** "Mon to Fri", "Mon, Tue, Thu". */
export function weekdaysText(days: string[]): string {
  const idx = DAY_KEYS.map((k, i) => (days.includes(k) ? i : -1)).filter((i) => i >= 0);
  if (idx.length === 7) return "Every day";
  const inARow = idx.length > 2 && idx.every((d, i) => i === 0 || d === idx[i - 1] + 1);
  if (inARow) return `${DAY_SHORT[idx[0]]} to ${DAY_SHORT[idx[idx.length - 1]]}`;
  return idx.map((i) => DAY_SHORT[i]).join(", ");
}

export function whenText(s: Schedule): string {
  if (s.how === "if_needed") return s.timesText ? `If needed: ${s.timesText}` : "If needed";
  return [weekdaysText(s.days), s.timesText].filter(Boolean).join(" · ");
}

export function periodText(s: Schedule, day: (d: string) => string): string {
  if (!s.start) return "";
  if (s.how === "if_needed") return `From ${day(s.start)}`;
  return !s.end || s.end === s.start ? day(s.start) : `${day(s.start)} – ${day(s.end)}`;
}

/** The sentence the parent signs: it says the period and the days. */
export function authorisationText(o: { signer: string; child: string; service: string; schedule: Schedule; day: (d: string) => string }): string {
  const s = o.schedule;
  const when =
    s.how === "if_needed"
      ? `only if needed, from ${o.day(s.start)} while the box is valid`
      : s.end && s.end !== s.start
        ? `from ${o.day(s.start)} to ${o.day(s.end)}, ${weekdaysText(s.days)}`
        : `on ${o.day(s.start)}`;
  return `I, ${o.signer}, authorise the educators of ${o.service} to give this medicine to ${o.child} as written above, ${when}.`;
}

// ---- The state of a form

export type Outcome = "given" | "refused" | "not_given";
export const OUTCOMES: { key: Outcome; label: string }[] = [
  { key: "given", label: "Given" },
  { key: "refused", label: "Refused" },
  { key: "not_given", label: "Not given" },
];
export const outcomeLabel = (o: string) => OUTCOMES.find((x) => x.key === o)?.label ?? o;

/** What the rules need of a form and its rows. */
export type FormFacts = {
  schedule: Schedule;
  signedDay: string | null;
  /** Verbal authorisation in an emergency: doses can be given; the signature is still asked. */
  verbalDay: string | null;
  closed: { reason: "replaced" | "stopped"; day: string } | null;
  /** The expiry on the box received last; null = nothing received. */
  boxExpiry: string | null;
  /** The day of the first box received; no dose is "missed" before it. */
  receivedDay: string | null;
  doses: { day: string; outcome: Outcome }[];
};

export type Status = "waiting" | "verbal" | "signed" | "archived";
export const STATUS_LABELS: Record<Status, string> = {
  waiting: "Waiting for signatures",
  verbal: "Verbal authorisation",
  signed: "Signed",
  archived: "Archived",
};

export function statusOf(f: FormFacts, today: string): Status {
  if (f.closed) return "archived";
  if (f.schedule.how === "set_days" && f.schedule.end && f.schedule.end < today) return "archived";
  if (f.signedDay) return "signed";
  return f.verbalDay ? "verbal" : "waiting";
}

/**
 * The status as it shows. While the medicine is not there (never received, or the box expired) a signed form is not
 * done: it shows as an alert, in red (Irene, 22/12/2026).
 */
export function statusShown(f: FormFacts, today: string): { label: string; tone: "bad" | "warn" | "ok" | "neutral" } {
  const status = statusOf(f, today);
  if (status === "archived") return { label: STATUS_LABELS.archived, tone: "neutral" };
  // Without a signature, that is what the status says; the medicine shows in its own column.
  if (status !== "waiting") {
    const box = boxState(f, today).state;
    if (box === "none") return { label: "Medicine not received", tone: "bad" };
    if (box === "expired") return { label: "Medicine expired", tone: "bad" };
  }
  return { label: STATUS_LABELS[status], tone: status === "signed" ? "ok" : "warn" };
}

export function archivedWhy(f: FormFacts): string {
  if (f.closed?.reason === "replaced") return "Replaced by a new form";
  if (f.closed?.reason === "stopped") return "Archived by hand";
  return "Period ended";
}

export const dayKeyOf = (day: string) => DAY_KEYS[weekdayOf(day)];

/** A day of the schedule (set days only). */
export function isSetDay(s: Schedule, day: string): boolean {
  return s.how === "set_days" && day >= s.start && Boolean(s.end) && day <= s.end! && s.days.includes(dayKeyOf(day));
}

export type BoxState = { state: "none" | "ok" | "soon" | "expired"; days: number; expiry: string | null };

const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function boxState(f: FormFacts, today: string): BoxState {
  if (!f.boxExpiry) return { state: "none", days: 0, expiry: null };
  const days = between(today, f.boxExpiry);
  return { state: days < 0 ? "expired" : days <= SOON_DAYS ? "soon" : "ok", days, expiry: f.boxExpiry };
}

/**
 * The set days of the last two weeks with fewer rows than doses: forgotten records, or doses not noted. Only days with
 * the medicine there: from the first box received until the box expires (before and after, "Not received" and "Expired"
 * are what is missing, and no dose can be recorded as given).
 */
export function missedDays(f: FormFacts, today: string): string[] {
  const s = f.schedule;
  const authorised = f.signedDay ?? f.verbalDay;
  if (!authorised || !f.receivedDay || s.how !== "set_days") return [];
  const first = [s.start, authorised, f.receivedDay, addDays(today, -MISSED_DAYS)].sort()[3];
  const out: string[] = [];
  for (let day = first; day < today; day = addDays(day, 1)) {
    if ((f.closed && day >= f.closed.day) || (f.boxExpiry && day > f.boxExpiry)) break;
    if (!isSetDay(s, day)) continue;
    if (f.doses.filter((d) => d.day === day).length < s.perDay) out.push(day);
  }
  return out;
}

export type TodayKey = "late" | "due" | "missed" | "done" | "starts" | "if_needed" | "none";
/** The value the list filters by (and To do links to). */
export const TODAY_LABELS: Record<TodayKey, string> = {
  late: "Late",
  due: "Due",
  missed: "Not recorded",
  done: "Recorded",
  starts: "Not started",
  if_needed: "If needed",
  none: "Nothing today",
};

export type TodayState = { key: TodayKey; text: string; tone: "bad" | "warn" | "ok" | "neutral" };

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function todayState(f: FormFacts, today: string, now: string, day: (d: string) => string): TodayState {
  const s = f.schedule;
  const status = statusOf(f, today);
  const none: TodayState = { key: "none", text: "—", tone: "neutral" };
  if (status === "archived") return none;
  const rows = f.doses.filter((d) => d.day === today).length;
  if (s.start > today) return { key: "starts", text: `Starts ${day(s.start)}`, tone: "neutral" };
  // Nothing is due while nobody has authorised it.
  if (!f.signedDay && !f.verbalDay) return none;
  if (s.how === "if_needed") {
    return { key: "if_needed", text: rows ? `${rows} recorded today` : "If needed", tone: rows ? "ok" : "neutral" };
  }
  if (isSetDay(s, today)) {
    if (rows >= s.perDay) return { key: "done", text: `${rows} of ${s.perDay} recorded`, tone: "ok" };
    const time = s.times[rows];
    const late = Boolean(time) && minutes(now) > minutes(time!) + LATE_MINUTES;
    if (late) return { key: "late", text: `Late (${time})`, tone: "bad" };
    return { key: "due", text: time ? `Due at ${time}` : "Due today", tone: "warn" };
  }
  const missed = missedDays(f, today);
  if (missed.length) {
    return { key: "missed", text: `Not recorded (${day(missed[missed.length - 1])})`, tone: "bad" };
  }
  return none;
}

// ---- Which questions of the design a moment asks

/**
 * The sections of one moment, ready for a sheet of their own. A "Show only if" that looks at a question of the form
 * (the label with the child's name only if prescribed) is settled with the answers of the form.
 */
export function momentContent(content: FormContent, moment: Moment, formAnswers: Answers = {}): FormContent {
  const own = content.sections.filter((s) => (s.moment ?? MOMENT.form) === moment);
  const here = new Set(own.flatMap((s) => s.fields.map((f) => f.key)));
  const sections: SectionDef[] = own.map((s) => ({
    ...s,
    fields: s.fields.flatMap((f) => {
      const cond = f.showIf;
      if (!cond || here.has(cond.field)) return [f];
      if (formAnswers[cond.field] !== cond.equals) return [];
      return [{ ...f, showIf: undefined }];
    }),
  }));
  return { v: 1, sections };
}
