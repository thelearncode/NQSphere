import "server-only";
import type { TodoProvider } from "@/lib/todo/provider";
import { approvalsTodo } from "@/lib/todo/providers/approvals";
import { platformInvitationsTodo, teamInvitationsTodo } from "@/lib/todo/providers/invitations";
import { educatorsWithoutCoordinatorTodo } from "@/lib/todo/providers/team-links";
import { documentsTodo, myDocumentsTodo } from "@/lib/todo/providers/documents";
import { lostDevicesTodo, myDevicesTodo } from "@/lib/todo/providers/digital-devices";
import { myDatesTodos, teamDatesTodo } from "@/lib/todo/providers/list-records";
import { childrenTodo } from "@/lib/todo/providers/children";
import { noticeboardTodo } from "@/lib/todo/providers/noticeboard";
import { helpdeskTodo } from "@/lib/todo/providers/helpdesk";

// EVERY source of To do, in one place (like the menu). A module with things to do adds its provider here: nothing else
// changes (Home, the bell, the menu numbers and the /todo page read them all). docs/base-todo-aprobaciones.md.
export const TODO_PROVIDERS: TodoProvider[] = [
  approvalsTodo,
  platformInvitationsTodo,
  teamInvitationsTodo,
  educatorsWithoutCoordinatorTodo,
  myDocumentsTodo,
  documentsTodo,
  myDevicesTodo,
  lostDevicesTodo,
  // Dates of the lists (expiries, turning 18): docs/base-other-adults.md, docs/base-transport.md point 4.
  ...myDatesTodos,
  teamDatesTodo,
  // Children and Parents: docs/base-ninos-padres.md, point 6.
  childrenTodo,
  // Noticeboard: updates to confirm, and the author's updates sent back or not confirmed (docs/base-updates.md).
  noticeboardTodo,
  // Helpdesk: tickets waiting for her answer, and tickets nobody has taken (docs/base-helpdesk.md, point 13).
  helpdeskTodo,
];
