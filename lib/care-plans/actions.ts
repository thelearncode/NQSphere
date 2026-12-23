"use server";

import { refresh } from "next/cache";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { notifyPeople } from "@/lib/email/notify";
import { orderPhotos, peopleProblem } from "@/lib/care-plans/court-order-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { openChat } from "@/lib/chat/actions";
import { checkSignatureImage } from "@/lib/signature/image";
import { checkAnswers, designKeys, visibleKeys } from "@/lib/forms/answers";
import { newRowId, rowsOf, startingRows } from "@/lib/forms/table";
import type { Answers, FieldDef, FormContent, PlanSigner, TableRow } from "@/lib/forms/types";
import { planKind, type PlanKind } from "@/lib/care-plans/kinds";
import { readsOnly, RENEWAL_FIELD, reviewDayAfter, roleOfAccess, SIGNATURES_SECTION, parentEditsKind, parentSections, staffSections } from "@/lib/care-plans/model";
import { frameFor, isMissing, NOT_SET_UP, readPlans, readStartPeople, UUID, type CarePlan } from "@/lib/care-plans/read";
import { frameWithRules } from "@/lib/care-plans/rules";
import { rulesFor } from "@/lib/care-plans/rules-read";
import { templateOf } from "@/lib/care-plans/templates";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";

// What is done in the plans of the child (docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026). Who may do each
// thing is also checked by the database (RLS of care_plans); here the answers are checked against the frame, and the
// events are written. Phase 1: create, save the draft and mark each part done.

const NO = "You can't do this.";
const WITH_COORDINATOR = "The coordinator is checking it. Take it back to change it.";

async function user(kindKey: string): Promise<{ me: CurrentUser; kind: PlanKind } | null> {
  const kind = planKind(kindKey);
  const me = await getCurrentUser();
  if (!kind || !me?.service || !hasAuth(me, kind.auth)) return null;
  return { me, kind };
}

const dbMessage = (error: { code?: string; message: string }) => fail(isMissing(error) ? NOT_SET_UP : error.message);

const READ_ONLY = "Only the coordinator changes this plan. You can read it and sign it.";

async function planOf(me: CurrentUser, kind: PlanKind, id: string): Promise<CarePlan | null> {
  if (!UUID.test(id)) return null;
  return (await readPlans(me, kind, { id }))[0] ?? null;
}

async function logEvent(planId: string, serviceId: string, me: CurrentUser, text: string, revision: number) {
  const supabase = await createClient();
  const { error } = await supabase.from("care_plan_events").insert({
    plan_id: planId,
    service_id: serviceId,
    revision,
    text,
    by_user: me.id,
    by_name: me.profile?.fullName ?? "Someone",
  });
  // The plan is already saved: a line of the history that could not be written is only logged.
  if (error) console.error(`Could not write the history of a plan: ${error.message}`);
}

/**
 * A frame with a date question "renew_on" (Support Plans; Irene, 16/12/2026: the renewal date is in the document itself):
 * that answer IS the day the plan is checked again (review_on), so the list, the Calendar and To do show one date only.
 */
const RENEW = RENEWAL_FIELD;
const hasRenewDate = (content: FormContent) => content.sections.some((s) => s.fields.some((f) => f.key === RENEW && f.type === "date"));

/** The frame with nothing required: a draft can be saved half written (Irene, 16/12/2026: "guardar el borrador"). */
function relaxed(content: FormContent): FormContent {
  return {
    ...content,
    sections: content.sections.map((s) => ({ ...s, fields: s.fields.map((f): FieldDef => ({ ...f, required: false })) })),
  };
}

/** The answers a new plan starts with: the adults of the child's file, and the rows of the template (none for "Blank"). */
async function startingAnswers(
  frame: FormContent,
  childId: string,
  vars: { child: string; condition: string; service: string },
  template: { key: string; comm: Record<string, string>[]; risks: Record<string, string>[] } | null,
  kind: PlanKind,
): Promise<{ answers: Answers; parentContactId: string | null; parentName: string | null }> {
  const people = await readStartPeople(childId);
  // Confidential plans (Court Order): who must not collect is never one of the parents who can get it.
  // Nobody who sees nothing of the child in the app (a court order) is offered as the parent who gets it.
  const parents = people.filter((p) => p.parentGuardian && p.seesChild && !(kind.confidential && p.mustNotCollect));
  // The plan goes to the first parent who can log in (the one marked "Gets the plan" can be changed in the sheet).
  const gets = kind.noParent ? null : (parents.find((p) => p.hasLogin) ?? parents[0] ?? null);
  const answers: Answers = {};
  for (const f of frame.sections.flatMap((s) => s.fields)) {
    // A question with the answers of the templates ("Kind of order") starts with the one of the chosen template.
    if (f.type === "choice" && template && f.options?.some((o) => o.key === template.key)) answers[f.key] = template.key;
    if (f.type !== "table" || !f.table) continue;
    if (f.table.startWith === "parents") {
      answers[f.key] = parents.map((p) => {
        const row: Record<string, string> = { _id: newRowId(), name: p.name, relationship: p.relationship };
        if (p.phone) row.phone = p.phone;
        if (gets && p.contactId === gets.contactId) row.gets = "yes";
        return row as TableRow;
      });
    } else if (f.table.startWith === "emergency_contacts") {
      answers[f.key] = people
        .filter((p) => p.emergency)
        .map((p) => {
          const row: Record<string, string> = { _id: newRowId(), name: p.name, relationship: p.relationship };
          if (p.phone) row.phone = p.phone;
          return row as TableRow;
        });
    } else if (f.table.startWith === "can_collect") {
      answers[f.key] = people
        .filter((p) => p.canCollect && !p.mustNotCollect)
        .map((p) => {
          const row: Record<string, string> = { _id: newRowId(), name: p.name, relationship: p.relationship };
          if (p.phone) row.phone = p.phone;
          return row as TableRow;
        });
    } else if (f.table.startWith === "must_not_collect") {
      answers[f.key] = people
        .filter((p) => p.mustNotCollect)
        .map((p) => {
          const row: Record<string, string> = { _id: newRowId(), name: p.name, relationship: p.relationship };
          if (p.mustNotCollectNote) row.note = p.mustNotCollectNote.slice(0, 300);
          return row as TableRow;
        });
    } else if (template && f.key === "comm") {
      answers[f.key] = startingRows(f.table, vars, template.comm);
    } else if (template && f.key === "risks") {
      answers[f.key] = startingRows(f.table, vars, template.risks);
    }
  }
  for (const [k, v] of Object.entries(answers)) if (Array.isArray(v) && v.length === 0) delete answers[k];
  return { answers, parentContactId: gets?.contactId ?? null, parentName: gets?.name ?? null };
}

/** A new plan: for one child, with the name of the condition, from a template or blank (templateKey null). */
export async function createPlan(
  kindKey: string,
  childId: string,
  title: string,
  templateKey: string | null,
): Promise<ActionResult & { id?: string }> {
  const who = await user(kindKey);
  if (!who) return fail(NO);
  const { me, kind } = who;
  const service = me.service!;
  if (!UUID.test(childId)) return fail("Choose the child.");
  const name = typeof title === "string" ? title.trim().slice(0, 120) : "";
  if (name.length < 2) return fail(`${kind.titleLabel} is required.`);

  const supabase = await createClient();
  const [access, child] = await Promise.all([
    supabase.rpc("child_access", { p_child: childId }),
    supabase.from("children").select("first_name, last_name").eq("id", childId).maybeSingle(),
  ]);
  if (access.error) return dbMessage(access.error);
  if ((access.data !== "edit" && access.data !== "view") || !child.data) return fail(NO);
  // Who can start it, and who signs it, is decided by the service (Plan rules; docs/base-reglas-planes.md). The coordinator
  // and the Service Admin (access "edit") can always start it.
  const design = await frameFor(kind, service.id);
  const rules = await rulesFor(kind, service.id, design);
  if (!rules.educatorStarts && access.data !== "edit") return fail(`The coordinator starts a ${kind.noun.toLowerCase()}. Ask them.`);

  const template = templateKey ? await templateOf(kind.key, service.id, templateKey) : null;
  if (templateKey && !template) return fail("This template does not exist any more.");
  const frame = frameWithRules(kind, design, rules, access.data === "edit" ? "coordinator" : "educator");
  const today = todayIn(timeZoneOf(me));
  const { answers, parentContactId, parentName } = await startingAnswers(
    frame,
    childId,
    { child: child.data.first_name as string, condition: name, service: service.name },
    template,
    kind,
  );
  const reviewOn = reviewDayAfter(today, frame.plan?.reviewMonths ?? 12);
  if (hasRenewDate(frame)) answers[RENEW] = reviewOn;

  const { data, error } = await supabase
    .from("care_plans")
    .insert({
      service_id: service.id,
      kind: kind.key,
      child_id: childId,
      title: name,
      template_key: template?.key ?? null,
      template_name: template?.name ?? null,
      status: "draft",
      revision: 1,
      frame,
      answers,
      parts: {},
      parent_contact_id: parentContactId,
      parent_name: parentName,
      started_on: today,
      review_on: reviewOn,
      created_by: me.id,
      created_by_name: me.profile?.fullName ?? "Someone",
    })
    .select("id")
    .single();
  if (error) return dbMessage(error);
  const id = data.id as string;
  await logEvent(id, service.id, me, template ? `Created from the ${template.name} template.` : "Created blank.", 1);
  refresh();
  return { ok: "Plan created.", id };
}

/**
 * The coordinator and the educator of the child change the Renewal date of a plan until everybody has signed it: a signed
 * plan can not be touched (Irene, 23/12/2026). While it waits for signatures only the date moves, with a line in the
 * history; a draft keeps it in its answers too.
 */
export async function setRenewal(kindKey: string, planId: string, date: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, plan } = found;
  if (plan.status === "archived") return fail("This plan is archived.");
  if (plan.status === "signed") return fail("A signed plan can't be changed.");
  const day = typeof date === "string" ? date : "";
  const real = /^\d{4}-\d{2}-\d{2}$/.test(day) && new Date(`${day}T00:00:00Z`).toJSON()?.startsWith(day);
  if (!real) return fail("Choose the renewal date.");
  if (day === plan.reviewOn) return ok("Saved.");
  const supabase = await createClient();
  const change = plan.status === "draft" ? { review_on: day, answers: { ...plan.answers, [RENEW]: day } } : { review_on: day };
  const { error } = await supabase.from("care_plans").update({ ...change, updated_at: new Date().toISOString() }).eq("id", plan.id);
  if (error) return dbMessage(error);
  await logEvent(plan.id, me.service!.id, me, `Renewal date changed to ${formatDate(day, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me))}.`, plan.revision);
  refresh();
  return ok("Renewal date saved.");
}

/** Saves what the staff wrote in the plan (a draft: nothing is required). Only the parts that are not with the parent. */
export async function savePlan(kindKey: string, planId: string, draft: Record<string, unknown>): Promise<ActionResult> {
  const who = await user(kindKey);
  if (!who) return fail(NO);
  const { me, kind } = who;
  const plan = await planOf(me, kind, planId);
  if (!plan) return fail("This plan does not exist.");
  if (plan.access !== "edit" && plan.access !== "view") return fail(NO);
  if (readsOnly(plan)) return fail(READ_ONLY);
  if (plan.status !== "draft") return fail("A plan that was sent for signatures can't be changed here.");
  if (plan.approval === "asked" && plan.access === "view") return fail(WITH_COORDINATOR);

  const today = todayIn(timeZoneOf(me));
  const result = checkAnswers(relaxed(plan.frame), draft, { today }, me.service!.id);
  if (!result.ok) return fail(result.error);
  const shown = visibleKeys(plan.frame, result.answers, { today });
  const open = new Set(
    plan.frame.sections.filter((s) => staffSections(plan.frame).includes(s.key)).flatMap((s) => s.fields.map((f) => f.key)),
  );
  // What is not the staff's now (a part with the parent) and what the frame no longer asks stay as they were.
  const frameKeys = designKeys(plan.frame);
  const next: Answers = {};
  for (const [k, v] of Object.entries(plan.answers)) if (!open.has(k) || !frameKeys.has(k)) next[k] = v;
  for (const [k, v] of Object.entries(result.answers)) if (open.has(k) && shown.has(k)) next[k] = v;

  const supabase = await createClient();
  const gets = await parentMarked(plan, next);
  const renew = next[RENEW];
  const review = hasRenewDate(plan.frame) && typeof renew === "string" && renew ? { review_on: renew } : {};
  const { error } = await supabase.from("care_plans").update({ answers: next, ...gets, ...review, updated_at: new Date().toISOString() }).eq("id", plan.id);
  if (error) return dbMessage(error);
  refresh();
  return { ok: "Saved." };
}

/**
 * The parent changes the general information and what is about their child before signing (Irene, 22/12/2026). The
 * database keeps only those parts and writes in the history what changed (care_plan_parent_edit).
 */
export async function parentEdit(kindKey: string, planId: string, draft: Record<string, unknown>): Promise<ActionResult> {
  const who = await user(kindKey);
  if (!who) return fail(NO);
  const { me, kind } = who;
  const plan = await planOf(me, kind, planId);
  if (!plan || plan.access !== "parent" || !parentEditsKind(kind.key)) return fail(NO);
  if (plan.status !== "waiting") return fail("The plan is not open for changes now.");
  const today = todayIn(timeZoneOf(me));
  const result = checkAnswers(relaxed(plan.frame), draft, { today }, me.service!.id);
  if (!result.ok) return fail(result.error);
  const open = new Set(
    plan.frame.sections.filter((s) => parentSections(plan.frame).includes(s.key)).flatMap((s) => s.fields.map((f) => f.key)),
  );
  const mine = Object.fromEntries(Object.entries(result.answers).filter(([k]) => open.has(k)));
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_parent_edit", { p_plan: plan.id, p_answers: mine, p_name: plan.parentName ?? nameOf(me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("Saved. You can sign at the end of the plan.");
}

/**
 * The parent the plan goes to is the one marked "Gets the plan": the adult of the child's file with that name. Nobody
 * marked, or a name that is not a parent of the file (or who may not see a confidential plan) = no parent, and the plan
 * can't be sent. Empty = the frame has no such table.
 */
async function parentMarked(plan: CarePlan, answers: Answers): Promise<{ parent_contact_id?: string | null; parent_name?: string | null }> {
  const field = plan.frame.sections.flatMap((s) => s.fields).find((f) => f.table?.startWith === "parents");
  const radio = field?.table?.columns.find((c) => c.type === "radio");
  if (!field || !radio) return {};
  const name = rowsOf(answers[field.key]).find((r) => r[radio.key] === "yes")?.name?.trim().toLowerCase();
  const confidential = planKind(plan.kind)?.confidential;
  const person = name
    ? (await readStartPeople(plan.childId)).find(
        (p) => p.parentGuardian && p.seesChild && p.name.trim().toLowerCase() === name && !(confidential && p.mustNotCollect),
      )
    : undefined;
  return { parent_contact_id: person?.contactId ?? null, parent_name: person?.name ?? null };
}

/**
 * A plan that was never signed (a draft, or sent but with no signature yet, and never changed) can be deleted: it was
 * made by mistake or is not needed (Irene, 20/12/2026). The child is then "missing" the plan again in To do and in the
 * list. A plan that was signed in any version is archived instead. The Medication forms linked to it stay, unlinked.
 */
export async function deletePlan(kindKey: string, planId: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  // As archiving: the coordinator, and the educator of the child in Parent Requirements.
  if (!found || (found.plan.access !== "edit" && !found.kind.acknowledgement)) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, kind, plan } = found;
  if ((plan.status !== "draft" && plan.status !== "waiting") || plan.revision !== 1 || plan.signatures.length > 0) {
    return fail("A plan that was signed is archived, not deleted.");
  }
  const supabase = await createClient();
  const photos = kind.confidential ? await orderPhotos(plan.id, me.service!.id) : null;
  const { error } = await supabase.rpc("care_plan_delete", { p_plan: plan.id });
  if (error) return dbMessage(error);
  await photos?.();
  refresh();
  return ok("Deleted.");
}

// ---- The flow: send, sign, take back, change, archive (the database functions do the change and check who may)

const nameOf = (me: CurrentUser) => me.profile?.fullName ?? "Someone";

/** Who writes the plan now: the coordinator ("edit" access to the child) or the educator ("view"). */
const authorOf = (plan: CarePlan): "educator" | "coordinator" => (plan.access === "edit" ? "coordinator" : "educator");

const tellToSign = (plan: CarePlan) => tellParent(plan, `The plan for ${plan.childName.split(" ")[0]} is ready for you to read and sign.`, "Read and sign");

/** The email of the parent who gets the plan (staff read the contacts; a failure never stops what was done). */
async function tellParent(plan: CarePlan, line: string, button: string) {
  // A plan the family never gets (Court Order; Irene, 22/12/2026): nothing is sent to them.
  if (!plan.parentContactId || planKind(plan.kind)?.noParent) return;
  try {
    if ((await readStartPeople(plan.childId)).some((p) => p.contactId === plan.parentContactId && !p.seesChild)) return;
    const supabase = await createClient();
    const { data } = await supabase.from("contacts").select("first_name, last_name, email").eq("id", plan.parentContactId).maybeSingle();
    const email = data?.email as string | null | undefined;
    if (!email) return;
    const kind = planKind(plan.kind);
    await notifyPeople([{ email, name: `${data!.first_name} ${data!.last_name}`.trim() }], {
      subject: `${kind?.noun ?? "Plan"} for ${plan.childName.split(" ")[0]}`,
      line,
      path: `${kind?.href ?? ""}/${plan.id}`,
      button,
    });
  } catch (error) {
    console.error(`Could not tell the parent of a plan: ${error instanceof Error ? error.message : error}`);
  }
}

const withoutSignatures = (content: FormContent): FormContent => ({ ...content, sections: content.sections.filter((s) => s.key !== SIGNATURES_SECTION) });

async function staffPlan(kindKey: string, planId: string) {
  const who = await user(kindKey);
  if (!who) return null;
  const plan = await planOf(who.me, who.kind, planId);
  if (!plan || (plan.access !== "edit" && plan.access !== "view")) return null;
  return { ...who, plan };
}

/** What is missing before a plan can leave the writer (to the signatures, or to the coordinator): null = nothing. */
async function readyProblem(me: CurrentUser, plan: CarePlan): Promise<string | null> {
  const checked = checkAnswers(withoutSignatures(plan.frame), plan.answers, { today: todayIn(timeZoneOf(me)) }, me.service!.id);
  if (!checked.ok) return checked.error;
  // A frame that asks for a report "or why there is none" (Support Plans): one of the two.
  const asksWhy = plan.frame.sections.some((s) => s.fields.some((f) => f.key === "report_none"));
  const report = plan.answers.report;
  if (asksWhy && !(Array.isArray(report) && report.length > 0) && !String(plan.answers.report_none ?? "").trim()) {
    return "Upload the report from a professional, or write why there is none.";
  }
  if (!plan.parentContactId && !planKind(plan.kind)?.noParent) return "Choose the parent who gets the plan (the radio \"Gets the plan\" of General information).";
  return peopleProblem(plan);
}

/** Sends the plan for signatures (to the parent first, where the design says so): every required question answered. */
export async function sendPlan(kindKey: string, planId: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, plan } = found;
  if (plan.status !== "draft") return fail("The plan was already sent.");
  if (plan.frame.plan?.approval) return fail("This plan goes to the coordinator first: send it for approval.");
  const notReady = await readyProblem(me, plan);
  if (notReady) return fail(notReady);
  const supabase = await createClient();
  // The educator who changed it signs first, then the others (Irene, 23/12/2026: "Sí, ella primero"). Changed = taken back
  // after somebody had signed, or a copy of a signed plan. Anybody else sends it in the order of the design.
  const current = plan.frame.plan?.signers ?? [];
  const design = (await frameFor(found.kind, me.service!.id)).plan?.signers ?? [];
  const usual = [...design.filter((r) => current.includes(r)), ...current.filter((r) => !design.includes(r))];
  const sheFirst = plan.access === "view" && Boolean(plan.changedFrom || plan.replacesId) && usual.includes("educator");
  const signers: PlanSigner[] = sheFirst ? ["educator", ...usual.filter((r) => r !== "educator")] : usual;
  if (signers.join() !== current.join()) {
    const frame = { ...plan.frame, plan: { ...plan.frame.plan!, signers } };
    const { error: orderError } = await supabase.from("care_plans").update({ frame }).eq("id", plan.id);
    if (orderError) return dbMessage(orderError);
  }
  const { error } = await supabase.rpc("care_plan_send", { p_plan: plan.id, p_name: nameOf(me) });
  if (error) return dbMessage(error);
  // The parent is told when it is their turn: now, or once the educator has signed (signPlan).
  if (signers[0] === "parent") await tellToSign(plan);
  refresh();
  return ok("Sent for signatures.");
}

/**
 * The educator sends what she wrote to the coordinator (Plan rules: "Coordinator approves first"). The plan stays a draft
 * until the coordinator decides; the database function writes the request that her coordinators see in Approvals.
 */
export async function askApproval(kindKey: string, planId: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, plan } = found;
  if (plan.access !== "view" || plan.status !== "draft" || !plan.frame.plan?.approval) return fail(NO);
  if (plan.approval === "asked") return fail("The coordinator already has it.");
  const notReady = await readyProblem(me, plan);
  if (notReady) return fail(notReady);
  const supabase = await createClient();
  const title = `${plan.childName} · ${plan.title}`;
  const { error } = await supabase.rpc("care_plan_ask_approval", { p_plan: plan.id, p_title: title.slice(0, 200), p_name: nameOf(me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("Sent to the coordinator for approval.");
}

/** The educator (or the coordinator) takes it back from the coordinator, to change it. */
export async function takeBackApproval(kindKey: string, planId: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_unask", { p_plan: found.plan.id, p_name: nameOf(found.me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("Taken back: you can change it again.");
}

/**
 * The coordinator decides. Approving sends it to the signatures at once and, if the service signs, draws her signature in
 * the same step (hers is the first one). Asking for changes returns it to the educator with the comment.
 */
export async function decideApproval(
  kindKey: string,
  planId: string,
  decision: "approved" | "changes_requested",
  comment: string,
  signature: string | null,
): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found || found.plan.access !== "edit") return fail(NO);
  const { me, plan } = found;
  if (plan.status !== "draft" || plan.approval !== "asked") return fail("Nothing is waiting for approval.");
  if (decision !== "approved" && decision !== "changes_requested") return fail("Choose a decision.");
  const text = typeof comment === "string" ? comment.trim().slice(0, 500) : "";
  if (decision === "changes_requested" && !text) return fail("Write what the educator has to change.");
  let image: string | null = null;
  if (decision === "approved" && plan.frame.plan?.signers[0] === "service") {
    const checked = checkSignatureImage(signature);
    if (!checked.ok) return fail(checked.error);
    image = checked.image;
  }
  if (decision === "approved") {
    // The same checks as sending it: she may have changed it, or the people of the file.
    const notReady = await readyProblem(me, plan);
    if (notReady) return fail(notReady);
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_decide", { p_plan: plan.id, p_decision: decision, p_comment: text, p_image: image, p_name: nameOf(me) });
  if (error) return dbMessage(error);
  if (decision === "approved") await tellParent(plan, `The plan for ${plan.childName.split(" ")[0]} is ready for you to read and sign.`, "Read and sign");
  refresh();
  return ok(decision === "approved" ? (image ? "Approved and signed. It is with the signatures now." : "Approved. It is with the signatures now.") : "Sent back to the educator with your comment.");
}

/** Takes a plan that is waiting back to draft: the signatures of this version are withdrawn. */
export async function withdrawPlan(kindKey: string, planId: string, reason: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const text = typeof reason === "string" ? reason.trim().slice(0, 300) : "";
  if (!text) return fail("Write why you take it back.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_withdraw", { p_plan: found.plan.id, p_reason: text, p_name: nameOf(found.me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("The plan is a draft again. The signatures of this version were withdrawn.");
}

/**
 * A signed plan is never touched: a copy of it is made (Irene, 23/12/2026; docs/base-documentos-firmados.md). The copy is a
 * draft that everybody signs; the signed one stays in force and the database archives it when the copy is signed. A
 * confidential plan asks why and keeps it in the history.
 */
export async function copyPlan(kindKey: string, planId: string, reason = ""): Promise<ActionResult & { id?: string }> {
  const found = await staffPlan(kindKey, planId);
  if (!found || found.kind.acknowledgement) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, kind, plan } = found;
  const why = typeof reason === "string" ? reason.trim().slice(0, 300) : "";
  if (kind.confidential && !why) return fail("Write why you make a new copy.");
  if (plan.status !== "signed") return fail("Only a signed plan is copied.");
  if (plan.renewalId) return fail("A new copy of this plan is already open.");

  // The service key: an educator may copy a plan of their child even where only the coordinator starts one.
  const admin = createAdminClient();
  const { data: source, error: readError } = await admin.from("care_plans").select("*").eq("id", plan.id).eq("service_id", me.service!.id).single();
  if (readError) return dbMessage(readError);
  const row: Record<string, unknown> = { ...source };
  for (const key of ["id", "created_at", "updated_at", "archived_reason", "approval", "changed_from", "changed_by_name", "change_reason"]) delete row[key];

  const today = todayIn(timeZoneOf(me));
  // Signed by who the service wants today (Plan rules): its own design stays.
  const frame = frameWithRules(kind, plan.frame, await rulesFor(kind, me.service!.id), authorOf(plan));
  const answers: Answers = { ...plan.answers };
  for (const s of frame.sections) if (s.key === SIGNATURES_SECTION) for (const f of s.fields) delete answers[f.key];
  const review = reviewDayAfter(today, frame.plan?.reviewMonths ?? 12);
  if (hasRenewDate(frame)) answers[RENEW] = review;

  const { data, error } = await admin
    .from("care_plans")
    .insert({ ...row, status: "draft", revision: 1, frame, answers, parts: {}, replaces_id: plan.id, started_on: today, review_on: review, created_by: me.id, created_by_name: nameOf(me) })
    .select("id")
    .single();
  if (error) return dbMessage(error);
  const id = data.id as string;
  await logEvent(id, me.service!.id, me, `Copied from the signed plan.${why ? ` Why: ${why}` : ""}`, 1);
  await logEvent(plan.id, me.service!.id, me, "A new copy was opened. This one stays in force until the copy is signed.", plan.revision);
  refresh();
  return { ok: "A new copy is open. Change what you need and send it for signatures.", id };
}

export async function archivePlan(kindKey: string, planId: string, reason: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  // Parent Requirements: the educator of the child archives too.
  if (!found || (found.plan.access !== "edit" && !found.kind.acknowledgement)) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const text = typeof reason === "string" ? reason.trim().slice(0, 300) : "";
  if (!text) return fail("Write why you archive it.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_archive", { p_plan: found.plan.id, p_reason: text, p_name: nameOf(found.me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("Archived.");
}

/** Signs with the drawn signature. The role comes from the access to the child: the parent, the educator or the service. */
export async function signPlan(kindKey: string, planId: string, signature: string | null): Promise<ActionResult> {
  const who = await user(kindKey);
  if (!who) return fail(NO);
  const plan = await planOf(who.me, who.kind, planId);
  const role = plan ? roleOfAccess(plan.access) : null;
  if (!plan || !role) return fail(NO);
  if (role === "educator" && plan.notMySignature) return fail(`${plan.educatorName ?? "The first educator of the child"} signs this plan.`);
  const image = checkSignatureImage(signature);
  if (!image.ok) return fail(image.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_sign", { p_plan: plan.id, p_role: role, p_image: image.image, p_name: role === "parent" ? (plan.parentName ?? nameOf(who.me)) : nameOf(who.me) });
  if (error) return dbMessage(error);
  const order = plan.frame.plan?.signers ?? [];
  if (role === "educator" && order[order.indexOf("educator") + 1] === "parent") await tellToSign(plan);
  refresh();
  return ok("Signed.");
}

/**
 * The parent reads the plan and, if it is not all right, returns it with a comment (Irene, 20/12/2026): the plan goes back
 * to the staff as a draft, the signatures of this version are withdrawn and everything starts again. The comment is
 * the first thing the staff see. The other way is to sign it (signPlan).
 */
export async function returnPlan(kindKey: string, planId: string, comment: string): Promise<ActionResult> {
  const who = await user(kindKey);
  if (!who) return fail(NO);
  const { me, kind } = who;
  const plan = await planOf(me, kind, planId);
  if (!plan || plan.access !== "parent" || !plan.isParent) return fail(NO);
  const text = typeof comment === "string" ? comment.trim().slice(0, 300) : "";
  if (!text) return fail("Write what is not right, so the educators know what to change.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_parent_return", { p_plan: plan.id, p_comment: text, p_name: plan.parentName ?? nameOf(me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("Returned. The educators will change it and send it to you again.");
}

/** "Chat with Helen": opens the parent chat of the parent the plan goes to (Chat, docs/base-chat.md); answers its id in `ok`. */
export async function openPlanChat(kindKey: string, planId: string): Promise<ActionResult> {
  // The parent opens their own chat with the educators and the coordinator.
  const who = await user(kindKey);
  if (who && (await planOf(who.me, who.kind, planId))?.access === "parent") return openChat({ kind: "parent", personId: who.me.id });
  const found = await staffPlan(kindKey, planId);
  if (!found?.plan.parentContactId) return fail("This plan has no parent to chat with.");
  const supabase = await createClient();
  const { data } = await supabase.from("contacts").select("user_id").eq("id", found.plan.parentContactId).maybeSingle();
  const parent = data?.user_id as string | null | undefined;
  if (!parent) return fail("The parent is not in the app yet: there is no chat to open.");
  return openChat({ kind: "parent", personId: parent });
}

// ---- Only the confidential plan (Court Order)

/** The copies of the order once the plan was sent: they are not part of what is signed. */
export async function setPlanFiles(kindKey: string, planId: string, files: unknown): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found || !found.kind.confidential) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, kind, plan } = found;
  if (plan.status === "signed") return fail("A signed plan is not changed: make a new copy.");
  if (plan.status !== "waiting") return fail("Change the copies inside the plan.");
  if (!Array.isArray(files) || files.length > 10) return fail("At most 10 files.");
  const folder = `${me.service!.id}/${kind.frameKind}/`;
  const clean: { path: string; name: string; size: number; type: string }[] = [];
  for (const f of files as { path?: unknown; name?: unknown; size?: unknown; type?: unknown }[]) {
    const path = typeof f?.path === "string" ? f.path : "";
    if (!path.startsWith(folder) || path.includes("..")) return fail("This file is not of this plan.");
    clean.push({ path, name: String(f.name ?? "file").slice(0, 200), size: Number(f.size) || 0, type: String(f.type ?? "") });
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("care_plan_set_files", { p_plan: plan.id, p_files: clean, p_name: nameOf(me) });
  if (error) return dbMessage(error);
  refresh();
  return ok("Copies saved.");
}

/** Writes down that this person opened the plan. Silent: before the database update it does nothing. */
export async function logOpened(kindKey: string, planId: string): Promise<void> {
  const who = await user(kindKey);
  if (!who || !who.kind.confidential || !UUID.test(planId)) return;
  const supabase = await createClient();
  await supabase.rpc("care_plan_opened", { p_plan: planId });
}

// ---- Reminders, notes and the design

const REMINDED = "Reminder sent to the parent.";
const REMINDED_EDUCATOR = "Reminder sent to the educator.";

/** "Remind the parent": the email again, when it is their turn; at most one an hour (as in riskcare). */
export async function remindParent(kindKey: string, planId: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  const { me, plan } = found;
  const signing = plan.status === "waiting" && plan.steps.some((s) => s.key === "sign_parent" && s.state === "now");
  // A confidential plan, and a parent requirement, also remind the educator when the signature is hers.
  const educator =
    (found.kind.confidential || found.kind.acknowledgement) && plan.status === "waiting" && plan.steps.some((s) => s.key === "sign_educator" && s.state === "now")
      ? plan.educatorId
      : null;
  if (!signing && !educator) return fail("It is not their turn now.");
  const supabase = await createClient();
  const { data } = await supabase
    .from("care_plan_events")
    .select("id")
    .eq("plan_id", plan.id)
    .eq("text", educator ? REMINDED_EDUCATOR : REMINDED)
    .gte("at", new Date(Date.now() - 3_600_000).toISOString())
    .limit(1);
  if (data?.length) return fail("A reminder was sent less than an hour ago.");
  const first = plan.childName.split(" ")[0];
  const what = found.kind.acknowledgement ? "requirement" : "plan";
  if (educator) {
    const { data: to } = await createAdminClient().from("app_users").select("email").eq("id", educator).maybeSingle();
    const email = to?.email as string | null | undefined;
    if (!email) return fail("The educator has no email.");
    await notifyPeople([{ email, name: plan.educatorName ?? "" }], {
      subject: `${found.kind.noun} for ${first}`,
      line: `A reminder: the ${what} for ${first} is waiting for your signature.`,
      path: `${found.kind.href}/${plan.id}`,
      button: "Read and sign",
    });
  } else {
    await tellParent(plan, `A reminder: the ${what} for ${first} is waiting for your signature.`, "Read and sign");
  }
  await logEvent(plan.id, me.service!.id, me, educator ? REMINDED_EDUCATOR : REMINDED, plan.revision);
  refresh();
  return ok("Reminder sent.");
}

/** "Add a note": a call, a visit, an email outside the app. Only the staff read the history. */
export async function addNote(kindKey: string, planId: string, note: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  const text = typeof note === "string" ? note.trim().slice(0, 500) : "";
  if (!text) return fail("Write the note.");
  await logEvent(found.plan.id, found.me.service!.id, found.me, `Note: ${text}`, found.plan.revision);
  refresh();
  return ok("Note added.");
}

/** "Update to the current design": a draft takes the frame the service has published now; what was written stays. */
export async function updateDesign(kindKey: string, planId: string): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found) return fail(NO);
  if (readsOnly(found.plan)) return fail(READ_ONLY);
  const { me, kind, plan } = found;
  if (plan.status !== "draft") return fail("Only a draft can take the new design.");
  const design = await frameFor(kind, me.service!.id);
  const frame = frameWithRules(kind, design, await rulesFor(kind, me.service!.id, design), authorOf(plan));
  const supabase = await createClient();
  const { error } = await supabase.from("care_plans").update({ frame, updated_at: new Date().toISOString() }).eq("id", plan.id);
  if (error) return dbMessage(error);
  await logEvent(plan.id, me.service!.id, me, "Updated to the current design.", plan.revision);
  refresh();
  return ok("The plan uses the current design now.");
}

// ---- The educator's suggestions (Irene, 03/12/2026: she only proposes changes to the text of a strategy)

/** The rows of the plan an educator can suggest a change in: the table column the frame marks with `suggest`. */
function suggestTarget(plan: CarePlan, fieldKey: string, rowId: string) {
  const field = plan.frame.sections.flatMap((s) => s.fields).find((f) => f.key === fieldKey && f.type === "table");
  const column = field?.table?.suggest;
  if (!field?.table || !column) return null;
  const rows = Array.isArray(plan.answers[fieldKey]) ? (plan.answers[fieldKey] as TableRow[]) : [];
  const row = rows.find((r) => r._id === rowId);
  if (!row) return null;
  const first = field.table.columns[0]?.key;
  return { field, column, rows, row, rowText: first ? String(row[first] ?? "") : "" };
}

export async function suggestChange(kindKey: string, planId: string, fieldKey: string, rowId: string, text: string, reason: string): Promise<ActionResult> {
  const who = await user(kindKey);
  if (!who) return fail(NO);
  const plan = await planOf(who.me, who.kind, planId);
  if (!plan || plan.access !== "view" || plan.status === "archived") return fail(NO);
  const target = suggestTarget(plan, fieldKey, rowId);
  if (!target) return fail("This row can't have a suggestion.");
  const next = typeof text === "string" ? text.trim().slice(0, 3000) : "";
  const why = typeof reason === "string" ? reason.trim().slice(0, 500) : "";
  if (!next) return fail("Write what you suggest.");
  if (!why) return fail("Write why.");
  const old = String(target.row[target.column] ?? "");
  if (next === old) return fail("This is the same text.");
  const supabase = await createClient();
  const { error } = await supabase.from("care_plan_suggestions").insert({
    plan_id: plan.id,
    service_id: who.me.service!.id,
    revision: plan.revision,
    field_key: fieldKey,
    row_id: rowId,
    column_key: target.column,
    row_text: target.rowText.slice(0, 300),
    old_text: old,
    new_text: next,
    reason: why,
    by_user: who.me.id,
    by_name: nameOf(who.me),
  });
  if (error) return dbMessage(error);
  await logEvent(plan.id, who.me.service!.id, who.me, `Suggested a change: ${target.rowText.slice(0, 80)}.`, plan.revision);
  refresh();
  return ok("Sent to the coordinator.");
}

/** The coordinator decides: accept (with the text as suggested or changed) or decline with a reason. */
export async function decideSuggestion(
  kindKey: string,
  planId: string,
  suggestionId: string,
  decision: "accept" | "decline",
  text: string,
  note: string,
): Promise<ActionResult> {
  const found = await staffPlan(kindKey, planId);
  if (!found || found.plan.access !== "edit" || !UUID.test(suggestionId)) return fail(NO);
  const { me, plan } = found;
  const supabase = await createClient();
  const { data: s, error: readError } = await supabase
    .from("care_plan_suggestions")
    .select("id, field_key, row_id, column_key, status, new_text, row_text")
    .eq("id", suggestionId)
    .eq("plan_id", plan.id)
    .maybeSingle();
  if (readError) return dbMessage(readError);
  if (!s || s.status !== "pending") return fail("This suggestion was already decided.");
  const why = typeof note === "string" ? note.trim().slice(0, 500) : "";
  let changedId = plan.id;
  if (decision === "decline") {
    if (!why) return fail("Write why you decline it.");
  } else {
    if (plan.status === "waiting") return fail("The plan is waiting for signatures: take it back to draft first.");
    if (plan.status === "archived") return fail(NO);
    const target = suggestTarget(plan, s.field_key as string, s.row_id as string);
    if (!target) return fail("The row of this suggestion is not in the plan any more.");
    const finalText = typeof text === "string" && text.trim() ? text.trim().slice(0, 3000) : (s.new_text as string);
    // A signed plan is never touched: the change goes into a new copy of it (the rows keep their ids).
    if (plan.status === "signed") {
      const made = await copyPlan(kindKey, plan.id, "A suggestion of the educator");
      if (made.error !== undefined) return fail(made.error);
      changedId = made.id!;
    }
    const rows = target.rows.map((r) => (r._id === s.row_id ? ({ ...r, [target.column]: finalText } as TableRow) : r));
    const { error } = await supabase
      .from("care_plans")
      .update({ answers: { ...plan.answers, [s.field_key as string]: rows }, updated_at: new Date().toISOString() })
      .eq("id", changedId);
    if (error) return dbMessage(error);
    await supabase.from("care_plan_suggestions").update({ new_text: finalText }).eq("id", suggestionId);
  }
  const { error } = await supabase
    .from("care_plan_suggestions")
    .update({ status: decision === "accept" ? "accepted" : "declined", decided_by_name: nameOf(me), decided_at: new Date().toISOString(), note: why || null })
    .eq("id", suggestionId);
  if (error) return dbMessage(error);
  await logEvent(plan.id, me.service!.id, me, `${decision === "accept" ? "Accepted" : "Declined"} a suggestion: ${String(s.row_text ?? "").slice(0, 80)}.`, plan.revision);
  refresh();
  return ok(decision === "accept" ? (plan.status === "signed" ? "Accepted in a new copy of the plan: send it for signatures." : "Accepted.") : "Declined.");
}
