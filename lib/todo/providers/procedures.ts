import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { readOverview } from "@/lib/procedures/overview";
import { REVIEW_SOON_DAYS } from "@/lib/procedures/types";
import { addDays } from "@/lib/policies/types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of Procedures (docs/base-procedimientos.md), for who manages them:
//   - A procedure the service wrote reaches its review date: one row each (red once overdue).
// What the app changes in its own procedures waits for NQSphere, not for the service (Irene, 13/12/2026).

export const proceduresTodo: TodoProvider = {
  key: "procedures",
  entryKey: "procedures",
  needs: AUTH.GOVERNANCE_PROCEDURES_MANAGE,
  async load({ user, today }) {
    if (!user.service) return [];
    const soon = addDays(today, REVIEW_SOON_DAYS);
    return (await readOverview(user.service.id, true)).flatMap((p): TodoItem[] => {
      if (!p.published || p.row?.archived) return [];
      const due = p.appKey ? null : p.row?.reviewDate;
      if (!due || due > soon) return [];
      return [
        {
          id: `procedures:review:${p.ref}`,
          urgency: due <= today ? "red" : "orange",
          title: "Review a procedure",
          detail: p.title,
          action: "Review",
          href: `/governance/procedures/${p.ref}/edit`,
          due,
        },
      ];
    });
  },
};
