import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import { myAppointments } from "@/lib/calendar/sources/appointments";
import { myDocumentsDates } from "@/lib/calendar/sources/documents";
import { myListDates } from "@/lib/calendar/sources/list-records";
import { medicationExpiryDates } from "@/lib/calendar/sources/medication";
import { carePlanDates } from "@/lib/calendar/sources/care-plans";
import { decisionReviewDates, myActionDates } from "@/lib/calendar/sources/meetings";
import { myEducatorTaskDates } from "@/lib/calendar/sources/educator-log";
import { policyReviewDates } from "@/lib/calendar/sources/policies";
import { myCourseDates, myTrainingDates } from "@/lib/calendar/sources/training";

// EVERY source of dates of the calendar, in one place (like To do, lib/todo/providers.ts). A module with dates adds its
// source here: the calendar and Coming up on Home read them all. docs/base-calendario.md.
export const CALENDAR_SOURCES: CalendarSource[] = [
  // Appointments: her own and the ones she is invited to (part 2).
  myAppointments,
  // My Documents: the day each document expires (WWC, driver licence, first aid…).
  myDocumentsDates,
  // Animals, Transport, Digital Devices and Other Adults: answers that expire, and turning 18.
  ...myListDates,
  // Policies: the day each one has to be reviewed (who manages them; docs/base-policies.md).
  policyReviewDates,
  // Training and Courses: the day a course is due and the day what she did expires (docs/base-training.md).
  myTrainingDates,
  myCourseDates,
  // Meetings and Decisions: my actions and the decisions to review (docs/base-reuniones.md).
  myActionDates,
  decisionReviewDates,
  // Educator log: the day each to do a coordinator set for the person is due (docs/base-notas-educadora.md).
  myEducatorTaskDates,
  // Medication: the day each medicine expires (educator and parents; docs/base-medication.md).
  medicationExpiryDates,
  // The plans of the child: the review day and the dates that expire (docs/base-medical-condition.md).
  ...carePlanDates,
];
