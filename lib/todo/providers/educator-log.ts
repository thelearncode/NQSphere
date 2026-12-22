import "server-only";
import { formatDate } from "@/lib/date-format";
import { readMyTasks, readSituationsToConfirm } from "@/lib/educator-log/read";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the educator log (docs/base-notas-educadora.md). Two things, both in the Calendar entry:
//  - what a coordinator asked this person to do (the educator's own to dos; the Non-compliance ones will come the same way);
//  - the Situations this person wrote whose date has passed: confirm they are over and close them (Irene, 21/12/2026).

export const educatorTasksTodo: TodoProvider = {
  key: "educator-tasks",
  entryKey: "calendar",
  // Her to dos from the coordinators already are the rows of Follow-up (the table educator_tasks): not asked twice.
  forPerson: { how: "elsewhere" },
  async load({ user, today, timeZone }) {
    if (!user.service) return [];
    const [tasks, situations] = await Promise.all([readMyTasks(user.id), readSituationsToConfirm(user.id, today)]);
    const mine = tasks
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
    const toConfirm = situations.map(
      (s): TodoItem => ({
        id: `educator-situation:${s.id}`,
        urgency: "orange",
        title: `Confirm it is over: ${s.title}`,
        detail: `${s.educatorName} · situation until ${formatDate(s.untilOn, user.profile.dateFormat, timeZone)}`,
        action: "Review",
        href: `/master-data/the-team/${s.educatorId}#follow-up`,
        due: s.untilOn,
      }),
    );
    return [...mine, ...toConfirm];
  },
};
