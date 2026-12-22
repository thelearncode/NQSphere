import "server-only";
import type { TodoProvider } from "@/lib/todo/provider";
import { approvalsTodo } from "@/lib/todo/providers/approvals";
import { platformInvitationsTodo, platformNotInvitedTodo, teamInvitationsTodo, teamNotInvitedTodo } from "@/lib/todo/providers/invitations";
import { educatorsWithoutCoordinatorTodo, nobodyResponsibleTodo } from "@/lib/todo/providers/team-links";
import { documentsTodo, myDocumentsTodo, trainingTodo } from "@/lib/todo/providers/documents";
import { lostDevicesTodo, myDevicesTodo } from "@/lib/todo/providers/digital-devices";
import { myDatesTodos, teamDatesTodo } from "@/lib/todo/providers/list-records";
import { childrenTodo } from "@/lib/todo/providers/children";
import { noticeboardTodo } from "@/lib/todo/providers/noticeboard";
import { appointmentsTodo } from "@/lib/todo/providers/appointments";
import { helpdeskTodo } from "@/lib/todo/providers/helpdesk";
import { myGrowthTodo, teamGrowthTodo } from "@/lib/todo/providers/growth";
import { myCoursesTodo, myTrainingTodo } from "@/lib/todo/providers/training";
import { policyReadsTodo, policyReviewTodo } from "@/lib/todo/providers/policies";
import { invoicesTodo } from "@/lib/todo/providers/invoices";
import { proceduresTodo } from "@/lib/todo/providers/procedures";
import { meetingsTodo, myActionsTodo } from "@/lib/todo/providers/meetings";
import { educatorTasksTodo } from "@/lib/todo/providers/educator-log";
import { weeklyMenuTodo } from "@/lib/todo/providers/weekly-menu";
import { medicationTodo } from "@/lib/todo/providers/medication";
import { carePlansTodos } from "@/lib/todo/providers/care-plans";

// EVERY source of To do, in one place (like the menu). A module with things to do adds its provider here: nothing else
// changes (Home, the bell, the menu numbers and the /todo page read them all). docs/base-todo-aprobaciones.md.
export const TODO_PROVIDERS: TodoProvider[] = [
  approvalsTodo,
  platformInvitationsTodo,
  teamInvitationsTodo,
  platformNotInvitedTodo,
  teamNotInvitedTodo,
  educatorsWithoutCoordinatorTodo,
  // Every coordinator of an educator said No to a kind of work: nobody would be told (docs/base-the-team.md, 21/12/2026).
  nobodyResponsibleTodo,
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
  // Calendar: invitations to answer and the reminders of appointments (docs/base-calendario.md, part 2).
  appointmentsTodo,
  // Growth Plan: the self-assessment not written, and the actions suggested by the coordinator (docs/base-growth-plan.md).
  myGrowthTodo,
  teamGrowthTodo,
  // Training and Courses: what the person still has to do, and what who checks has waiting (docs/base-training.md).
  myTrainingTodo,
  trainingTodo,
  myCoursesTodo,
  // Policies: versions to read and, for who manages, reviews due (docs/base-policies.md).
  policyReadsTodo,
  policyReviewTodo,
  // Procedures: for who manages, what the app changed and the reviews due (docs/base-procedimientos.md).
  proceduresTodo,
  // Invoices: what services bought and is not paid yet, for NQSphere (docs/base-cursos.md).
  invoicesTodo,
  // Meetings and Decisions: my actions, and for who has the menu what is unfinished (docs/base-reuniones.md).
  myActionsTodo,
  meetingsTodo,
  // Educator log: what a coordinator asked the person to do, with a photo if wanted (docs/base-notas-educadora.md).
  educatorTasksTodo,
  // Weekly Menu: today's menu not published, and next week's from Friday (docs/base-weekly-menu.md).
  weeklyMenuTodo,
  // Medication: doses to give, medicine not received, forms to sign (docs/base-medication.md).
  medicationTodo,
  // The plans of the child (Medical Conditions, Support Plans...): one line for each pending thing (docs/base-medical-condition.md).
  ...carePlansTodos,
];
