import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { formatDate } from "@/lib/date-format";
import { daysBetween } from "@/lib/documents/types";
import { myTraining } from "@/lib/training/read";
import type { TrainingLine } from "@/lib/training/lines";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the person's own training (docs/base-training.md; calculated now, never stored). What the list asks goes to
// My Training; a course assigned that the list does not ask goes to Courses. One thing, one row. Who checks and follows
// the team: the same provider as Documents (lib/todo/providers/documents.ts).

function row(line: TrainingLine, today: string, write: (day: string) => string): TodoItem {
  const { name, status, item, validUntil } = line;
  const days = validUntil ? daysBetween(today, validUntil) : null;
  const title =
    status.label === "Sent back"
      ? `${name} sent back`
      : status.label === "Overdue"
        ? `${name} is overdue`
        : status.label === "Expired"
          ? `${name} has expired`
          : status.label === "Renew soon" && days !== null
            ? `${name} expires ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}`
            : status.label === "Missing"
              ? `${name} missing`
              : `${name} to do`;
  const how = !line.courseId
    ? "Upload your certificate"
    : item && !item.rule.acceptsCertificate
      ? "Do the course"
      : "Do the course or upload your certificate";
  return {
    id: `training-mine:${line.key}`,
    urgency: status.tone === "bad" ? "red" : "orange",
    title,
    detail: line.due ? `Due ${write(line.due)} · ${how}` : how,
    action: "Open",
    href: "/people/my-training",
    due: line.due ?? validUntil ?? undefined,
  };
}

export const myTrainingTodo: TodoProvider = {
  key: "training-mine",
  entryKey: "my-training",
  async load({ user, today, timeZone }) {
    const training = await myTraining();
    if (!training) return [];
    const write = (day: string) => formatDate(day, user.profile.dateFormat, timeZone);
    return training.lines.filter((l) => l.pending && l.kind !== "course").map((l) => row(l, today, write));
  },
};

export const myCoursesTodo: TodoProvider = {
  key: "courses-mine",
  entryKey: "courses",
  async load({ user, timeZone }) {
    const training = await myTraining();
    if (!training) return [];
    const write = (day: string) => formatDate(day, user.profile.dateFormat, timeZone);
    // Without My Training, what the list asks is shown here too.
    const seesTraining = user.authorizations.has(AUTH.PEOPLE_MY_TRAINING);
    return training.lines
      .filter((l) => l.pending && l.courseId && (l.kind === "course" || !seesTraining))
      .map((l) => ({
        id: `courses-mine:${l.courseId}`,
        urgency: l.status.tone === "bad" ? "red" : "orange",
        title: `${l.status.label === "Overdue" ? "Course overdue" : "Compulsory course"}: ${l.name}`,
        detail: l.due ? `Due ${write(l.due)}` : "Not done yet",
        action: l.open?.startedAt ? "Continue" : "Start",
        href: `/people/courses/${l.courseId}`,
        due: l.due ?? undefined,
      }));
  },
};
