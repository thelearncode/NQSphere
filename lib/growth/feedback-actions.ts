"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { emailConfigurationProblem } from "@/lib/email/resend";
import { addDays, isIsoDay } from "@/lib/calendar/days";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { effectiveForm } from "@/lib/forms/read";
import { checkQuestions } from "@/lib/growth/family-questions";
import { fillMessage, MESSAGE_LIMITS } from "@/lib/growth/feedback";
import { readFamilyContacts } from "@/lib/growth/feedback-read";
import { sendFamilyEmail, siteUrl } from "@/lib/growth/feedback-email";
import { hashToken, newToken } from "@/lib/growth/feedback-token";
import { UUID } from "@/lib/growth/types";
import { coordinatorOf, denied } from "@/lib/growth/writable";

// Family feedback rounds (docs/base-growth-plan.md, point 5): the coordinator picks parents of the educator and sends each
// one an email with their own link; the answers come into the plan, to the coordinator first. Who may: the coordinator of the
// educator or who manages the team, never the educator (the database checks it again, RLS). The link is a long random code:
// only its hash is stored, so the code can only be known by the parent who got the email.

export type SendRoundInput = {
  contactIds: string[];
  subject: string;
  body: string;
  /** YYYY-MM-DD: the day the answers are asked for. */
  closesOn: string;
  /** The questions the parents answer (a copy kept in the round). Missing = the questions of the service. */
  form?: unknown;
};

/** Creates the round and sends one email per parent chosen. A failed email does not undo the round: it is shown and can be sent again. */
export async function sendFamilyRound(planId: string, input: SendRoundInput): Promise<ActionResult> {
  const w = await coordinatorOf(planId);
  if ("error" in w) return fail(w.error);
  const problem = emailConfigurationProblem();
  if (problem) return fail(problem);
  if (!siteUrl()) return fail("The links need NEXT_PUBLIC_SITE_URL, and it is missing.");

  const subject = String(input.subject ?? "").trim();
  const body = String(input.body ?? "").trim();
  if (!subject) return fail("Write the subject.");
  if (!body) return fail("Write the message.");
  if (subject.length > MESSAGE_LIMITS.subject)
    return fail(`The subject can have at most ${MESSAGE_LIMITS.subject} characters.`);
  if (body.length > MESSAGE_LIMITS.body) return fail(`The message can have at most ${MESSAGE_LIMITS.body} characters.`);
  const today = todayIn(timeZoneOf(w.me));
  if (!isIsoDay(input.closesOn) || input.closesOn < today || input.closesOn > addDays(today, 180)) {
    return fail("Choose the day the answers are asked for (from today, within six months).");
  }
  const ids = Array.isArray(input.contactIds)
    ? [...new Set(input.contactIds.filter((i) => typeof i === "string" && UUID.test(i)))]
    : [];
  if (ids.length === 0) return fail("Choose at least one parent.");

  const supabase = await createClient();
  const { data: plan, error: planError } = await supabase
    .from("growth_plans")
    .select("educator:app_users!growth_plans_educator_id_fkey(full_name)")
    .eq("id", planId)
    .maybeSingle();
  if (planError || !plan) return fail("Plan not found.");
  const educator =
    (plan as unknown as { educator: { full_name: string } | null }).educator?.full_name ?? "the educator";
  const coordinator = w.me.profile.fullName;

  // Only the parents of this educator's children with an email; what the screen sent is checked against the database.
  const eligible = await readFamilyContacts(w.educatorId, today);
  const chosen = eligible.filter((c) => ids.includes(c.contactId) && c.email);
  if (chosen.length === 0) return fail("None of the parents you chose has an email.");

  // The questions this round asks: the ones the coordinator chose, checked again here, or those of the service.
  let questions;
  if (input.form !== undefined) {
    const checked = checkQuestions(input.form);
    if (!checked.ok) return fail(checked.error);
    questions = checked.content;
  } else {
    questions = (await effectiveForm("growth_family", w.serviceId)).content;
  }
  const { data: round, error: roundError } = await supabase
    .from("growth_feedback_rounds")
    .insert({
      service_id: w.serviceId,
      plan_id: planId,
      created_by: w.me.id,
      created_by_name: coordinator,
      closes_on: input.closesOn,
      subject,
      body,
      form: questions,
    })
    .select("id")
    .single();
  if (roundError?.code === "23505") return fail("There is already a round open for this plan. Close it first.");
  if (roundError || !round)
    return fail(denied(roundError?.code, `Could not start the round: ${roundError?.message ?? "unknown error"}`));

  const tokens = new Map<string, string>();
  const rows = chosen.map((c) => {
    const id = randomUUID();
    const token = newToken();
    tokens.set(id, token);
    return {
      id,
      service_id: w.serviceId,
      round_id: round.id as string,
      contact_id: c.contactId,
      contact_name: c.name,
      email: c.email!,
      token_hash: hashToken(token),
    };
  });
  const { error: requestsError } = await supabase.from("growth_feedback_requests").insert(rows);
  if (requestsError) {
    await supabase
      .from("growth_feedback_rounds")
      .delete()
      .eq("id", round.id as string);
    return fail(denied(requestsError.code, `Could not save the parents: ${requestsError.message}`));
  }

  const vars = {
    educator,
    coordinator,
    service: w.me.service?.name ?? "",
    closingDate: formatDate(input.closesOn, w.me.profile.dateFormat ?? "dd/mm/yyyy", timeZoneOf(w.me)),
  };
  const sent = await deliver(
    rows.map((r) => ({ id: r.id, email: r.email, token: tokens.get(r.id)! })),
    {
      subject: fillMessage(subject, vars),
      body: fillMessage(body, vars),
      coordinator,
      educator,
      replyTo: w.me.email,
    },
  );
  refresh();
  const failed = sent.failed.length;
  return failed === 0
    ? ok(`Sent to ${sent.sent} ${sent.sent === 1 ? "parent" : "parents"}.`)
    : ok(
        `Sent to ${sent.sent} of ${rows.length}. ${failed} email${failed === 1 ? "" : "s"} failed: see the list and send them again.`,
      );
}

/** Sends the emails of some requests and writes down what happened (with the service key: the coordinator cannot touch these columns). */
async function deliver(
  list: { id: string; email: string; token: string }[],
  message: { subject: string; body: string; coordinator: string; educator: string; replyTo?: string | null },
): Promise<{ sent: number; failed: string[] }> {
  const admin = createAdminClient();
  let sent = 0;
  const failed: string[] = [];
  for (const r of list) {
    const result = await sendFamilyEmail({
      to: r.email,
      ...message,
      token: r.token,
      idempotencyKey: `growth-feedback-${r.id}-${r.token.slice(0, 8)}`,
    });
    if (result.ok) {
      sent += 1;
      await admin
        .from("growth_feedback_requests")
        .update({ sent_at: new Date().toISOString(), send_error: null })
        .eq("id", r.id);
    } else {
      failed.push(r.id);
      await admin
        .from("growth_feedback_requests")
        .update({ send_error: result.error.slice(0, 300) })
        .eq("id", r.id);
    }
  }
  return { sent, failed };
}

/** Sends the email again to the parents who have not answered (and to the ones whose email failed), with a new link each: the old one stops working. */
export async function remindFamily(roundId: string): Promise<ActionResult> {
  if (!UUID.test(roundId)) return fail("Round not found.");
  const supabase = await createClient();
  const { data: round } = await supabase
    .from("growth_feedback_rounds")
    .select("plan_id, status, closes_on, subject, body")
    .eq("id", roundId)
    .maybeSingle();
  if (!round) return fail("Round not found.");
  if (round.status !== "open") return fail("This round is closed.");
  const w = await coordinatorOf(round.plan_id as string);
  if ("error" in w) return fail(w.error);
  if (!siteUrl()) return fail("The links need NEXT_PUBLIC_SITE_URL, and it is missing.");
  const problem = emailConfigurationProblem();
  if (problem) return fail(problem);

  const { data: pending, error } = await supabase
    .from("growth_feedback_requests")
    .select("id, email")
    .eq("round_id", roundId)
    .is("answered_at", null);
  if (error) return fail(`Could not read the parents: ${error.message}`);
  if (!pending?.length) return fail("Everybody has answered.");

  const { data: plan } = await supabase
    .from("growth_plans")
    .select("educator:app_users!growth_plans_educator_id_fkey(full_name)")
    .eq("id", round.plan_id as string)
    .maybeSingle();
  const educator =
    (plan as unknown as { educator: { full_name: string } | null } | null)?.educator?.full_name ?? "the educator";
  const coordinator = w.me.profile.fullName;
  const vars = {
    educator,
    coordinator,
    service: w.me.service?.name ?? "",
    closingDate: formatDate(round.closes_on as string, w.me.profile.dateFormat ?? "dd/mm/yyyy", timeZoneOf(w.me)),
  };

  const admin = createAdminClient();
  const list: { id: string; email: string; token: string }[] = [];
  for (const p of pending as { id: string; email: string }[]) {
    const token = newToken();
    const { error: tokenError } = await admin
      .from("growth_feedback_requests")
      .update({ token_hash: hashToken(token) })
      .eq("id", p.id)
      .is("answered_at", null);
    if (!tokenError) list.push({ id: p.id, email: p.email, token });
  }
  const result = await deliver(list, {
    subject: `Reminder: ${fillMessage(round.subject as string, vars)}`,
    body: fillMessage(round.body as string, vars),
    coordinator,
    educator,
    replyTo: w.me.email,
  });
  refresh();
  return result.failed.length === 0
    ? ok(`Reminder sent to ${result.sent} ${result.sent === 1 ? "parent" : "parents"}.`)
    : ok(`Reminder sent to ${result.sent}. ${result.failed.length} failed: try again later.`);
}

/** Closes the round: the links stop working. The coordinator reads everything and then shares. */
export async function closeFamilyRound(roundId: string): Promise<ActionResult> {
  if (!UUID.test(roundId)) return fail("Round not found.");
  const supabase = await createClient();
  const { data: round } = await supabase
    .from("growth_feedback_rounds")
    .select("plan_id, status")
    .eq("id", roundId)
    .maybeSingle();
  if (!round) return fail("Round not found.");
  const w = await coordinatorOf(round.plan_id as string);
  if ("error" in w) return fail(w.error);
  if (round.status !== "open") return fail("This round is already closed.");
  const { error } = await supabase
    .from("growth_feedback_rounds")
    .update({ status: "closed", closed_at: new Date().toISOString() })
    .eq("id", roundId)
    .eq("status", "open");
  if (error) return fail(denied(error.code, `Could not close the round: ${error.message}`));
  refresh();
  return ok("Round closed. The links no longer work.");
}

/**
 * The coordinator shares answers with the educator, or takes them back (Irene, 07/12/2026: one answer at a time, ticked in the
 * list of parents; no averages and no summary). Only answers that came in. The educator sees the answer as soon as it is
 * ticked, even if the round is still open.
 */
export async function shareFamilyAnswers(
  roundId: string,
  requestIds: string[],
  shared: boolean,
): Promise<ActionResult> {
  if (!UUID.test(roundId)) return fail("Round not found.");
  const ids = [...new Set(Array.isArray(requestIds) ? requestIds : [])];
  if (ids.length === 0 || ids.some((id) => !UUID.test(id))) return fail("Choose at least one answer.");
  const supabase = await createClient();
  const { data: round } = await supabase
    .from("growth_feedback_rounds")
    .select("plan_id")
    .eq("id", roundId)
    .maybeSingle();
  if (!round) return fail("Round not found.");
  const w = await coordinatorOf(round.plan_id as string);
  if ("error" in w) return fail(w.error);
  const { data: found, error: readError } = await supabase
    .from("growth_feedback_requests")
    .select("id, answered_at")
    .eq("round_id", roundId)
    .in("id", ids);
  if (readError) return fail(`Could not read the answers: ${readError.message}`);
  if ((found ?? []).length !== ids.length) return fail("An answer was not found.");
  if ((found ?? []).some((r) => !r.answered_at)) return fail("Only answers that came in can be shared.");
  const { error } = await supabase
    .from("growth_feedback_requests")
    .update(
      shared
        ? { shared_at: new Date().toISOString(), shared_by: w.me.id, shared_by_name: w.me.profile.fullName }
        : { shared_at: null, shared_by: null, shared_by_name: null },
    )
    .eq("round_id", roundId)
    .in("id", ids);
  if (error) return fail(denied(error.code, `Could not save it: ${error.message}`));
  refresh();
  return ok(shared ? "Shared with the educator." : "The educator can't see it any more.");
}

/** Whether the educator sees the name of the parent in an answer. Only if the parent ticked the box (a rule of the database). */
export async function setAnswerName(requestId: string, visible: boolean): Promise<ActionResult> {
  if (!UUID.test(requestId)) return fail("Answer not found.");
  const supabase = await createClient();
  const { data: req } = await supabase
    .from("growth_feedback_requests")
    .select("round_id, may_see_name, answered_at")
    .eq("id", requestId)
    .maybeSingle();
  if (!req) return fail("Answer not found.");
  const { data: round } = await supabase
    .from("growth_feedback_rounds")
    .select("plan_id")
    .eq("id", req.round_id as string)
    .maybeSingle();
  if (!round) return fail("Round not found.");
  const w = await coordinatorOf(round.plan_id as string);
  if ("error" in w) return fail(w.error);
  if (!req.answered_at) return fail("This parent has not answered yet.");
  if (visible && !req.may_see_name)
    return fail("This parent did not tick the box about their name, so the educator can't see it.");
  const { error } = await supabase
    .from("growth_feedback_requests")
    .update({ name_visible: Boolean(visible) })
    .eq("id", requestId);
  if (error) return fail(denied(error.code, `Could not save it: ${error.message}`));
  refresh();
  return ok("Saved.");
}

/** Saves the message as the coordinator's own ("My message"). */
export async function saveMyMessage(subject: string, body: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const s = String(subject ?? "").trim();
  const b = String(body ?? "").trim();
  if (!s || !b) return fail("Write the subject and the message.");
  if (s.length > MESSAGE_LIMITS.subject || b.length > MESSAGE_LIMITS.body) return fail("The message is too long.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("growth_feedback_messages")
    .upsert({ user_id: me.id, service_id: me.service.id, subject: s, body: b, updated_at: new Date().toISOString() });
  if (error) return fail(`Could not save your message: ${error.message}`);
  refresh();
  return ok("Saved as your message.");
}
