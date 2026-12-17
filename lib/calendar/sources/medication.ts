import "server-only";
import type { CalendarSource } from "@/lib/calendar/source";
import type { CalendarItem } from "@/lib/calendar/types";
import { statusOf } from "@/lib/medication/model";
import { NOT_SET_UP, readForms } from "@/lib/medication/read";

// The day each medicine expires, for the educator who has it and for the parents (Irene, 16/12/2026: "la fecha de
// caducidad debe incluirse en el calendario"; docs/base-calendario.md). The date is the one of the last box received (what
// the educator wrote when she received it); until something is received, the one of the form. Only forms that are not
// archived. When it passes, the educator cannot record doses (see To do and the form).
export const medicationExpiryDates: CalendarSource = {
  key: "medication-expiry",
  entryKey: "medication",
  async load({ user, today }) {
    let forms;
    try {
      forms = await readForms(user);
    } catch (error) {
      // Before the database update the rest of the calendar still works.
      if (error instanceof Error && error.message === NOT_SET_UP) return [];
      throw error;
    }
    return forms.flatMap((f): CalendarItem[] => {
      if ((f.role !== "carer" && f.role !== "parent") || statusOf(f, today) === "archived") return [];
      const date = f.boxExpiry ?? f.schedule.expiry;
      if (!date) return [];
      return [
        {
          id: `medication-expiry:${f.id}`,
          kind: "due",
          date,
          title: `${f.childName.split(" ")[0]}: medication expires`,
          detail: `${f.schedule.medicine}${f.boxExpiry ? "" : " (as written on the form; not received yet)"}`,
          from: "Medication",
          action: f.role === "carer" ? "Open" : "Open the form",
          href: `/care/medication/${f.id}`,
        },
      ];
    });
  },
};
