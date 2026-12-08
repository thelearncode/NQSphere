import type { MenuIconName } from "@/components/app-shell/icons";

// Calendar: what has a date, on its day (docs/base-calendario.md). Two kinds of things:
//   - Due dates (part 1, Irene, 06/12/2026): from the menus, calculated when the calendar opens, never stored
//     (Decidido 22/11/2026), all day, read only.
//   - Appointments (part 2): the person's own and the ones she is invited to; stored (tables appointments and
//     appointment_guests), with an optional time.
// Each person sees only her own (Irene, 06/12/2026): what is her team's is in To do and in the lists.

/** The kinds of things on the calendar. Compliance visits and the rest come with their menus. */
export type CalendarKind = "due" | "meeting" | "programming" | "other";

/** The kinds of an appointment, in the order of the "Kind" question of the form. */
export const APPOINTMENT_KINDS = ["meeting", "programming", "other"] as const;
export type AppointmentKind = (typeof APPOINTMENT_KINDS)[number];
export const isAppointmentKind = (v: unknown): v is AppointmentKind => (APPOINTMENT_KINDS as readonly unknown[]).includes(v);

/** When to remind the person (To do shows it from then on). */
export const REMINDERS = ["none", "hour", "day"] as const;
export type Reminder = (typeof REMINDERS)[number];
export const isReminder = (v: unknown): v is Reminder => (REMINDERS as readonly unknown[]).includes(v);
export const REMINDER_TEXT: Record<Reminder, string> = { none: "No reminder", hour: "1 hour before", day: "1 day before" };

/** The limits of the text of an appointment. */
export const TITLE_MAX = 120;
export const PLACE_MAX = 200;
export const NOTE_MAX = 1000;

export type Answer = "waiting" | "accepted" | "declined";

export type Guest = { id: string; name: string; answer: Answer };

/** What only an appointment has. Times are "HH:MM" in the service's time zone; both null = all day. */
export type AppointmentInfo = {
  /** The record: the id of the CalendarItem is "appointment:<id>". */
  id: string;
  kind: AppointmentKind;
  startTime: string | null;
  endTime: string | null;
  place: string;
  note: string;
  remind: Reminder;
  /** She made it. */
  mine: boolean;
  organiser: string;
  /** Her answer when she is invited; null when she is the organiser. */
  myAnswer: Answer | null;
  guests: Guest[];
  /** The appointment is a meeting of Meetings and Decisions: it is changed there, and its minutes are read from here. */
  meeting?: { id: string; shared: boolean; manages: boolean };
};

/** One thing on the calendar, as a menu (or the appointments) gives it. */
export type CalendarItem = {
  /** Unique and stable: the source key and the record. */
  id: string;
  kind: CalendarKind;
  /** YYYY-MM-DD. */
  date: string;
  /** Short, so it fits in a day of the month: "WWC expires", "Mia: WWC expires". */
  title: string;
  /** One more line in its window, optional: "A new one is being checked". */
  detail?: string;
  /** Where a due date comes from, when the label of its menu entry would not say it ("My actions"). */
  from?: string;
  /** The button of a due date's window: "Upload the new one", "Open". */
  action: string;
  /** Where the button goes: the menu it comes from. */
  href: string;
  /** Only an appointment. */
  appointment?: AppointmentInfo;
};

/** A thing ready to show: with the menu entry it comes from (its label and icon). */
export type CalendarEntry = CalendarItem & { entryLabel: string; entryIcon: MenuIconName };

export type CalendarList = { entries: CalendarEntry[]; failed: string[] };

/** "09:30:00" -> "09:30". */
export const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : null);
