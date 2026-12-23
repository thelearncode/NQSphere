"use server";

import { refresh } from "next/cache";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { fail, type ActionResult } from "@/lib/action-result";
import { notifyPeople } from "@/lib/email/notify";
import { checkAnswers } from "@/lib/forms/answers";
import { checkSignatureImage } from "@/lib/signature/image";
import { planKind, type PlanKind } from "@/lib/care-plans/kinds";
import { RENEWAL_FIELD, reviewDayAfter, roleOfAccess } from "@/lib/care-plans/model";
import { frameFor, isMissing, NOT_SET_UP, readPlans, UUID, type CarePlan } from "@/lib/care-plans/read";
import { rulesFor } from "@/lib/care-plans/rules-read";
import { changedFields, changeText, nextSigner, REQUIREMENT_KIND, signersFor } from "@/lib/care-plans/requirement";
import { educatorsOf, ownContact, parentsOf } from "@/lib/care-plans/requirement-people";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import type { PlanSigner } from "@/lib/forms/types";

// What is done with a Parent Requirement (docs/base-parent-requirements.md, "NQSphere"; Irene, 16/12/2026: boceto
// aprobado). No drafts: it is sent when it is signed. Who may do each thing is checked here; the database function that
// writes it is only for the server, so the text that is signed is always the one of the form. Signing without changing,
// "Remind", "Add a note" and archiving are the common actions of the plans (lib/care-plans/actions.ts).

const NO = "You can't do this.";

async function user(): Promise<{ me: CurrentUser; kind: PlanKind } | null> {
  const kind = planKind(REQUIREMENT_KIND);
  const me = await getCurrentUser();
  if (!kind || !me?.service || !hasAuth(me, kind.auth)) return null;
  return { me, kind };
}

const dbMessage = (error: { code?: string; message: string }) => fail(isMissing(error) ? NOT_SET_UP : error.message);

const myName = (me: CurrentUser) => me.profile?.fullName ?? "Someone";

async function planOf(me: CurrentUser, kind: PlanKind, id: string): Promise<CarePlan | null> {
  if (!UUID.test(id)) return null;
  return (await readPlans(me, kind, { id }))[0] ?? null;
}

/**
 * The email to whoever has to sign now. The address of a parent is read by the staff (who write to them); the one of an
 * educator, with the service key. A failed email never undoes what was done.
 */
async function tellNext(me: CurrentUser, kind: PlanKind, planId: string, line: (child: string) => string) {
  try {
    const plan = await planOf(me, kind, planId);
    const next = plan ? nextSigner(plan) : null;
    if (!plan || !next) return false;
    const admin = createAdminClient();
    let to: { email: string; name: string } | null = null;
    if (next === "parent" && plan.parentContactId) {
      const { data } = await (await createClient()).from("contacts").select("email").eq("id", plan.parentContactId).maybeSingle();
      if (data?.email) to = { email: data.email as string, name: plan.parentName ?? "" };
    } else if (next === "educator" && plan.educatorId) {
      const { data } = await admin.from("app_users").select("email").eq("id", plan.educatorId).maybeSingle();
      if (data?.email) to = { email: data.email as string, name: plan.educatorName ?? "" };
    }
    // The coordinator who signs finds it in To do.
    if (!to) return false;
    const result = await notifyPeople([to], {
      subject: `Parent requirement for ${plan.childName.split(" ")[0]}`,
      line: line(plan.childName.split(" ")[0]),
      path: `${kind.href}/${plan.id}`,
      button: "Read and sign",
    });
    return result.sent > 0;
  } catch (error) {
    console.error(`Could not send the email of a parent requirement: ${error instanceof Error ? error.message : error}`);
    return false;
  }
}

export type RequirementInput = {
  /** Change this one. Missing = a new one (or a renewal). */
  planId?: string;
  /** A new one: for which child. */
  childId?: string;
  /** The staff choose who it is sent to, and the coordinator the educator. */
  parentContactId?: string;
  educatorId?: string;
  /** A renewal of this one. */
  replacesId?: string;
  answers: Record<string, unknown>;
  /** The drawing of who writes it (the coordinator does not sign). */
  signature: string | null;
  /** Why it changes, when somebody else had signed it. */
  reason?: string;
};

/** Writes (new, renewal or change) and signs, in one step. */
export async function saveRequirement(input: RequirementInput): Promise<ActionResult & { id?: string }> {
  const who = await user();
  if (!who) return fail(NO);
  const { me, kind } = who;
  const service = me.service!;
  const today = todayIn(timeZoneOf(me));
  const supabase = await createClient();

  // ---- What it is written over
  const plan = input.planId ? await planOf(me, kind, input.planId) : null;
  if (input.planId && (!plan || plan.status === "archived")) return fail("This requirement can't be changed.");
  // Signed by everybody is never touched: a new copy (Irene, 23/12/2026; docs/base-documentos-firmados.md).
  if (plan?.status === "signed") return fail("A signed requirement can't be changed: make a new copy.");
  const childId = plan?.childId ?? input.childId ?? "";
  if (!UUID.test(childId)) return fail("Choose the child.");
  const accessRead = await supabase.rpc("child_access", { p_child: childId });
  if (accessRead.error) return dbMessage(accessRead.error);
  const access = accessRead.data as string | null;
  if (access !== "edit" && access !== "view" && access !== "parent") return fail(NO);
  // Coordinator only (Plan rules): the educator reads and signs; she does not write, change or copy one (Irene, 23/12/2026).
  if (access === "view" && !(await rulesFor(kind, service.id)).educatorStarts) return fail("Only the coordinator writes a parent requirement. You can read it and sign it.");
  // The one who signs as they write: a parent or an educator. The coordinator only writes it.
  const role: PlanSigner | null = access === "edit" ? null : roleOfAccess(access);
  // A parent changes it only while it is their turn.
  if (plan && role === "parent" && !(plan.isParent && nextSigner(plan) === "parent")) return fail(NO);

  const frame = plan?.frame ?? (await frameFor(kind, service.id));
  // A new one follows the Plan rules of the service: can the educator start it, and does the coordinator sign too.
  const rules = plan ? null : await rulesFor(kind, service.id, frame);
  // The renewal date: proposed from today; a parent does not set it.
  const proposed = reviewDayAfter(today, frame.plan?.reviewMonths ?? 12);
  const kept = plan?.answers[RENEWAL_FIELD] ?? proposed;
  const sent = role === "parent" ? kept : (input.answers[RENEWAL_FIELD] || kept);
  const checked = checkAnswers(frame, { ...input.answers, [RENEWAL_FIELD]: sent }, { today }, service.id);
  if (!checked.ok) return fail(checked.error);
  const answers = checked.answers;
  const title = typeof answers.requirement === "string" ? answers.requirement.trim().slice(0, 120) : "";
  if (!title) return fail("Write the requirement.");

  let image: string | null = null;
  if (role) {
    const signature = checkSignatureImage(input.signature);
    if (!signature.ok) return fail(signature.error);
    image = signature.image;
  }

  // ---- Who it is for
  let parentContactId: string | null = plan?.parentContactId ?? null;
  let parentName: string | null = plan?.parentName ?? null;
  let educatorId: string | null = plan?.educatorId ?? null;
  let educatorName: string | null = plan?.educatorName ?? null;
  let replacesId: string | null = null;
  if (!plan) {
    if (access === "parent") {
      const mine = await ownContact(me, childId);
      if (!mine) return fail(NO);
      parentContactId = mine.contactId;
      parentName = mine.name;
    } else {
      const chosen = (await parentsOf(childId)).find((p) => p.contactId === input.parentContactId && p.hasLogin);
      if (!chosen) return fail("Choose the parent to send it to. They need to be in the app.");
      parentContactId = chosen.contactId;
      parentName = chosen.name;
    }
    const educators = (await educatorsOf(me, [childId])).get(childId) ?? [];
    const chosen = access === "view" ? educators.find((e) => e.id === me.id) : (educators.find((e) => e.id === input.educatorId) ?? (educators.length === 1 ? educators[0] : undefined));
    if (!chosen) return fail(educators.length ? "Choose the educator." : "This child has no educator yet.");
    educatorId = chosen.id;
    educatorName = chosen.name;
    if (input.replacesId) {
      const old = await planOf(me, kind, input.replacesId);
      if (!old || old.childId !== childId || old.status !== "signed" || access === "parent") return fail("This one can't be copied.");
      if (old.renewalId) return fail("A new copy of this one is already open.");
      replacesId = old.id;
    }
  }

  const changes = plan ? changedFields(frame, plan.answers, answers) : [];
  if (plan && changes.length === 0) return fail("Nothing changed.");
  // Somebody else had signed it: their signature is taken away, and they are told why (not asked on the parent's turn).
  const signedByOthers = plan ? plan.signatures.some((s) => s.revision === plan.revision && s.role !== role) : false;
  const reason = (input.reason ?? "").trim().slice(0, 300);
  if (signedByOthers && role !== "parent" && !reason) return fail("Write why you change it.");

  const serviceSigns = plan ? (plan.frame.plan?.signers ?? []).includes("service") : Boolean(rules?.sign.service);
  const name = role === "parent" ? (parentName ?? myName(me)) : myName(me);
  const history = plan
    ? `Changed it. ${changeText(changes)}${reason ? `. Reason: ${reason}` : ""}`
    : `${replacesId ? "Wrote a new copy" : "Wrote it"} and sent it to ${role === "parent" ? educatorName : parentName}.`;

  const { data, error } = await createAdminClient().rpc("care_requirement_save", {
    p: {
      plan_id: plan?.id ?? null,
      user_id: me.id,
      service_id: service.id,
      child_id: childId,
      title,
      frame: { ...frame, plan: { ...frame.plan, signers: signersFor(role, serviceSigns) } },
      answers,
      parent_contact_id: parentContactId,
      parent_name: parentName,
      educator_id: educatorId,
      educator_name: educatorName,
      replaces_id: replacesId,
      role,
      image,
      name,
      today,
      review_on: typeof answers[RENEWAL_FIELD] === "string" ? answers[RENEWAL_FIELD] : proposed,
      reason: reason || null,
      history: history.slice(0, 2000),
    },
  });
  if (error) return dbMessage(error);
  const id = data as string;
  await tellNext(me, kind, id, (child) =>
    plan ? `${name} changed the requirement for ${child}. Please read the change and sign.` : `The requirement for ${child} is ready for you to read and sign.`,
  );
  refresh();
  return { ok: role ? "Signed and sent." : "Sent.", id };
}
