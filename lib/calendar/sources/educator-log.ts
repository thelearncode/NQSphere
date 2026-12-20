import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import { readMyTasks } from "@/lib/educator-log/read";

// The day each to do a coordinator set for me is due (docs/base-notas-educadora.md). It belongs to the Calendar, so
// everyone with a Calendar gets it.
export const myEducatorTaskDates: CalendarSource = {
  key: "educator-tasks",
  entryKey: "calendar",
  async load({ user }) {
    if (!user.service) return [];
    return (await readMyTasks(user.id))
      .filter((t) => !t.doneAt && t.due)
      .map((t) => ({
        id: `educator-tasks:${t.id}`,
        kind: "due" as const,
        date: t.due!,
        title: t.title,
        from: `Set by ${t.sourceLabel || t.createdByName}`,
        action: "Open",
        href: "/calendar/my-to-dos",
      }));
  },
};
