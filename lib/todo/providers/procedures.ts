import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { readOverview } from "@/lib/procedures/overview";
import { REVIEW_SOON_DAYS } from "@/lib/procedures/types";
import { addDays } from "@/lib/policies/types";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of Procedures (docs/base-procedimientos.md), for who manages them:
//   - The app changed something a published procedure says: one row each.
//   - A procedure the service wrote reaches its review date: one row each (red once overdue).

export const proceduresTodo: TodoProvider = {
  key: "procedures",
  entryKey: "procedures",
  needs: AUTH.GOVERNANCE_PROCEDURES_MANAGE,
  async load({ user, today }) {
    if (!user.service) return [];
    const soon = addDays(today, REVIEW_SOON_DAYS);
    return (await readOverview(user.service.id, true)).flatMap((p): TodoItem[] => {
      if (!p.published || p.row?.archived) return [];
      if (p.changes) {
        return [
          {
            id: `procedures:change:${p.ref}`,
            urgency: "orange",
            title: "The app changed: review the procedure",
            detail: p.title,
            action: "Review",
            href: `/governance/procedures/${p.ref}/edit`,
          },
        ];
      }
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
