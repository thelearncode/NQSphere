import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { careOf } from "@/lib/children/read";
import { fullName, relationshipLabel, type Relationship } from "@/lib/children/types";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import type { Answers, FormContent } from "@/lib/forms/types";
import { MEDICATION_KIND, scheduleOf, type FormFacts, type Outcome } from "@/lib/medication/model";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";

// Reading Care -> Medication (docs/base-medication.md, NQSphere). Everything with the session of the person: the database
// decides which children they see (public.can_see_child) and what each one is for them (public.medication_role).

/** carer: the child's educator, or her assistant or relief. coordinator: her coordinator. viewer: reads only. */
export type MedRole = "carer" | "parent" | "coordinator" | "viewer";

export type Receipt = {
  id: string;
  at: string;
  byName: string;
  broughtBy: string;
  boxExpiry: string;
  answers: Answers;
};

export type Dose = {
  id: string;
  day: string;
  time: string;
  outcome: Outcome;
  reason: string | null;
  dose: string | null;
  method: string | null;
  answers: Answers;
  byName: string;
};

export type HomeDose = { day: string; time: string; byName: string };

export type Verbal = { from: "parent" | "doctor"; name: string; calledAt: string; phone: string; agreed: string; recordedBy: string };

export type MedicationForm = FormFacts & {
  id: string;
  childId: string;
  childName: string;
  educators: string[];
  role: MedRole;
  answers: Answers;
  askedContactId: string | null;
  remindedAt: string | null;
  signedAt: string | null;
  signedName: string | null;
  signedDeviceOf: string | null;
  verbal: Verbal | null;
  createdByName: string;
  replacesId: string | null;
  receipts: Receipt[];
  doseRows: Dose[];
  home: HomeDose[];
};

export type Person = {
  contactId: string;
  name: string;
  relationship: string;
  /** "Can authorise medication" in the child's file. */
  canAuthorise: boolean;
  parentGuardian: boolean;
  email: string | null;
  inApp: boolean;
  isMe: boolean;
};

export type MedChild = { id: string; name: string; dateOfBirth: string | null; role: MedRole; people: Person[] };

/** HH:MM now, in the time zone of the service. */
export const nowIn = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

export const NOT_SET_UP = "Medication is not set up yet: the database update is missing.";

export const isMissing = (error: { code?: string } | null) => error?.code === "42P01" || error?.code === "PGRST205" || error?.code === "PGRST202";

function failed(error: { code?: string; message: string }, what: string): Error {
  return new Error(isMissing(error) ? NOT_SET_UP : `Could not read ${what}: ${error.message}`);
}

type FormRow = {
  id: string;
  child_id: string;
  answers: unknown;
  asked_contact_id: string | null;
  reminded_at: string | null;
  signed_at: string | null;
  signed_name: string | null;
  signed_device_of: string | null;
  verbal: Record<string, unknown> | null;
  closed_at: string | null;
  closed_reason: "replaced" | "stopped" | null;
  created_by_name: string;
  replaces_id: string | null;
  medication_receipts: {
    id: string;
    received_at: string;
    received_by_name: string;
    brought_by_name: string;
    box_expiry: string;
    answers: unknown;
  }[];
  medication_doses: {
    id: string;
    day: string;
    time: string;
    outcome: Outcome;
    reason: string | null;
    dose: string | null;
    method: string | null;
    answers: unknown;
    given_by_name: string;
    created_at: string;
  }[];
  medication_home_doses: { day: string; time: string; noted_by_name: string }[];
};

const COLUMNS = `id, child_id, answers, asked_contact_id, reminded_at, signed_at, signed_name, signed_device_of, verbal,
  closed_at, closed_reason, created_by_name, replaces_id,
  medication_receipts(id, received_at, received_by_name, brought_by_name, box_expiry, answers),
  medication_doses(id, day, time, outcome, reason, dose, method, answers, given_by_name, created_at),
  medication_home_doses(day, time, noted_by_name)`;

const str = (v: unknown) => (typeof v === "string" ? v : "");

function verbalOf(raw: Record<string, unknown> | null): Verbal | null {
  if (!raw) return null;
  return {
    from: raw.from === "doctor" ? "doctor" : "parent",
    name: str(raw.name),
    calledAt: str(raw.called_at),
    phone: str(raw.phone),
    agreed: str(raw.agreed),
    recordedBy: str(raw.recorded_by),
  };
}

export async function medicationRoles(childIds: string[]): Promise<Map<string, MedRole>> {
  if (childIds.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("medication_roles", { p_children: childIds });
  if (error) throw failed(error, "who can do what");
  return new Map(((data ?? []) as { child_id: string; role: MedRole }[]).map((r) => [r.child_id, r.role]));
}

/** The forms the person can see; one child's, or one form. */
export async function readForms(me: CurrentUser, only: { childId?: string; id?: string } = {}): Promise<MedicationForm[]> {
  const supabase = await createClient();
  let query = supabase.from("medication_forms").select(COLUMNS).order("created_at", { ascending: false });
  if (only.childId) query = query.eq("child_id", only.childId);
  if (only.id) query = query.eq("id", only.id);
  const { data, error } = await query;
  if (error) throw failed(error, "the medication forms");
  const rows = (data ?? []) as unknown as FormRow[];
  if (rows.length === 0) return [];

  const childIds = [...new Set(rows.map((r) => r.child_id))];
  const [children, roles, care] = await Promise.all([
    supabase.from("children").select("id, first_name, last_name").in("id", childIds),
    medicationRoles(childIds),
    careOf(childIds),
  ]);
  if (children.error) throw failed(children.error, "the children");
  const names = new Map(
    (children.data ?? []).map((c) => [c.id as string, fullName({ firstName: c.first_name as string, lastName: c.last_name as string })]),
  );
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const localDay = (at: string) => todayIn(timeZone, new Date(at));

  return rows.map((r) => {
    const answers = storedAnswers(r.answers);
    const receipts = [...r.medication_receipts]
      .sort((a, b) => a.received_at.localeCompare(b.received_at))
      .map((x) => ({
        id: x.id,
        at: x.received_at,
        byName: x.received_by_name,
        broughtBy: x.brought_by_name,
        boxExpiry: x.box_expiry,
        answers: storedAnswers(x.answers),
      }));
    const doseRows = [...r.medication_doses]
      .sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time))
      .map((d) => ({
        id: d.id,
        day: d.day,
        time: d.time,
        outcome: d.outcome,
        reason: d.reason,
        dose: d.dose,
        method: d.method,
        answers: storedAnswers(d.answers),
        byName: d.given_by_name,
      }));
    const educators = (care.get(r.child_id) ?? [])
      .filter((c) => !c.endsOn || c.endsOn >= today)
      .map((c) => c.educatorName);
    return {
      id: r.id,
      childId: r.child_id,
      childName: names.get(r.child_id) ?? "Child",
      educators: [...new Set(educators)],
      role: roles.get(r.child_id) ?? "viewer",
      answers,
      askedContactId: r.asked_contact_id,
      remindedAt: r.reminded_at,
      signedAt: r.signed_at,
      signedName: r.signed_name,
      signedDeviceOf: r.signed_device_of,
      verbal: verbalOf(r.verbal),
      createdByName: r.created_by_name,
      replacesId: r.replaces_id,
      receipts,
      doseRows,
      home: r.medication_home_doses
        .map((h) => ({ day: h.day, time: h.time, byName: h.noted_by_name }))
        .sort((a, b) => b.day.localeCompare(a.day)),
      schedule: scheduleOf(answers),
      signedDay: r.signed_at ? localDay(r.signed_at) : null,
      verbalDay: r.verbal ? localDay(str(r.verbal.recorded_at) || new Date().toISOString()) : null,
      closed: r.closed_at && r.closed_reason ? { reason: r.closed_reason, day: localDay(r.closed_at) } : null,
      boxExpiry: receipts.length ? receipts[receipts.length - 1].boxExpiry : null,
      doses: doseRows.map((d) => ({ day: d.day, outcome: d.outcome })),
    };
  });
}

type LinkRow = {
  child_id: string;
  contact_id: string;
  relationship: Relationship;
  relationship_other: string | null;
  parent_guardian: boolean;
  medication: boolean;
  contacts: { first_name: string; last_name: string; email: string | null; user_id: string | null } | null;
};

export async function peopleOf(childIds: string[], meId: string): Promise<Map<string, Person[]>> {
  const out = new Map<string, Person[]>();
  if (childIds.length === 0) return out;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("child_contacts")
    .select("child_id, contact_id, relationship, relationship_other, parent_guardian, medication, contacts(first_name, last_name, email, user_id)")
    .in("child_id", childIds)
    .order("created_at");
  if (error) throw failed(error, "the people of the child");
  for (const r of (data ?? []) as unknown as LinkRow[]) {
    if (!r.contacts) continue;
    const list = out.get(r.child_id) ?? [];
    list.push({
      contactId: r.contact_id,
      name: fullName({ firstName: r.contacts.first_name, lastName: r.contacts.last_name }),
      relationship: relationshipLabel({ relationship: r.relationship, relationshipOther: r.relationship_other }),
      canAuthorise: r.medication,
      parentGuardian: r.parent_guardian,
      email: r.contacts.email,
      inApp: Boolean(r.contacts.user_id),
      isMe: r.contacts.user_id === meId,
    });
    out.set(r.child_id, list);
  }
  return out;
}

/** The children this person can write a medication form for (the educator's, or the parent's own). */
export async function readWritableChildren(me: CurrentUser): Promise<MedChild[]> {
  if (!hasAuth(me, AUTH.CARE_MEDICATION)) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("children")
    .select("id, first_name, last_name, date_of_birth, leaving_last_day")
    .order("first_name");
  if (error) throw failed(error, "the children");
  const today = todayIn(timeZoneOf(me));
  const here = (data ?? []).filter((c) => !c.leaving_last_day || (c.leaving_last_day as string) >= today);
  const roles = await medicationRoles(here.map((c) => c.id as string));
  const mine = here.filter((c) => ["carer", "parent"].includes(roles.get(c.id as string) ?? ""));
  const people = await peopleOf(mine.map((c) => c.id as string), me.id);
  return mine.map((c) => ({
    id: c.id as string,
    name: fullName({ firstName: c.first_name as string, lastName: c.last_name as string }),
    dateOfBirth: c.date_of_birth as string | null,
    role: roles.get(c.id as string)!,
    people: people.get(c.id as string) ?? [],
  }));
}

export async function medicationDesign(serviceId: string): Promise<FormContent> {
  return (await effectiveForm(MEDICATION_KIND, serviceId)).content;
}

/** The drawn signatures of a form: "form" for the parent's, then one per dose. */
export async function readSignatures(formId: string): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("medication_signatures", { p_form: formId });
  if (error) throw failed(error, "the signatures");
  return Object.fromEntries(((data ?? []) as { ref: string; image: string }[]).map((s) => [s.ref, s.image]));
}
