"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { notifyPeople } from "@/lib/email/notify";
import { checkAnswers, designKeys, visibleKeys } from "@/lib/forms/answers";
import type { Answers, FormContent } from "@/lib/forms/types";
import { momentContent, scheduleProblem, type Outcome } from "@/lib/medication/model";
import { medicationDesign, nowIn, peopleOf, readForms, type MedicationForm } from "@/lib/medication/read";
import { checkSignatureImage } from "@/lib/signature/image";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";

// What is done in Care -> Medication (docs/base-medication.md, NQSphere). Who may do each thing is checked by the
// database functions; here the answers are checked against the design, the messages, and the emails.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function user(): Promise<CurrentUser | null> {
  const me = await getCurrentUser();
  return me?.service && hasAuth(me, AUTH.CARE_MEDICATION) ? me : null;
}

const NO = "You can't do this.";

async function formOf(me: CurrentUser, id: string): Promise<MedicationForm | null> {
  if (!UUID.test(id)) return null;
  return (await readForms(me, { id }))[0] ?? null;
}

const dbMessage = (message: string) => fail(message);

/** The answers of one moment, checked: only the questions that show. */
function checked(content: FormContent, raw: unknown, serviceId: string, today: string): { ok: true; answers: Answers } | { ok: false; error: string } {
  const result = checkAnswers(content, raw, { today }, serviceId);
  if (!result.ok) return result;
  const shown = visibleKeys(content, result.answers, { today });
  return { ok: true, answers: Object.fromEntries(Object.entries(result.answers).filter(([k]) => shown.has(k))) };
}

/** Saves a new form (formId null) or a change to one. With doses given, the database opens a copy instead. */
export async function saveMedication(
  formId: string | null,
  childId: string,
  draft: Record<string, unknown>,
): Promise<ActionResult & { id?: string }> {
  const me = await user();
  if (!me) return fail(NO);
  const existing = formId ? await formOf(me, formId) : null;
  if (formId && !existing) return fail("This form does not exist.");
  if (!UUID.test(existing?.childId ?? childId)) return fail("Choose the child.");

  const design = await medicationDesign(me.service!.id);
  const today = todayIn(timeZoneOf(me));
  const result = checked(momentContent(design, "form"), draft, me.service!.id, today);
  if (!result.ok) return fail(result.error);
  const problem = scheduleProblem(result.answers);
  if (problem) return fail(problem);
  // Answers of questions the design no longer has are kept.
  const keys = designKeys(design);
  const kept = Object.fromEntries(Object.entries(existing?.answers ?? {}).filter(([k]) => !keys.has(k)));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("medication_save", {
    p_form: formId,
    p_child: existing?.childId ?? childId,
    p_answers: { ...kept, ...result.answers },
  });
  if (error) return dbMessage(error.message);
  refresh();
  return { ok: "Saved.", id: data as string };
}

/** Asks a parent to sign in the app (or reminds them, once an hour at most). */
export async function askSignature(formId: string, contactId: string): Promise<ActionResult> {
  const me = await user();
  const form = me && (await formOf(me, formId));
  if (!me || !form || !UUID.test(contactId)) return fail(NO);
  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_ask", { p_form: formId, p_contact: contactId });
  if (error) return dbMessage(error.message);
  const person = (await peopleOf([form.childId], me.id)).get(form.childId)?.find((p) => p.contactId === contactId);
  let sent = true;
  if (person?.email) {
    const result = await notifyPeople([{ email: person.email, name: person.name }], {
      subject: "A medication form needs your signature",
      line: `A medication form for ${form.childName.split(" ")[0]} is waiting for your signature.`,
      path: `/care/medication/${formId}`,
      button: "Open and sign",
    });
    sent = result.failed === 0;
  } else sent = false;
  refresh();
  return ok(sent ? `${person?.name ?? "They"} got an email.` : "Saved in their To do, but the email could not be sent.");
}

/** The signature of the parent: with their own login, or here on the educator's device. */
export async function signMedication(formId: string, contactId: string, signature: string | null): Promise<ActionResult> {
  const me = await user();
  const form = me && (await formOf(me, formId));
  if (!me || !form || !UUID.test(contactId)) return fail(NO);
  const image = checkSignatureImage(signature);
  if (!image.ok) return fail(image.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_sign", { p_form: formId, p_contact: contactId, p_image: image.image });
  if (error) return dbMessage(error.message);
  const person = (await peopleOf([form.childId], me.id)).get(form.childId)?.find((p) => p.contactId === contactId);
  if (person && !person.isMe && person.email) {
    await notifyPeople([{ email: person.email, name: person.name }], {
      subject: "You signed a medication form",
      line: `You signed a medication form for ${form.childName.split(" ")[0]} on ${me.profile?.fullName ?? "the educator"}'s device.`,
      path: `/care/medication/${formId}`,
      button: "See the form",
    });
  }
  refresh();
  return ok("Signed.");
}

export async function recordVerbal(
  formId: string,
  details: { from: "parent" | "doctor"; name: string; calledAt: string; phone: string; agreed: string },
): Promise<ActionResult> {
  const me = await user();
  const form = me && (await formOf(me, formId));
  if (!me || !form) return fail(NO);
  const name = text(details.name, 160);
  const agreed = text(details.agreed, 500);
  if (!name) return fail("Write who gave permission.");
  if (!TIME.test(details.calledAt)) return fail("Write the time of the phone call.");
  if (!agreed) return fail("Write what was agreed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_verbal", {
    p_form: formId,
    p_details: {
      from: details.from === "doctor" ? "doctor" : "parent",
      name,
      called_at: details.calledAt,
      phone: text(details.phone, 40),
      agreed,
    },
  });
  if (error) return dbMessage(error.message);
  // The written notice to the parents (regulation 93).
  const people = (await peopleOf([form.childId], me.id)).get(form.childId) ?? [];
  await notifyPeople(
    people.filter((p) => p.parentGuardian && p.email).map((p) => ({ email: p.email!, name: p.name })),
    {
      subject: "Medication given with a verbal authorisation",
      line: `A verbal authorisation was recorded for ${form.childName.split(" ")[0]}. Please open the form and sign it.`,
      path: `/care/medication/${formId}`,
      button: "Open the form",
    },
  );
  refresh();
  return ok("Saved. The parents got a written notice.");
}

export async function receiveMedicine(
  formId: string,
  broughtBy: string,
  draft: Record<string, unknown>,
): Promise<ActionResult> {
  const me = await user();
  const form = me && (await formOf(me, formId));
  if (!me || !form) return fail(NO);
  const who = text(broughtBy, 160);
  if (!who) return fail("Choose who brought it.");
  const today = todayIn(timeZoneOf(me));
  const design = await medicationDesign(me.service!.id);
  const result = checked(momentContent(design, "receipt", form.answers), draft, me.service!.id, today);
  if (!result.ok) return fail(result.error);
  const expiry = typeof result.answers.box_expiry === "string" ? result.answers.box_expiry : "";
  if (!expiry) return fail("Write the expiry date on the box.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_receive", {
    p_form: formId,
    p_brought_by: who,
    p_box_expiry: expiry,
    p_answers: result.answers,
  });
  if (error) return dbMessage(error.message);
  refresh();
  return ok("Medication received.");
}

export type DoseInput = {
  day: string;
  time: string;
  outcome: Outcome;
  reason: string;
  dose: string;
  method: string;
  checked: boolean;
  signature: string | null;
};

export async function recordDose(formId: string, input: DoseInput, draft: Record<string, unknown>): Promise<ActionResult> {
  const me = await user();
  const form = me && (await formOf(me, formId));
  if (!me || !form) return fail(NO);
  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const s = form.schedule;
  if (!DAY.test(input.day) || input.day > today) return fail("Choose the day (not ahead of today).");
  if (!TIME.test(input.time)) return fail("Write the time (hours and minutes).");
  if (input.day === today && input.time > nowIn(timeZone)) return fail("The time is ahead of now.");
  if (s.how === "set_days" && (!s.end || input.day > s.end)) return fail("That day is not in the period of the form.");
  if (!["given", "refused", "not_given"].includes(input.outcome)) return fail("Choose what happened.");
  const given = input.outcome === "given";
  const dose = given ? text(input.dose, 200) : "";
  const method = given ? text(input.method, 200) : "";
  const reason = given ? "" : text(input.reason, 300);
  if (given && !dose) return fail("Write the dose given.");
  if (given && !method) return fail("Write how it was given.");
  if (given && input.checked !== true) return fail('Tick "I checked before giving it".');
  if (input.outcome === "not_given" && !reason) return fail("Write why it was not given.");
  const image = checkSignatureImage(input.signature);
  if (!image.ok) return fail(image.error);
  const design = await medicationDesign(me.service!.id);
  const result = checked(momentContent(design, "dose", form.answers), draft, me.service!.id, today);
  if (!result.ok) return fail(result.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_dose", {
    p_form: formId,
    p_day: input.day,
    p_time: input.time,
    p_outcome: input.outcome,
    p_reason: reason || null,
    p_dose: dose || null,
    p_method: method || null,
    p_answers: result.answers,
    p_image: image.image,
  });
  if (error) return dbMessage(error.message);
  // One email per dose to the parents (Opción). Nothing sensitive in it.
  const people = (await peopleOf([form.childId], me.id)).get(form.childId) ?? [];
  const sent = await notifyPeople(
    people.filter((p) => p.parentGuardian && p.email && !p.isMe).map((p) => ({ email: p.email!, name: p.name })),
    {
      subject: "A medication record was added",
      line: `A medication record was added for ${form.childName.split(" ")[0]}.`,
      path: `/care/medication/${formId}`,
      button: "See it",
    },
  );
  refresh();
  return ok(sent.failed ? "Saved. An email to a parent could not be sent." : "Saved.");
}

export async function noteHomeDose(formId: string, day: string, time: string): Promise<ActionResult> {
  const me = await user();
  if (!me || !UUID.test(formId)) return fail(NO);
  if (!DAY.test(day) || day > todayIn(timeZoneOf(me))) return fail("Choose the day (not ahead of today).");
  if (!TIME.test(time)) return fail("Write the time.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_home", { p_form: formId, p_day: day, p_time: time });
  if (error) return dbMessage(error.message);
  refresh();
  return ok("Saved.");
}

export async function stopMedication(formId: string): Promise<ActionResult> {
  const me = await user();
  if (!me || !UUID.test(formId)) return fail(NO);
  const supabase = await createClient();
  const { error } = await supabase.rpc("medication_stop", { p_form: formId });
  if (error) return dbMessage(error.message);
  refresh();
  return ok("The form is stopped and archived.");
}
