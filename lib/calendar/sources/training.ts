import "server-only";
import { AUTH } from "@/lib/auth/codes";
import type { CalendarSource } from "@/lib/calendar/source";
import type { CalendarItem } from "@/lib/calendar/types";
import type { TrainingLine } from "@/lib/training/lines";
import { myTraining } from "@/lib/training/read";

// Training and courses on the calendar: the day a course is due and the day what the person did expires. The same lines
// as My Training and its To do (lib/training/lines.ts), so they never say different things.

function dates(line: TrainingLine, source: string, href: string): CalendarItem[] {
  const found: CalendarItem[] = [];
  if (line.validUntil) {
    found.push({
      id: `${source}:${line.key}:expires`,
      kind: "due",
      date: line.validUntil,
      title: `${line.name} expires`,
      action: "Open",
      href,
    });
  }
  // A renewal is due the day the last one expires: one date, not two.
  if (line.open && line.due && line.due !== line.validUntil) {
    found.push({
      id: `${source}:${line.key}:due`,
      kind: "due",
      date: line.due,
      title: `${line.name} due`,
      action: line.open.startedAt ? "Continue" : "Open",
      href: line.courseId ? `/people/courses/${line.courseId}` : href,
    });
  }
  return found;
}

export const myTrainingDates: CalendarSource = {
  key: "my-training",
  entryKey: "my-training",
  async load() {
    const training = await myTraining();
    return (training?.lines ?? []).filter((l) => l.kind !== "course").flatMap((l) => dates(l, "my-training", "/people/my-training"));
  },
};

export const myCourseDates: CalendarSource = {
  key: "my-courses",
  entryKey: "courses",
  async load({ user }) {
    const training = await myTraining();
    // Without My Training, what the list asks is shown here too (as in To do).
    const seesTraining = user.authorizations.has(AUTH.PEOPLE_MY_TRAINING);
    return (training?.lines ?? [])
      .filter((l) => l.kind === "course" || (!seesTraining && l.courseId))
      .flatMap((l) => dates(l, "my-courses", "/people/courses"));
  },
};
