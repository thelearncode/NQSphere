"use server";

import { refresh } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { isMissing, UUID } from "@/lib/care-plans/read";
import { BASE_TEMPLATE, libraryTemplate, placesFor } from "@/lib/risk/library";
import { mergeDraft } from "@/lib/risk/merge";
import { blockersOf, expiryOf, newDoc, personalisation, sameDoc, wordCount } from "@/lib/risk/model";
import { RA_NOT_SET_UP, readEducatorData, readStartPeople, type EducatorData } from "@/lib/risk/read";
import { KID_KEYS, levelOf, raType, type RaDoc, type SignRole, type TypeKey } from "@/lib/risk/types";
import { checkSignatureImage } from "@/lib/signature/image";
import { createClient } from "@/lib/supabase/server";
import { teamAccess } from "@/lib/team/links";
import { todayIn } from "@/lib/time-zones";

// What is done with a risk assessment (docs/base-risk-assessments.md; Irene, 23/12/2026). Who may do each thing is also
// checked by the database (RLS of risk_assessments), which also removes the signatures when a draft changes and activates
// it with both of them.

const NO = "You can't do this.";
const GONE = "This assessment is not there.";
const LOCKED = "A signed assessment cannot be changed. Make a new copy.";
const STALE = "It changed while you had it open. Reload the page and try again.";

export type CreatedResult = ActionResult & { id?: string };

async function user(): Promise<CurrentUser | null> {
  const me = await getCurrentUser();
  return me?.service && hasAuth(me, AUTH.SAFETY_RISK_ASSESSMENTS) ? me : null;
}

const myName = (me: CurrentUser) => me.profile?.fullName ?? "Someone";
const kidsWith = (data: EducatorData) => KID_KEYS.filter((k) => data.kids[k].length > 0);
/** How much of it is the educator's own, kept for the list. */
const measure = (type: TypeKey, templateKey: string | null, doc: RaDoc, data: EducatorData) =>
  personalisation(type, templateKey, doc, kidsWith(data), data.childNames)?.percent ?? null;
const dbMessage = (error: { code?: string; message: string }) => fail(isMissing(error) ? RA_NOT_SET_UP : error.message);

type Row = {
  id: string;
  service_id: string;
  educator_id: string;
  educator_name: string | null;
  type_key: TypeKey;
  template_key: string | null;
  template_name: string | null;
  title: string;
  status: "draft" | "active" | "archived";
  version: number;
  starts_on: string;
  data: RaDoc;
  restraints: object | null;
  personalised: number | null;
};

async function rowOf(id: string): Promise<Row | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("risk_assessments")
    .select("id, service_id, educator_id, educator_name, type_key, template_key, template_name, title, status, version, starts_on, data, restraints, personalised")
    .eq("id", id)
    .maybeSingle();
  return data as Row | null;
}

async function logEvent(row: { id: string; service_id: string }, me: CurrentUser, text: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("risk_assessment_events").insert({ assessment_id: row.id, service_id: row.service_id, text, by_user: me.id, by_name: myName(me) });
  // The assessment is already saved: a line of the history that could not be written is only logged.
  if (error) console.error(`Could not write the history of a risk assessment: ${error.message}`);
}

export async function createAssessment(input: { educatorId: string; typeKey: string; start: string; title: string }): Promise<CreatedResult> {
  const me = await user();
  if (!me?.service) return fail(NO);
  const type = raType(input.typeKey);
  if (!type) return fail("Choose a type.");
  const educator = (await readStartPeople(me)).find((p) => p.value === input.educatorId);
  if (!educator || (await teamAccess(educator.value)) !== "edit") return fail(NO);
  // "blank" = the minimum of the type; "empty" = nothing; otherwise a place of the library.
  const template =
    input.start === "empty" ? null : input.start === "blank" ? libraryTemplate(BASE_TEMPLATE[type.key]) : placesFor(type.key).find((t) => t.key === input.start);
  if (template === undefined) return fail("Choose what to start from.");

  const supabase = await createClient();
  if (type.group === "home") {
    const { data, error } = await supabase.from("risk_assessments").select("id").eq("educator_id", educator.value).eq("type_key", type.key).neq("status", "archived").limit(1);
    if (error) return dbMessage(error);
    if (data.length) return fail(`${educator.label} already has a "${type.name}" assessment. Open it, or make a new copy of it.`);
  }
  const venue = template && template.key !== BASE_TEMPLATE[type.key] ? template.name : "";
  const title = (input.title.trim() || (type.group === "home" ? type.name : venue)).slice(0, 160);
  if (!title) return fail("Give the excursion a name.");

  const today = todayIn(timeZoneOf(me));
  const data = await readEducatorData(me, educator.value);
  const doc = newDoc(type.key, template, {
    educatorName: educator.label,
    educatorAddress: data.address,
    animals: data.animals.map((a) => ({ name: a.type ? `${a.name} (${a.type.toLowerCase()})` : a.name, where: "" })),
  });
  const { data: created, error } = await supabase
    .from("risk_assessments")
    .insert({
      service_id: me.service.id,
      educator_id: educator.value,
      educator_name: educator.label,
      type_key: type.key,
      template_key: template?.key ?? null,
      template_name: template?.name ?? null,
      title,
      status: "draft",
      data: doc,
      personalised: measure(type.key, template?.key ?? null, doc, data),
      starts_on: today,
      expires_on: expiryOf(type.key, today, doc.answers),
      created_by: me.id,
      created_by_name: myName(me),
      updated_by_name: myName(me),
    })
    .select("id")
    .single();
  if (error) return dbMessage(error);
  const id = created.id as string;
  await logEvent({ id, service_id: me.service.id }, me, template ? `Created from "${template.name}".` : "Created empty.");
  refresh();
  return { ok: "Assessment created.", id };
}

export async function saveAssessment(id: string, version: number, input: { title: string; doc: unknown }): Promise<ActionResult> {
  const me = await user();
  if (!me?.service) return fail(NO);
  const row = await rowOf(id);
  if (!row) return fail(GONE);
  if ((await teamAccess(row.educator_id)) !== "edit") return fail(NO);
  if (row.status !== "draft") return fail(LOCKED);
  if (row.version !== version) return fail(STALE);
  const merged = mergeDraft(row.type_key, row.data, input.doc, me.service.id);
  if (!merged.ok) return fail(merged.error);
  const title = input.title.trim().slice(0, 160) || row.title;
  // Saving without a change does not remove a signature (the database compares the content); the version always moves.
  const changed = title !== row.title || !sameDoc(merged.doc, row.data);
  const educator = await readEducatorData(me, row.educator_id);
  // The restraints were confirmed for a means of transport and a vehicle: if those change, she confirms again.
  const newCar = ["means", "vehicle", "restraints_text"].some((k) => !sameDoc(row.data.answers[k], merged.doc.answers[k]));

  const supabase = await createClient();
  const signatures = await supabase.from("risk_assessment_signatures").select("role").eq("assessment_id", id);
  const { data, error } = await supabase
    .from("risk_assessments")
    .update({
      title,
      data: merged.doc,
      personalised: measure(row.type_key, row.template_key, merged.doc, educator),
      expires_on: expiryOf(row.type_key, row.starts_on, merged.doc.answers),
      version: row.version + 1,
      updated_by_name: myName(me),
      ...(newCar ? { restraints: null } : {}),
    })
    .eq("id", id)
    .eq("version", version)
    .select("id");
  if (error) return dbMessage(error);
  if (!data.length) return fail(STALE);
  const hadSignature = changed && Boolean(signatures.data?.length);
  if (hadSignature) await logEvent(row, me, "Changed after a signature, so the signature was removed.");
  refresh();
  return ok(hadSignature ? "Saved. The signature given before was removed." : "Saved.");
}

/** The educator confirms that the seatbelt and restraint requirements are met (Irene, 23/12/2026): who and when is kept. */
export async function confirmRestraints(id: string, checked: boolean): Promise<ActionResult> {
  const me = await user();
  if (!me) return fail(NO);
  const row = await rowOf(id);
  if (!row) return fail(GONE);
  if (row.educator_id !== me.id || !me.roleCodes.includes("EDUCATOR")) return fail("Only the educator confirms the restraints.");
  if (row.status !== "draft") return fail(LOCKED);
  const supabase = await createClient();
  const signed = await supabase.from("risk_assessment_signatures").select("role").eq("assessment_id", id).eq("role", "educator");
  if (signed.data?.length) return fail("You have already signed it.");
  const { error } = await supabase
    .from("risk_assessments")
    .update({ restraints: checked ? { by: me.id, by_name: myName(me), at: new Date().toISOString() } : null })
    .eq("id", id);
  if (error) return dbMessage(error);
  refresh();
  return ok(checked ? "Confirmed." : "Not confirmed.");
}

export async function signAssessment(
  id: string,
  version: number,
  role: SignRole,
  image: string,
  extra: { readAll: boolean; note: string },
): Promise<ActionResult> {
  const me = await user();
  if (!me) return fail(NO);
  const row = await rowOf(id);
  if (!row) return fail(GONE);
  if (row.status !== "draft") return fail("It is already signed.");
  // She signs what she read.
  if (row.version !== version) return fail(STALE);
  const allowed =
    role === "educator"
      ? row.educator_id === me.id && me.roleCodes.includes("EDUCATOR")
      : role === "coordinator" && row.educator_id !== me.id && (await teamAccess(row.educator_id)) === "edit";
  if (!allowed) return fail(NO);
  if (!extra.readAll) return fail("Tick that you have read every line.");
  const signature = checkSignatureImage(image);
  if (!signature.ok) return fail(signature.error);

  const data = await readEducatorData(me, row.educator_id);
  const blockers = blockersOf({
    type: row.type_key,
    templateKey: row.template_key,
    doc: row.data,
    role,
    restraintsOk: Boolean(row.restraints),
    kids: kidsWith(data),
    childNames: data.childNames,
  });
  if (blockers.length) return fail(blockers[0].text);
  const note = extra.note.trim().slice(0, 1000);
  const high = row.data.rows.some((r) => !r.na && levelOf(r.after) === "High");
  if (role === "coordinator" && high && wordCount(note) < 5) return fail("A line is still High after the controls: write why it is accepted.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("risk_assessment_signatures")
    .insert({ assessment_id: id, service_id: row.service_id, role, user_id: me.id, name: myName(me), image: signature.image, note: note || null });
  if (error) return error.code === "23505" ? fail("It is already signed.") : dbMessage(error);
  await logEvent(row, me, `Signed by the ${role}.`);
  refresh();
  return ok("Signed.");
}

export async function archiveAssessment(id: string, reason: string): Promise<ActionResult> {
  const me = await user();
  if (!me) return fail(NO);
  const row = await rowOf(id);
  if (!row) return fail(GONE);
  if ((await teamAccess(row.educator_id)) !== "edit") return fail(NO);
  if (row.status === "archived") return ok("Archived.");
  const why = reason.trim().slice(0, 300);
  const supabase = await createClient();
  const { error } = await supabase.from("risk_assessments").update({ status: "archived", archived_reason: why || null, updated_by_name: myName(me) }).eq("id", id);
  if (error) return dbMessage(error);
  await logEvent(row, me, why ? `Archived: ${why}` : "Archived.");
  refresh();
  return ok("Archived.");
}

/** A new draft with the same content (docs/base-documentos-firmados.md): the signed one stays until the copy is signed. */
export async function copyAssessment(id: string): Promise<CreatedResult> {
  const me = await user();
  if (!me?.service) return fail(NO);
  const row = await rowOf(id);
  if (!row) return fail(GONE);
  if ((await teamAccess(row.educator_id)) !== "edit") return fail(NO);
  const supabase = await createClient();
  const pending = await supabase.from("risk_assessments").select("id").eq("replaces_id", id).neq("status", "archived").limit(1);
  if (pending.error) return dbMessage(pending.error);
  if (pending.data.length) return { ok: "There is already a copy.", id: pending.data[0].id as string };

  const today = todayIn(timeZoneOf(me));
  const doc = structuredClone(row.data);
  // An excursion on one date needs its new date.
  if (raType(row.type_key)?.reviewMonths === 0) delete doc.answers.date;
  const { data, error } = await supabase
    .from("risk_assessments")
    .insert({
      service_id: row.service_id,
      educator_id: row.educator_id,
      educator_name: row.educator_name,
      type_key: row.type_key,
      template_key: row.template_key,
      template_name: row.template_name,
      title: row.title,
      status: "draft",
      data: doc,
      personalised: row.personalised,
      starts_on: today,
      expires_on: expiryOf(row.type_key, today, doc.answers),
      replaces_id: row.id,
      created_by: me.id,
      created_by_name: myName(me),
      updated_by_name: myName(me),
    })
    .select("id")
    .single();
  if (error) return dbMessage(error);
  await logEvent({ id: data.id as string, service_id: row.service_id }, me, "New copy.");
  refresh();
  return { ok: "Copy made.", id: data.id as string };
}
