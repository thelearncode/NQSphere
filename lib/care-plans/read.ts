import "server-only";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { careOf, readChildren, readHidden, type ChildListRow } from "@/lib/children/read";
import { fullName, relationshipLabel, type CareRow, type ChildAccess, type Relationship } from "@/lib/children/types";
import { formatDate } from "@/lib/date-format";
import { readContent } from "@/lib/forms/content";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import { formKind } from "@/lib/forms/kinds";
import type { Answers, FormContent, PlanSigner } from "@/lib/forms/types";
import type { PlanKind, PlanKindKey } from "@/lib/care-plans/kinds";
import { withoutParent } from "@/lib/care-plans/rules";
import { readStoredRules } from "@/lib/care-plans/rules-read";
import { lifeSteps, PARENT_CHANGE, PARENT_RETURN, parentHistory, planLevel, stateOf, takesMedication, whoHasIt, withComment, withDates, RENEWAL_FIELD, type ApprovalState, type LifeStep, type MedicationFact, type Parts, type PlanState, type PlanStatus, type SignatureFact } from "@/lib/care-plans/model";
import type { RiskLevel } from "@/lib/forms/risk-matrix";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";

// Reading the plans of the child with the session of the person (RLS): the database decides who sees which child
// (public.can_see_child) and which plan (public.care_plans policies). Tables: care_plans, care_plan_signatures,
// care_plan_events, care_plan_revisions.

export const NOT_SET_UP = "The plans are not set up yet: the database update is missing.";
export const isMissing = (error: { code?: string } | null) =>
  // 42703: a column that the database update adds is not there yet.
  error?.code === "42P01" || error?.code === "42703" || error?.code === "PGRST205" || error?.code === "PGRST202";

function failed(error: { code?: string; message: string }, what: string): Error {
  return new Error(isMissing(error) ? NOT_SET_UP : `Could not read ${what}: ${error.message}`);
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PlanRow = {
  id: string;
  kind: PlanKindKey;
  child_id: string;
  title: string;
  template_key: string | null;
  template_name: string | null;
  status: PlanStatus;
  revision: number;
  frame: unknown;
  answers: unknown;
  parts: unknown;
  parent_contact_id: string | null;
  parent_name: string | null;
  review_on: string | null;
  archived_reason: string | null;
  created_by_name: string;
  created_at: string;
  updated_at: string;
  started_on: string;
  approval: ApprovalState;
  replaces_id?: string | null;
  changed_from?: unknown;
  changed_by_name?: string | null;
  change_reason?: string | null;
  educator_id?: string | null;
  educator_name?: string | null;
};

const COLUMNS =
  "id, kind, child_id, title, template_key, template_name, status, revision, frame, answers, parts, parent_contact_id, parent_name, review_on, archived_reason, created_by_name, created_at, updated_at, started_on, approval";

/** Only asked for the kinds of one sheet, so the other plans do not depend on their database update. */
const SHEET_COLUMNS = "replaces_id, changed_from, changed_by_name, change_reason, educator_id, educator_name";

export type Signature = SignatureFact & { id: string; image?: string };

export type CarePlan = {
  id: string;
  kind: PlanKindKey;
  childId: string;
  childName: string;
  dateOfBirth: string | null;
  access: ChildAccess;
  title: string;
  templateKey: string | null;
  templateName: string | null;
  status: PlanStatus;
  state: PlanState;
  revision: number;
  frame: FormContent;
  answers: Answers;
  parts: Parts;
  parentContactId: string | null;
  parentName: string | null;
  /** The parent who is logged in is the one the plan goes to (the only one who fills and signs). */
  isParent: boolean;
  /** false = a parent without "Can authorise medication" in the child's file: no Medication form for them (Irene, 16/12/2026). */
  mayCreateMedication?: boolean;
  reviewOn: string | null;
  archivedReason: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  startedOn: string;
  educators: string[];
  /** The ids of the same educators: to know whose plan it is (To do of an educator, seen by her coordinator). */
  educatorIds: string[];
  /** The child has care today (Cared for by). */
  hereToday: boolean;
  /** Changes an educator suggested and nobody decided yet. */
  pendingSuggestions: number;
  level: RiskLevel | null;
  signatures: Signature[];
  steps: LifeStep[];
  /** The Medication forms linked to the plan (only if it says the child takes medication). */
  medication: MedicationFact[];
  /** The parent returned the plan with this comment and it was not sent again yet (only a draft); null = no. */
  parentReturn: string | null;
  /** What the parent changed in this version before signing; null = nothing. */
  parentChanged: string | null;
  /** Parent Requirements: the one this renews; the one that renews this (not signed yet). */
  replacesId: string | null;
  renewalId: string | null;
  /** Parent Requirements: what it said before the last change, until everybody signs again. */
  changedFrom: Answers | null;
  changedByName: string | null;
  changeReason: string | null;
  /** Parent Requirements: the educator it is for (a child can have two). */
  educatorId: string | null;
  educatorName: string | null;
  /** Court Order: another educator of the child signs it (the first one of "Cared for by"). */
  notMySignature?: boolean;
  /** Plan rules of today: only the coordinator writes it; the educator reads and signs (Irene, 23/12/2026). */
  coordinatorOnly: boolean;
  /** "asked" = sent to the coordinator for approval and not decided yet (Plan rules). */
  approval: ApprovalState;
  with: string;
  missing: string;
  /** What is missing and with whom, as one sentence (the cards). */
  missingLine: string;
};

const parts = (raw: unknown): Parts => (typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Parts) : {});

/** The signatures of some plans (table care_plan_signatures; no image: the drawings come from a function that checks who may see them). */
async function signaturesOf(planIds: string[]): Promise<Map<string, Signature[]>> {
  const out = new Map<string, Signature[]>();
  if (planIds.length === 0) return out;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plan_signatures")
    .select("id, plan_id, role, signer_name, signed_at, revision")
    .in("plan_id", planIds)
    .is("withdrawn_at", null)
    .order("signed_at");
  // Phase 1 has no signatures table yet: no signatures.
  if (error) {
    if (isMissing(error)) return out;
    throw failed(error, "the signatures");
  }
  for (const r of data as { id: string; plan_id: string; role: PlanSigner; signer_name: string; signed_at: string; revision: number }[]) {
    const list = out.get(r.plan_id) ?? [];
    list.push({ id: r.id, role: r.role, name: r.signer_name, at: r.signed_at, revision: r.revision });
    out.set(r.plan_id, list);
  }
  return out;
}

/** The plans the person can see, of one kind; one child's or one plan. */
export async function readPlans(me: CurrentUser, kind: PlanKind, only: { childId?: string; id?: string } = {}): Promise<CarePlan[]> {
  const supabase = await createClient();
  const columns: string = kind.acknowledgement ? `${COLUMNS}, ${SHEET_COLUMNS}` : COLUMNS;
  let query = supabase.from("care_plans").select(columns).eq("kind", kind.key).order("created_at", { ascending: false });
  if (only.childId) query = query.eq("child_id", only.childId);
  if (only.id) query = query.eq("id", only.id);
  const { data, error } = await query;
  if (error) throw failed(error, "the plans");
  const rows = data as unknown as PlanRow[];
  if (rows.length === 0) return [];

  // What a plan said when it was signed and then changed (Irene, 23/12/2026), so who signs again sees what changed.
  // Asked apart and without failing: before its database update there is nothing to show.
  if (!kind.acknowledgement) {
    const { data: before } = await supabase.from("care_plans").select("id, replaces_id, changed_from, changed_by_name, change_reason").in("id", rows.map((r) => r.id));
    const was = new Map(((before ?? []) as { id: string }[]).map((b) => [b.id, b]));
    for (const r of rows) Object.assign(r, was.get(r.id));
  }

  // Which ones have their renewal on the way (reading one plan also looks for it).
  const renewals = new Map<string, string>();
  {
    const { data: next, error: nextError } = await supabase
      .from("care_plans")
      .select("id, replaces_id")
      .eq("kind", kind.key)
      .neq("status", "archived")
      .in("replaces_id", rows.map((r) => r.id));
    // Before the database update there is no such column for the other plans: no copies to show.
    if (nextError && kind.acknowledgement) throw failed(nextError, "the renewals");
    for (const n of (next ?? []) as { id: string; replaces_id: string }[]) renewals.set(n.replaces_id, n.id);
  }

  const childIds = [...new Set(rows.map((r) => r.child_id))];
  const [children, access, care, signatures, suggested] = await Promise.all([
    supabase.from("children").select("id, first_name, last_name, date_of_birth").in("id", childIds),
    supabase.rpc("children_access", { p_children: childIds }),
    careOf(childIds),
    signaturesOf(rows.map((r) => r.id)),
    // Before the database update there is no table: no suggestions.
    supabase.from("care_plan_suggestions").select("plan_id").eq("status", "pending").in("plan_id", rows.map((r) => r.id)),
  ]);
  if (children.error) throw failed(children.error, "the children");
  if (access.error) throw failed(access.error, "the access");
  const byChild = new Map(
    (children.data ?? []).map((c) => [
      c.id as string,
      { name: fullName({ firstName: c.first_name as string, lastName: c.last_name as string }), dob: c.date_of_birth as string | null },
    ]),
  );
  const accessOf = new Map(((access.data ?? []) as { child_id: string; access: ChildAccess | null }[]).map((r) => [r.child_id, r.access]));
  const kindForm = formKind(kind.frameKind);
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const day = (iso: string) => formatDate(iso, fmt, timeZone);
  const weekday = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date(`${today}T00:00:00Z`).getUTCDay()];
  const suggestions = new Map<string, number>();
  for (const s of (suggested.data ?? []) as { plan_id: string }[]) suggestions.set(s.plan_id, (suggestions.get(s.plan_id) ?? 0) + 1);

  // The parent who is logged in and gets the plan (a function of the database: a parent can not read the contacts).
  const mine = new Map<string, boolean>();
  await Promise.all(
    rows
      .filter((r) => accessOf.get(r.child_id) === "parent")
      .map(async (r) => {
        const { data: yes } = await supabase.rpc("care_plan_is_parent", { p_plan: r.id });
        mine.set(r.id, yes === true);
      }),
  );

  // The children of her plans whose Medication form this parent can't write (public.medication_roles).
  const unauthorised = new Set<string>();
  const asParent = [...new Set(rows.filter((r) => accessOf.get(r.child_id) === "parent").map((r) => r.child_id))];
  if (asParent.length > 0) {
    const { data, error } = await supabase.rpc("medication_roles", { p_children: asParent });
    if (!error) {
      const allowed = new Set(((data ?? []) as { child_id: string; role: string }[]).filter((x) => x.role === "parent" || x.role === "carer").map((x) => x.child_id));
      for (const id of asParent) if (!allowed.has(id)) unauthorised.add(id);
    }
  }

  // A draft the parent returned with a comment: the last thing written in its history says so (care_plan_parent_return).
  const returned = new Map<string, string>();
  const draftIds = rows.filter((r) => r.status === "draft").map((r) => r.id);
  if (draftIds.length > 0) {
    const { data } = await supabase.from("care_plan_events").select("plan_id, text, at").in("plan_id", draftIds).order("at", { ascending: false });
    const seen = new Set<string>();
    for (const e of (data ?? []) as { plan_id: string; text: string }[]) {
      if (seen.has(e.plan_id)) continue;
      seen.add(e.plan_id);
      if (e.text.startsWith(PARENT_RETURN)) returned.set(e.plan_id, e.text.slice(PARENT_RETURN.length).trim());
    }
  }

  // What the parent changed before signing, in the version that is being signed (care_plan_parent_edit).
  const changed = new Map<string, Set<string>>();
  const waiting = rows.filter((r) => r.status === "waiting");
  if (waiting.length > 0) {
    const { data } = await supabase.from("care_plan_events").select("plan_id, revision, text").in("plan_id", waiting.map((r) => r.id)).like("text", `${PARENT_CHANGE}%`);
    const revisionOf = new Map(waiting.map((r) => [r.id, r.revision]));
    for (const e of (data ?? []) as { plan_id: string; revision: number; text: string }[]) {
      if (revisionOf.get(e.plan_id) !== e.revision) continue;
      const list = changed.get(e.plan_id) ?? new Set<string>();
      for (const label of e.text.slice(PARENT_CHANGE.length).replace(/\.$/, "").split(",")) if (label.trim()) list.add(label.trim());
      changed.set(e.plan_id, list);
    }
  }

  // The Medication forms of each plan: a function of Medication (care_plan_medication). Until it exists, there are none.
  const meds = new Map<string, MedicationFact[]>();
  await Promise.all(
    rows
      .filter((r) => takesMedication(storedAnswers(r.answers)))
      .map(async (r) => {
        let { data } = await supabase.rpc("care_plan_medication", { p_plan: r.id });
        // A copy of a signed plan: its Medication forms are the ones of the plan it replaces, until it has its own.
        if (r.replaces_id && !(data as unknown[] | null)?.length) ({ data } = await supabase.rpc("care_plan_medication", { p_plan: r.replaces_id }));
        meds.set(
          r.id,
          ((data ?? []) as { form_id: string; medicine: string; signed: boolean; received: boolean }[]).map((m) => ({
            id: m.form_id,
            medicine: m.medicine,
            signed: Boolean(m.signed),
            received: Boolean(m.received),
          })),
        );
      }),
  );

  const coordinatorOnly = !((await readStoredRules(me.service?.id ?? "")).get(kind.key)?.educatorStarts ?? !kind.coordinatorStarts);

  // A plan the family never gets (Court Order) is not theirs to read, whatever the database still allows.
  return rows.filter((r) => !(kind.noParent && accessOf.get(r.child_id) === "parent")).map((r) => {
    const frame = withoutParent(kind, withDates(withComment(r.kind, kindForm ? readContent(kindForm, r.frame) : (r.frame as FormContent))));
    const answers = storedAnswers(r.answers);
    // review_on is the renewal date: a plan already sent keeps its answers as they are when that date is changed.
    if (r.review_on) answers[RENEWAL_FIELD] = r.review_on;
    const planParts = parts(r.parts);
    const educators = [
      ...new Set(
        (careOf_(care, r.child_id)).filter((c) => !c.endsOn || c.endsOn >= today).map((c) => c.educatorName),
      ),
    ];
    const sigs = signatures.get(r.id) ?? [];
    // Court Order: with two educators, the first one of "Cared for by" signs (docs/base-court-order.md, question 10).
    const signer = kind.confidential
      ? careOf_(care, r.child_id)
          .filter((c) => !c.endsOn || c.endsOn >= today)
          .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.educatorId.localeCompare(b.educatorId))[0]
      : undefined;
    const parentName = kind.noParent ? null : r.parent_name;
    const steps = lifeSteps({
      status: r.status,
      revision: r.revision,
      content: frame,
      returnedByParent: returned.has(r.id),
      answers,
      signatures: sigs,
      medication: meds.get(r.id) ?? [],
      oneSheet: Boolean(kind.acknowledgement),
      approval: r.approval ?? null,
      names: { parent: parentName ?? "The parent", educator: r.educator_name ?? signer?.educatorName ?? educators[0] ?? "The educator", service: "The coordinator", creator: r.created_by_name },
      day,
    });
    const who = whoHasIt(steps, r.status, me.profile?.fullName ?? "");
    return {
      id: r.id,
      kind: r.kind,
      childId: r.child_id,
      childName: byChild.get(r.child_id)?.name ?? "Child",
      dateOfBirth: byChild.get(r.child_id)?.dob ?? null,
      access: accessOf.get(r.child_id) ?? "view",
      title: r.title,
      templateKey: r.template_key,
      templateName: r.template_name,
      status: r.status,
      state: stateOf(r.status, r.review_on, today),
      revision: r.revision,
      frame,
      answers,
      parts: planParts,
      parentReturn: returned.get(r.id) ?? null,
      parentChanged: changed.has(r.id) ? [...changed.get(r.id)!].join(", ") : null,
      parentContactId: kind.noParent ? null : r.parent_contact_id,
      parentName,
      isParent: !kind.noParent && (mine.get(r.id) ?? false),
      mayCreateMedication: unauthorised.has(r.child_id) ? false : undefined,
      reviewOn: r.review_on,
      archivedReason: r.archived_reason,
      createdByName: r.created_by_name,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      startedOn: r.started_on,
      educators,
      educatorIds: [...new Set(careOf_(care, r.child_id).filter((c) => !c.endsOn || c.endsOn >= today).map((c) => c.educatorId))],
      hereToday: careOf_(care, r.child_id).some((c) => c.startsOn <= today && (!c.endsOn || c.endsOn >= today) && c.days.includes(weekday)),
      pendingSuggestions: suggestions.get(r.id) ?? 0,
      level: planLevel(frame, answers),
      signatures: sigs,
      steps,
      medication: meds.get(r.id) ?? [],
      replacesId: r.replaces_id ?? null,
      renewalId: renewals.get(r.id) ?? null,
      changedFrom: r.changed_from ? storedAnswers(r.changed_from) : null,
      changedByName: r.changed_by_name ?? null,
      changeReason: r.change_reason ?? null,
      educatorId: r.educator_id ?? signer?.educatorId ?? null,
      educatorName: r.educator_name ?? signer?.educatorName ?? educators[0] ?? null,
      notMySignature: Boolean(signer && accessOf.get(r.child_id) === "view" && signer.educatorId !== me.id),
      approval: r.approval ?? null,
      coordinatorOnly,
      with: who.with,
      missing: who.missing,
      missingLine: who.line,
    };
  });
}

function careOf_(care: Map<string, CareRow[]>, childId: string): CareRow[] {
  return care.get(childId) ?? [];
}

/** The frame a new plan starts with: the service's published copy, else Irene's, else the one of the code. */
export async function frameFor(kind: PlanKind, serviceId: string): Promise<FormContent> {
  return withoutParent(kind, withDates(withComment(kind.key, (await effectiveForm(kind.frameKind, serviceId)).content)));
}

/** The children this person can start a plan for: their own (an educator) or those of their educators (a coordinator). */
export async function readPlanChildren(me: CurrentUser): Promise<ChildListRow[]> {
  const children = await readChildren(me);
  return children.filter((c) => (c.access === "edit" || c.access === "view") && c.status !== "left");
}

export type StartPerson = {
  name: string;
  relationship: string;
  phone: string;
  parentGuardian: boolean;
  emergency: boolean;
  canCollect: boolean;
  mustNotCollect: boolean;
  mustNotCollectNote: string;
  /** false = a court order: they see nothing of this child in the app. */
  seesChild: boolean;
  contactId: string;
  hasLogin: boolean;
};

/** The adults of a child's file that start General information (docs/base-medical-condition.md: "empieza con datos del niño"). */
export async function readStartPeople(childId: string): Promise<StartPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("child_contacts")
    .select("contact_id, relationship, relationship_other, parent_guardian, emergency_contact, can_collect, must_not_collect, must_not_collect_note, contacts(first_name, last_name, phone, user_id)")
    .eq("child_id", childId);
  if (error) throw failed(error, "the people of the child");
  const hidden = await readHidden();
  type Row = {
    contact_id: string;
    relationship: Relationship;
    relationship_other: string | null;
    parent_guardian: boolean;
    emergency_contact: boolean;
    can_collect: boolean;
    must_not_collect: boolean;
    must_not_collect_note: string | null;
    contacts: { first_name: string; last_name: string; phone: string | null; user_id: string | null } | null;
  };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.contacts)
    .map((r) => ({
      contactId: r.contact_id,
      name: fullName({ firstName: r.contacts!.first_name, lastName: r.contacts!.last_name }),
      relationship: relationshipLabel({ relationship: r.relationship, relationshipOther: r.relationship_other }),
      phone: r.contacts!.phone ?? "",
      parentGuardian: r.parent_guardian,
      emergency: r.emergency_contact,
      canCollect: r.can_collect,
      mustNotCollect: r.must_not_collect,
      mustNotCollectNote: r.must_not_collect_note ?? "",
      seesChild: !hidden.has(`${r.contact_id}:${childId}`),
      hasLogin: Boolean(r.contacts!.user_id),
    }));
}

/** Children that need a plan of this kind (ticked in their file) and have none yet. */
export async function childrenNeedingPlan(kind: PlanKind, children: ChildListRow[], plans: CarePlan[]): Promise<ChildListRow[]> {
  if (!kind.need) return [];
  const has = new Set(plans.filter((p) => p.status !== "archived").map((p) => p.childId));
  return children.filter((c) => c.needs.some((n) => n.need === kind.need) && !has.has(c.id));
}

export type PlanEvent = { id: string; revision: number; text: string; byName: string; at: string };

/** The history of a plan (care_plan_events), newest first. */
/**
 * The history of a plan for the parent it goes to (the caller checked that): read with the key of the server, and only the
 * lines a parent may see (parentHistory).
 */
export async function readParentEvents(planId: string): Promise<PlanEvent[]> {
  const { data, error } = await createAdminClient()
    .from("care_plan_events")
    .select("id, revision, text, by_name, at")
    .eq("plan_id", planId)
    .order("at", { ascending: false });
  // Without the permission of the server on the table (SQL of 22/12/2026) the plan opens all the same, with no history.
  if (error) {
    console.error(`Could not read the history for the parent: ${error.message}`);
    return [];
  }
  const rows = data as { id: string; revision: number; text: string; by_name: string; at: string }[];
  return parentHistory(rows.map((r) => ({ id: r.id, revision: r.revision, text: r.text, byName: r.by_name, at: r.at })));
}

export async function readEvents(planId: string): Promise<PlanEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plan_events")
    .select("id, revision, text, by_name, at")
    .eq("plan_id", planId)
    .order("at", { ascending: false });
  if (error) throw failed(error, "the history");
  return (data as { id: string; revision: number; text: string; by_name: string; at: string }[]).map((r) => ({
    id: r.id,
    revision: r.revision,
    text: r.text,
    byName: r.by_name,
    at: r.at,
  }));
}

export type PlanRevision = { revision: number; savedAt: string; savedBy: string; frame: FormContent; answers: Answers };

/** The versions saved as they were signed (care_plan_revisions), newest first. */
export async function readRevisions(planId: string, kind: PlanKind): Promise<PlanRevision[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plan_revisions")
    .select("revision, frame, answers, saved_by_name, saved_at")
    .eq("plan_id", planId)
    .order("revision", { ascending: false });
  if (error) throw failed(error, "the versions");
  const kindForm = formKind(kind.frameKind);
  return (data as { revision: number; frame: unknown; answers: unknown; saved_by_name: string | null; saved_at: string }[]).map((r) => ({
    revision: r.revision,
    savedAt: r.saved_at,
    savedBy: r.saved_by_name ?? "",
    frame: kindForm ? readContent(kindForm, r.frame) : (r.frame as FormContent),
    answers: storedAnswers(r.answers),
  }));
}

/** The drawings of the signatures of a plan (only through a function that checks who may see them): signature id -> picture. */
export async function readSignatureImages(planId: string): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("care_plan_signature_images", { p_plan: planId });
  if (error) return {};
  return Object.fromEntries(((data ?? []) as { sig_id: string; image: string }[]).map((r) => [r.sig_id, r.image]));
}

export type Suggestion = {
  id: string;
  revision: number;
  fieldKey: string;
  rowId: string;
  columnKey: string;
  rowText: string;
  oldText: string;
  newText: string;
  reason: string;
  byName: string;
  status: "pending" | "accepted" | "declined";
  decidedBy: string | null;
  decidedAt: string | null;
  note: string | null;
  createdAt: string;
};

/** The changes the educators suggested in a plan (care_plan_suggestions), newest first. */
export async function readSuggestions(planId: string): Promise<Suggestion[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_plan_suggestions")
    .select("id, revision, field_key, row_id, column_key, row_text, old_text, new_text, reason, by_name, status, decided_by_name, decided_at, note, created_at")
    .eq("plan_id", planId)
    .order("created_at", { ascending: false });
  if (error) {
    if (isMissing(error)) return [];
    throw failed(error, "the suggestions");
  }
  return (data as Record<string, string | number | null>[]).map((r) => ({
    id: r.id as string,
    revision: r.revision as number,
    fieldKey: r.field_key as string,
    rowId: r.row_id as string,
    columnKey: r.column_key as string,
    rowText: (r.row_text as string) ?? "",
    oldText: (r.old_text as string) ?? "",
    newText: r.new_text as string,
    reason: (r.reason as string) ?? "",
    byName: r.by_name as string,
    status: r.status as Suggestion["status"],
    decidedBy: (r.decided_by_name as string | null) ?? null,
    decidedAt: (r.decided_at as string | null) ?? null,
    note: (r.note as string | null) ?? null,
    createdAt: r.created_at as string,
  }));
}
