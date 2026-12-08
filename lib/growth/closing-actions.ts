"use server";

import { refresh } from "next/cache";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { effectiveForm } from "@/lib/forms/read";
import { checkAnswers } from "@/lib/forms/answers";
import { readRecord } from "@/lib/forms/records";
import { checkSignatureImage } from "@/lib/signature/image";
import { readPlan } from "@/lib/growth/read";
import { startPlan } from "@/lib/growth/actions";

// The closing review of a Growth Plan (docs/base-growth-plan.md, point 4; step 2): the coordinator opens it when they decide
// to close the plan; the educator values the 7 areas again and writes their part, the coordinator writes theirs; the
// educator signs first and the coordinator signs last, and that signature closes the plan. Closing is done by database
// functions (they set the flag that lets closed_on change); here the first check and the messages.

const why = (message: string, fallback: string) => (/^[A-Z][^\n]{3,160}[.!?]$/.test(message) ? message : fallback);

/** The coordinator (or who manages the team), not the educator, opens the closing review. The plan keeps a copy of the form as it is today. */
export async function startClosing(planId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const plan = await readPlan(planId, me);
  if (!plan) return fail("Plan not found.");
  if (plan.status !== "open") return fail("This plan is already closed.");
  if (plan.mine || !plan.canEdit) return fail("Your coordinator opens the closing review.");
  if (plan.closingStartedOn) return fail("The closing review is already open.");
  const form = await effectiveForm("growth_closing", me.service.id);
  const supabase = await createClient();
  const { error } = await supabase.rpc("growth_start_closing", {
    p_plan: planId,
    p_form: form.content,
    p_today: todayIn(timeZoneOf(me)),
  });
  if (error) return fail(why(error.message, "The closing review could not be opened."));
  refresh();
  return ok("Closing review opened. You can both write your part now.");
}

/** Cancels the closing review (opened too soon). Only while the coordinator has not signed; the signature of the educator is dropped. */
export async function cancelClosing(planId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const plan = await readPlan(planId, me);
  if (!plan) return fail("Plan not found.");
  if (plan.mine || !plan.canEdit) return fail("Your coordinator does this.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("growth_cancel_closing", {
    p_plan: planId,
  });
  if (error) return fail(why(error.message, "The closing review could not be cancelled."));
  refresh();
  return ok("Closing review cancelled.");
}

/**
 * The educator signs their part (the review has to be saved first). The coordinator signs after the educator, and that
 * closes the plan: its day is the day of the service. Then the next plan opens (Irene, 08/12/2026: "una vez se cierra se
 * debe abrir otro, siempre hay uno"), unless the coordinator unticks it (the educator is leaving).
 */
export async function signClosing(planId: string, signature: string | null, openNext = false): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  const image = checkSignatureImage(signature);
  if (!image.ok) return fail(image.error);
  const plan = await readPlan(planId, me);
  if (!plan) return fail("Plan not found.");
  if (plan.status !== "open") return fail("This plan is already closed.");
  if (!plan.closingStartedOn) return fail("The closing review is not open yet.");
  if (!plan.canEdit) return fail("You can't sign this plan.");
  // The coordinator may write first, so "something is saved" does not mean the educator wrote: their own part is checked.
  if (plan.mine) {
    const record = await readRecord("growth_closing", planId, me);
    if (!record) return fail("Plan not found.");
    const own = {
      ...record.form.content,
      sections: record.form.content.sections.filter((s) => record.editSections?.includes(s.key)),
    };
    const checked = checkAnswers(own, record.answers, record.ctx, record.serviceId);
    if (!checked.ok) return fail(`Fill in your part before you sign. ${checked.error}`);
    if (Object.keys(checked.answers).length === 0) return fail("Write your part before you sign.");
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("growth_sign_closing", {
    p_plan: planId,
    p_signature: image.image,
    p_today: todayIn(timeZoneOf(me)),
  });
  if (error) return fail(why(error.message, "The signature could not be saved."));
  if (!plan.mine && openNext) {
    const next = await startPlan(plan.educatorId);
    if (next.error !== undefined)
      return fail(`The plan is closed, but the next one could not be opened. ${next.error} Reload the page.`);
  }
  refresh();
  if (plan.mine) return ok("Signed. Your coordinator signs next and closes the plan.");
  return ok(openNext ? "Signed. The plan is closed and the next one is open." : "Signed. The plan is closed.");
}
