import { formatDate, type DateFormat } from "@/lib/date-format";
import { answerText, isEmpty, listFields } from "@/lib/forms/answers";
import { ADULT_AGE, ageOn, birthdayAt, daysBetween, expiryOf, expiryState, expiryText, WARN_DAYS } from "@/lib/forms/dates";
import type { Answers, FieldDef, FormContent } from "@/lib/forms/types";

// The columns of a list of records (her animals, her other adults...) after the name, and what each cell says: the
// same on screen (components/forms/record-list-view.tsx) and on the printed list (Other Adults, "The list, on one page").
// Pure. docs/base-animals.md (columns "Show in the list"), docs/base-other-adults.md (age, expiry).

export type RecordColumn = {
  key: string;
  label: string;
  type: "text" | "number" | "date";
  /** The question of the design; none = the age, worked out from the date of birth. */
  field?: FieldDef;
};

export type RecordCell = {
  value: string | number | null;
  /** As it reads (on paper and in the search box). */
  text: string;
  /** An expiry or a birthday that comes near (warn) or has passed (bad), with what to say. */
  tone?: "warn" | "bad";
  note?: string;
};

type Shape = { nameKey: string; lastNameKey?: string; ageKey?: string };

/**
 * The columns: Age first if the kind has a date of birth (Other Adults), then the questions "Show in the list".
 * only: the keys someone who sees just a summary gets (the rest would be empty).
 */
export function recordColumns(content: FormContent, shape: Shape, only?: string[]): RecordColumn[] {
  const skip = [shape.nameKey, shape.lastNameKey, shape.ageKey].filter((k): k is string => Boolean(k));
  const fields = listFields(content, skip).filter((f) => !only || only.includes(f.key));
  return [
    ...(shape.ageKey ? [{ key: "age", label: "Age", type: "number" as const }] : []),
    ...fields.map(
      (f): RecordColumn => ({
        key: `q_${f.key}`,
        label: f.label,
        type: f.type === "date" ? "date" : f.type === "number" ? "number" : "text",
        field: f,
      }),
    ),
  ];
}

type Dates = { dateFormat: DateFormat; timeZone: string; today: string };

/** One cell. age: given by the database when the date of birth is not (a summary). */
export function recordCell(
  column: RecordColumn,
  item: { answers: Answers; age?: number | null },
  shape: Shape,
  dates: Dates,
): RecordCell {
  const f = column.field;
  if (!f) {
    const birth = shape.ageKey ? item.answers[shape.ageKey] : undefined;
    const age = typeof birth === "string" ? ageOn(birth, dates.today) : (item.age ?? null);
    if (age === null) return { value: null, text: "" };
    // Turns 18 soon: the questions for adults (a WWC) will be needed (docs/base-other-adults.md, point 6).
    if (typeof birth === "string" && age === ADULT_AGE - 1) {
      const at = birthdayAt(birth, ADULT_AGE);
      const days = at ? daysBetween(dates.today, at) : Infinity;
      if (days <= WARN_DAYS) return { value: age, text: String(age), tone: "warn", note: `turns ${ADULT_AGE} in ${days} days` };
    }
    return { value: age, text: String(age) };
  }
  const v = item.answers[f.key];
  if (isEmpty(v)) return { value: null, text: "" };
  if (f.type === "date" && typeof v === "string") {
    const text = formatDate(v, dates.dateFormat, dates.timeZone);
    const expiry = expiryOf(f, v);
    if (!expiry) return { value: v, text };
    const st = expiryState(expiry, dates.today);
    const due = f.expires?.after ? ` · expires ${formatDate(expiry, dates.dateFormat, dates.timeZone)}` : "";
    return {
      value: v,
      text: text + due,
      ...(st.state === "ok" ? {} : { tone: st.state === "expired" ? ("bad" as const) : ("warn" as const), note: expiryText(st) }),
    };
  }
  if (f.type === "number") return { value: Number(v), text: String(v) };
  const text = answerText(f, v);
  return { value: text, text };
}
