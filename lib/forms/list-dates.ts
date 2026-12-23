import "server-only";
import { isEmpty } from "@/lib/forms/answers";
import { ADULT_AGE, ageOn, birthdayAt, expiryOf } from "@/lib/forms/dates";
import { effectiveForm } from "@/lib/forms/read";
import { recordKind } from "@/lib/forms/records";
import type { Answers, FieldDef, FormContent } from "@/lib/forms/types";
import type { TodoContext } from "@/lib/todo/provider";

// The dates of the masters that are a list per person, from their designs, without code per master
// (docs/base-transport.md point 4, docs/base-other-adults.md point 6): a date question that expires ("Does it
// expire?"), and the day someone turns 18 while a question for adults (a WWC) is still empty.
// ONE place that finds them: To do warns about them (lib/todo/providers/list-records.ts) and Calendar shows them on
// their day (lib/calendar/sources/list-records.ts), so the two never say different things.

export type ListSpec = {
  kind: string;
  entryKey: string;
  path: string;
  label: string;
  /** Her coordinators are warned 30 days before too, not only once expired; what each thing is called. */
  teamSoon?: [string, string];
};

/** The masters that are a list. Transport has two (vehicles and car seats) on one screen. */
export const DATED_LISTS: ListSpec[] = [
  { kind: "animals", entryKey: "animals", path: "animals", label: "Animals" },
  { kind: "other_adults", entryKey: "other-adults", path: "other-adults", label: "Other Adults" },
  { kind: "digital_devices", entryKey: "digital-devices", path: "digital-devices", label: "Digital Devices" },
  { kind: "vehicles", entryKey: "transport", path: "transport", label: "Transport" },
  // Irene, 23/12/2026: "si los restrains estan due debe dar aviso en todo".
  { kind: "car_seats", entryKey: "transport", path: "transport", label: "Transport", teamSoon: ["car seat", "car seats"] },
];

export type Warners = ReturnType<typeof warners>;

/** The questions of a design that have dates: the dates that expire, and the required ones only shown at 18 or older. */
export function warners(content: FormContent) {
  const fields = content.sections.flatMap((s) => s.fields);
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const expiring = fields.filter((f) => f.type === "date" && f.expires);
  const forAdults = new Map<string, FieldDef[]>();
  for (const f of fields) {
    const target = f.showIf && byKey.get(f.showIf.field);
    if (f.required && target?.type === "date" && f.showIf?.equals === "18_or_older") {
      forAdults.set(target.key, [...(forAdults.get(target.key) ?? []), f]);
    }
  }
  return { expiring, forAdults, byKey };
}

/**
 * A date of a record: an answer that expires (its question's label), or the day the person turns 18 with questions for
 * adults still empty (`age` is her age today).
 */
export type RecordDate =
  | { kind: "expiry"; date: string; label: string }
  | { kind: "adult"; date: string; age: number; missing: string[] };

/** Every date of one record, whatever today is: past, soon or far. */
export function recordDates(answers: Answers, w: Warners, today: string): RecordDate[] {
  const dates: RecordDate[] = [];
  for (const [birthKey, needed] of w.forAdults) {
    const birth = answers[birthKey];
    if (typeof birth !== "string") continue;
    const age = ageOn(birth, today);
    const at = birthdayAt(birth, ADULT_AGE);
    const missing = needed.filter((f) => isEmpty(answers[f.key])).map((f) => f.label);
    if (age === null || !at || missing.length === 0) continue;
    dates.push({ kind: "adult", date: at, age, missing });
  }
  for (const f of w.expiring) {
    const expiry = expiryOf(f, answers[f.key]);
    // A question for adults that is not shown yet (under 18) has no date.
    const cond = f.showIf;
    if (
      !expiry ||
      (cond &&
        cond.equals === "18_or_older" &&
        typeof answers[cond.field] === "string" &&
        (ageOn(answers[cond.field] as string, today) ?? 0) < ADULT_AGE)
    ) {
      continue;
    }
    dates.push({ kind: "expiry", date: expiry, label: f.label });
  }
  return dates;
}

export type ListRow = { id: string; owner: string; answers: unknown };

/**
 * The records of one list that are not archived: the person's own (`mine`) or the ones of others she sees (RLS).
 * null: the list does not exist here, or its design has no dates.
 */
export async function readDatedRows(ctx: TodoContext, spec: ListSpec, mine: boolean) {
  const rk = recordKind(spec.kind);
  const service = ctx.user.service;
  if (!rk?.list || !service) return null;
  const form = await effectiveForm(spec.kind, service.id);
  const w = warners(form.content);
  if (w.expiring.length === 0 && w.forAdults.size === 0) return null;
  const owner = rk.list.ownerColumn;
  let query = ctx.supabase.from(rk.table).select(`id, owner:${owner}, answers`).is("archived_at", null);
  query = mine ? query.eq(owner, ctx.user.id) : query.neq(owner, ctx.user.id);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as unknown as ListRow[], w, shape: rk.list };
}
