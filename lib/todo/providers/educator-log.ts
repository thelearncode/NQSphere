import "server-only";
import { formatDate } from "@/lib/date-format";
import { readMyTasks } from "@/lib/educator-log/read";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the educator log (docs/base-notas-educadora.md): what a coordinator asked this person to do. It belongs to the
// Calendar, like her actions, so everyone with a Calendar gets it. The Non-compliance to dos will come through the same table.

export const educatorTasksTodo: TodoProvider = {
  key: "educator-tasks",
  entryKey: "calendar",
  async load({ user, today, timeZone }) {
    if (!user.service) return [];
    return (await readMyTasks(user.id))
      .filter((t) => !t.doneAt)
      .map(
        (t): TodoItem => ({
          id: `educator-tasks:${t.id}`,
          urgency: t.due && t.due < today ? "red" : "orange",
          title: t.title,
          detail: `Set by ${t.sourceLabel || t.createdByName}${t.due ? ` · by ${formatDate(t.due, user.profile.dateFormat, timeZone)}` : ""}${t.evidence === "required" ? " · photo needed" : ""}`,
          action: "Open",
          href: "/calendar/my-to-dos",
          due: t.due ?? undefined,
        }),
      );
  },
};
