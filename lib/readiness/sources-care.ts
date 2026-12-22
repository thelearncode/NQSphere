import "server-only";
import { cache } from "react";
import type { CurrentUser } from "@/lib/auth/current-user";
import type { MenuSource } from "@/lib/menu/sources";
import { boxState, missedDays, statusOf } from "@/lib/medication/model";
import { NOT_SET_UP, readForms, type MedicationForm } from "@/lib/medication/read";
import type { Check, Fact, Standing } from "@/lib/readiness/types";
import { worstOf } from "@/lib/readiness/types";

// What Care counts for Readiness besides the plans (docs/base-readiness.md): Medication (three checks).
// Same rules as the To do of each menu (lib/todo/providers/medication.ts), counted over everything the person sees.

type Verdict = { standing: Standing; state: string; until: string | null; with: string };

// ---- Medication

/** The forms of the children the person sees that are still running (the parent's own view is not counted). */
const activeForms = cache(async (user: CurrentUser, today: string): Promise<MedicationForm[]> => {
  let forms: MedicationForm[];
  try {
    forms = await readForms(user);
  } catch (error) {
    // Before the database update the rest still works.
    if (error instanceof Error && error.message === NOT_SET_UP) return [];
    throw error;
  }
  return forms.filter((f) => f.role !== "parent" && statusOf(f, today) !== "archived");
});

/** One fact per child: the worst of her forms (a child with two medicines is as ready as the worse one). */
function factsByChild(prefix: string, forms: MedicationForm[], judge: (f: MedicationForm) => Verdict | null): Fact[] {
  const byChild = new Map<string, { f: MedicationForm; v: Verdict }[]>();
  for (const f of forms) {
    const v = judge(f);
    if (v) byChild.set(f.childId, [...(byChild.get(f.childId) ?? []), { f, v }]);
  }
  return [...byChild.values()].map((list) => {
    const worst = worstOf(list.map((x) => x.v.standing));
    const at = list.find((x) => x.v.standing === worst)!;
    return {
      id: `${prefix}:${at.f.childId}`,
      subjectId: at.f.childId,
      subject: at.f.childName,
      owner: at.f.educators.join(", "),
      standing: worst,
      state: list.length > 1 ? `${at.f.schedule.medicine}: ${at.v.state}` : at.v.state,
      until: at.v.until,
      with: worst === "valid" || worst === "soon" ? "Nobody" : at.v.with,
      href: `/care/medication/${at.f.id}`,
    };
  });
}

function medicationCheck(
  key: string,
  title: string,
  counts: string,
  critical: string | undefined,
  judge: (f: MedicationForm, today: string) => Verdict | null,
): MenuSource<Check> {
  return {
    key: `readiness-${key}`,
    entryKey: "medication",
    async load({ user, today }) {
      const forms = await activeForms(user, today);
      const facts = factsByChild(key, forms, (f) => judge(f, today));
      if (facts.length === 0) return [];
      return [
        {
          key,
          area: "children" as const,
          title,
          level: "required" as const,
          critical: Boolean(critical),
          consequence: critical,
          counts,
          subjectKind: "child" as const,
          entryKey: "medication",
          facts,
        },
      ];
    },
  };
}

/** Signed by the parent. Verbal authorisation lets doses be given but the signature is still missing: in progress. */
const authorisation = medicationCheck(
  "medication-signed",
  "Medication authorisations signed",
  "children with a medication form",
  "A medicine may be given without the parent's signature.",
  (f, today) => {
    const until = f.schedule.end ?? null;
    if (f.signedDay) return { standing: "valid", state: "Signed", until, with: "Nobody" };
    if (f.verbalDay) return { standing: "progress", state: "Verbal only: signature missing", until, with: "The parent" };
    // Not started yet: the family still has time. Already started and unsigned: it is late.
    return f.schedule.start <= today
      ? { standing: "gap", state: "Not signed and already started", until, with: "The parent" }
      : { standing: "progress", state: "Waiting for the parent's signature", until, with: "The parent" };
  },
);

/** The medicine itself: received, and the box in date. */
const inDate = medicationCheck(
  "medication-in-date",
  "Medication received and in date",
  "children with a medication form",
  "A child may need a medicine that is not at the home or has expired.",
  (f, today) => {
    const box = boxState(f, today);
    if (box.state === "none") {
      return f.schedule.start <= today
        ? { standing: "gap", state: "Medicine not received", until: null, with: "The educator" }
        : { standing: "progress", state: "Not received yet: starts soon", until: null, with: "The family" };
    }
    if (box.state === "expired") return { standing: "gap", state: "Box expired", until: box.expiry, with: "The family: a new box" };
    if (box.state === "soon") return { standing: "soon", state: `Box expires in ${box.days} days`, until: box.expiry, with: "Nobody" };
    return { standing: "valid", state: "Box in date", until: box.expiry, with: "Nobody" };
  },
);

/** Every dose of the last two weeks has its record. Only medicines with set days can miss one. */
const doses = medicationCheck(
  "medication-doses",
  "Doses recorded",
  "children with a medicine on set days",
  undefined,
  (f, today) => {
    if (f.schedule.how !== "set_days" || !(f.signedDay || f.verbalDay) || !f.receivedDay) return null;
    const missed = missedDays(f, today);
    return missed.length
      ? {
          standing: "gap",
          state: `${missed.length} ${missed.length === 1 ? "day" : "days"} with a dose not recorded`,
          until: null,
          with: "The educator",
        }
      : { standing: "valid", state: "All recorded", until: null, with: "Nobody" };
  },
);

export const CARE_READINESS_SOURCES: MenuSource<Check>[] = [authorisation, inDate, doses];
