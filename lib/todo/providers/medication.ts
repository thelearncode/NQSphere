import "server-only";
import { formatDate } from "@/lib/date-format";
import { boxState, isSetDay, missedDays, statusOf, TODAY_LABELS, todayState } from "@/lib/medication/model";
import { NOT_SET_UP, nowIn, peopleOf, readForms, type MedicationForm } from "@/lib/medication/read";
import type { TodoContext, TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of Medication (docs/base-medication.md, NQSphere; Opción): calculated now, never stored. Red = it blocks today.
//   - The educator (and her assistant or relief): medicine not received, doses to give today (red when late), signature
//     still missing, box expiring (red when expired), a past dose with no record.
//   - The parent: a form to sign.
//   - The coordinator: no to do; a red number on the Medication menu while a medicine is missing or expired.

/** The lines of the To do for these forms, as the person of the context has them (each form has her role already). */
async function itemsOf(forms: MedicationForm[], { user, today, timeZone }: TodoContext): Promise<TodoItem[]> {
  const active = forms.filter((f) => statusOf(f, today) !== "archived");
  if (active.length === 0) return [];

  const day = (d: string) => formatDate(d, user.profile.dateFormat, timeZone);
  const now = nowIn(timeZone);
  const items: TodoItem[] = [];
  const due: MedicationForm[] = [];

  const toSign = active.filter((f) => f.role === "parent" && !f.signedDay);
  const mine = await peopleOf([...new Set(toSign.map((f) => f.childId))]);

  for (const f of active) {
    const s = f.schedule;
    const who = `${f.childName} · ${s.medicine}`;
    const link = `/care/medication/${f.id}`;
    const started = s.start <= today;
    const needsToday = started && (s.how === "if_needed" || isSetDay(s, today));

    if (f.role === "parent") {
      const me = mine.get(f.childId)?.find((p) => p.isMe && p.canAuthorise);
      if (!f.signedDay && me && (f.askedContactId === me.contactId || f.createdByName === user.profile.fullName || f.verbalDay)) {
        items.push({
          id: `medication:sign:${f.id}`,
          urgency: started ? "red" : "orange",
          title: `Sign the medication form · ${f.childName.split(" ")[0]}`,
          detail: `${s.medicine} · starts ${day(s.start)}`,
          action: "Sign",
          href: `${link}?do=sign`,
          due: s.start,
        });
      }
      continue;
    }

    const missed = missedDays(f, today);
    // Only who gives the medicine has it as a to do. For her coordinator a dose not recorded is Follow-up, in the file of the
    // educator (Irene, 21/12/2026: "la medicina no" es un to do de la coordinadora).
    if (missed.length && f.role === "carer") {
      items.push({
        id: `medication:missed:${f.id}`,
        urgency: "orange",
        title: `Dose not recorded · ${f.childName}`,
        detail: `${s.medicine} · ${day(missed[missed.length - 1])}${missed.length > 1 ? ` and ${missed.length - 1} more` : ""}`,
        action: "Open",
        href: link,
        due: missed[0],
      });
    }
    const box = boxState(f, today);
    // Her coordinator: the number on the Medication menu, not a to do of hers (Irene, 22/12/2026).
    if (f.role === "coordinator" && (box.state === "none" || box.state === "expired")) {
      items.push({
        id: `medication:alert:${f.id}`,
        urgency: "red",
        scope: "menu",
        title: `${box.state === "none" ? "Medication not received" : "Medication expired"} · ${f.childName}`,
        detail: s.medicine,
        action: "Open",
        href: link,
      });
    }
    if (f.role !== "carer") continue;

    if (!f.signedDay) {
      items.push({
        id: `medication:signature:${f.id}`,
        urgency: needsToday ? "red" : "orange",
        title: `Waiting for the parent's signature · ${f.childName}`,
        detail: `${s.medicine} · ${f.verbalDay ? "verbal authorisation only, follow up the signature" : `starts ${day(s.start)}`}`,
        // Follow up with the family: the Ask / Remind window (Irene, 16/12/2026). It disappears when the parent signs.
        action: "Remind",
        href: `${link}?do=ask`,
        due: s.start,
      });
    }
    if (box.state === "none") {
      items.push({
        id: `medication:receive:${f.id}`,
        // Always red while it is not there (Irene, 22/12/2026).
        urgency: "red",
        title: `Medication not received · ${f.childName}`,
        detail: `${s.medicine} · starts ${day(s.start)}`,
        action: "Receive",
        href: `${link}?do=receive`,
        due: s.start,
      });
    } else if (box.state === "expired" || box.state === "soon") {
      items.push({
        id: `medication:expiry:${f.id}`,
        urgency: box.state === "expired" ? "red" : "orange",
        title: box.state === "expired" ? `Medication expired · ${f.childName}` : `Medication expires in ${box.days} days · ${f.childName}`,
        detail: `${s.medicine} · expiry ${day(box.expiry!)} · ask the parent for a new one`,
        action: "Open",
        href: link,
        due: box.expiry!,
      });
    }
    const state = todayState(f, today, now, day);
    if ((f.signedDay || f.verbalDay) && box.state !== "none" && box.state !== "expired") {
      if (state.key === "late") {
        items.push({
          id: `medication:late:${f.id}:${today}`,
          urgency: "red",
          title: `Dose late · ${f.childName}`,
          detail: `${who} · ${state.text}`,
          action: "Give dose",
          href: `${link}?do=dose`,
          due: today,
        });
      } else if (state.key === "due") due.push(f);
    }
  }

  if (due.length) {
    items.push({
      id: `medication:due:${today}`,
      urgency: "orange",
      title: due.length === 1 ? "1 dose to give today" : `${due.length} doses to give today`,
      detail: due.map((f) => `${f.childName}: ${f.schedule.medicine}`).join(" · "),
      action: "Open the list",
      href: `/care/medication?medication.f.today=${TODAY_LABELS.due}&medication.f.today=${TODAY_LABELS.late}`,
      due: today,
      count: due.length,
    });
  }
  return items;
}

export const medicationTodo: TodoProvider = {
  key: "medication",
  entryKey: "medication",
  // For her coordinator (Follow-up; Irene, 21/12/2026): what the forms of the children she cares for ask of the educator.
  forPerson: {
    how: "own",
    async load(ctx, person) {
      let forms: MedicationForm[];
      try {
        forms = await readForms(ctx.user);
      } catch (error) {
        if (error instanceof Error && error.message === NOT_SET_UP) return [];
        throw error;
      }
      const hers = forms.filter((f) => f.educatorIds.includes(person.id)).map((f): MedicationForm => ({ ...f, role: "carer" }));
      return itemsOf(hers, ctx);
    },
  },
  async load(ctx) {
    let forms: MedicationForm[];
    try {
      forms = await readForms(ctx.user);
    } catch (error) {
      // Before the database update the rest of To do still works.
      if (error instanceof Error && error.message === NOT_SET_UP) return [];
      throw error;
    }
    return itemsOf(forms, ctx);
  },
};
