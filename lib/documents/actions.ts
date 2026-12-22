"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { isCondition } from "@/lib/documents/conditions";
import { readTypes } from "@/lib/documents/read";
import { FILES_BUCKET, MAX_FILE_BYTES, MAX_FILES_PER_FIELD, type FileAnswer } from "@/lib/forms/types";
import {
  COMMENT_MAX,
  EXPIRY_MODES,
  expiryFrom,
  HELP_MAX,
  NAME_MAX,
  NUMBER_MAX,
  PERIOD_UNITS,
  type Area,
  type ExpiryMode,
  type PeriodUnit,
} from "@/lib/documents/types";

// Changing Documents (docs/base-documentos.md). The database checks the same rules (RLS, triggers and functions in
// the SQL of the chat): these checks give a clear message and decide nothing alone.
//   - The list of a service: MASTER_DATA.DOCUMENTS.MANAGE. The NQSphere list: PLATFORM.DOCUMENTS.MANAGE (Irene).
//   - Uploading: the person, for herself (it waits to be checked); or who can check her documents, for her (it counts
//     as checked by them: Irene, 05/12/2026).
//   - Checking: public.can_check_documents_of(person): MASTER_DATA.DOCUMENTS and SERVICE.ALL_DATA (the whole team), or
//     her coordinator (team_links).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ROLE = /^[A-Z][A-Z0-9_]{0,59}$/;

// ---------- the list (What we ask for) ----------

export type TypeInput = {
  name: string;
  help: string;
  /** Empty = nobody by role: only the people asked one by one. */
  roles: string[];
  /** The roles of `roles` for which it is optional (required for the rest). */
  optionalRoles: string[];
  /** Asked only of the people whose professional details say so (lib/documents/conditions.ts). null = of all of them. */
  onlyIf: string | null;
  expiry: ExpiryMode;
  periodValue: number | null;
  periodUnit: PeriodUnit | null;
  askNumber: boolean;
  /** Training only. */
  courseId?: string | null;
  acceptsCertificate?: boolean;
  askDaysBefore?: number;
};

/** Who does what in each area: the codes of Documents and of Training. */
const CODES = {
  document: { mine: AUTH.MASTER_DATA_MY_DOCUMENTS, check: AUTH.MASTER_DATA_DOCUMENTS, manage: AUTH.MASTER_DATA_DOCUMENTS_MANAGE },
  training: { mine: AUTH.PEOPLE_MY_TRAINING, check: AUTH.PEOPLE_TRAINING, manage: AUTH.PEOPLE_TRAINING_MANAGE },
};
const areaOf = (area: unknown): Area => (area === "training" ? "training" : "document");

/** Who may change a list: the service's (serviceId) or the NQSphere one (null; documents only for now). */
async function listEditor(scope: "service" | "base", area: Area = "document") {
  const me = await getCurrentUser();
  if (!me) return null;
  if (scope === "base") {
    return hasAuth(me, AUTH.PLATFORM_DOCUMENTS_MANAGE) ? { me, serviceId: null } : null;
  }
  if (!me.service || !hasAuth(me, CODES[area].manage)) return null;
  return { me, serviceId: me.service.id };
}

/**
 * Training asked or satisfied changes what has to be assigned again: the database works it out now, without waiting for
 * its hourly turn (public.course_renewals). It never stops what was being saved.
 */
async function renewCourses(courseIds: (string | null | undefined)[]) {
  for (const id of new Set(courseIds)) {
    if (!id) continue;
    const { error } = await createAdminClient().rpc("course_renewals", { p_course: id });
    if (error) console.error("Could not renew:", error.message);
  }
}

async function courseOfType(typeId: string | null): Promise<string | null> {
  if (!typeId) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("document_types").select("course_id").eq("id", typeId).maybeSingle();
  return (data?.course_id as string | null | undefined) ?? null;
}

function cleanType(input: TypeInput, area: Area): { value: Record<string, unknown> } | { error: string } {
  const name = String(input.name ?? "").trim();
  if (!name) return { error: `Write the name of the ${area}.` };
  if (name.length > NAME_MAX) return { error: `The name is too long (at most ${NAME_MAX}).` };
  const help = String(input.help ?? "").trim();
  if (help.length > HELP_MAX) return { error: `"What to upload" is too long (at most ${HELP_MAX}).` };
  const roles = [...new Set(Array.isArray(input.roles) ? input.roles : [])].filter((r) => ROLE.test(r));
  const optionalRoles = [...new Set(Array.isArray(input.optionalRoles) ? input.optionalRoles : [])].filter((r) =>
    roles.includes(r),
  );
  if (!EXPIRY_MODES.includes(input.expiry)) return { error: "Choose how it expires." };
  let periodValue: number | null = null;
  let periodUnit: PeriodUnit | null = null;
  if (input.expiry === "period") {
    periodValue = Number(input.periodValue);
    periodUnit = input.periodUnit;
    if (!periodUnit || !PERIOD_UNITS.includes(periodUnit)) return { error: "Choose months or years." };
    const max = periodUnit === "years" ? 10 : 120;
    if (!Number.isInteger(periodValue) || periodValue < 1 || periodValue > max) {
      return { error: `The time it lasts goes from 1 to ${max} ${periodUnit}.` };
    }
  }
  const training: Record<string, unknown> = {};
  if (area === "training") {
    const courseId = input.courseId && UUID.test(input.courseId) ? input.courseId : null;
    const days = Math.round(Number(input.askDaysBefore ?? 60));
    if (!(days >= 1 && days <= 365)) return { error: "Ask again between 1 and 365 days before." };
    // Our course gives no date of its own: how long it lasts is said here.
    if (courseId && input.expiry === "written") return { error: "With our course, say how long it is valid for." };
    training.course_id = courseId;
    training.accepts_certificate = courseId ? Boolean(input.acceptsCertificate) : true;
    training.ask_days_before = days;
  }
  return {
    value: {
      name,
      help,
      roles,
      optional_roles: optionalRoles,
      only_if: input.onlyIf && isCondition(input.onlyIf) && roles.length > 0 ? input.onlyIf : null,
      expiry: input.expiry,
      period_value: periodValue,
      period_unit: periodUnit,
      ask_number: area === "document" && Boolean(input.askNumber),
      ...training,
    },
  };
}

/** Adds a document to a list (id missing) or changes one. */
export async function saveType(
  scope: "service" | "base",
  id: string | null,
  input: TypeInput,
  inArea: Area = "document",
): Promise<ActionResult> {
  const area = areaOf(inArea);
  const editor = await listEditor(scope, area);
  if (!editor) return fail("You can't do this.");
  const clean = cleanType(input, area);
  if ("error" in clean) return fail(clean.error);
  const supabase = await createClient();
  const course = clean.value.course_id as string | null | undefined;

  if (id) {
    if (!UUID.test(id)) return fail("Document not found.");
    const before = area === "training" ? await courseOfType(id) : null;
    const { data, error } = await supabase
      .from("document_types")
      .update({ ...clean.value, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (error) return fail(saveError(error));
    if (!data.length) return fail("Document not found.");
    // The NQSphere list assigns nothing: only each service's own.
    if (scope === "service") await renewCourses([before, course]);
    refresh();
    return ok("Saved.");
  }

  let last = supabase.from("document_types").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  last = editor.serviceId ? last.eq("service_id", editor.serviceId) : last.is("service_id", null);
  const { data: top } = await last;
  const { error } = await supabase.from("document_types").insert({
    ...clean.value,
    service_id: editor.serviceId,
    sort_order: (top?.[0]?.sort_order ?? 0) + 1,
    ...(area === "training" ? { area } : {}),
  });
  if (error) return fail(saveError(error));
  if (scope === "service") await renewCourses([course]);
  refresh();
  const mine = area === "training" ? "My Training" : "My Documents";
  return ok(scope === "service" ? `Added. It shows now in the ${mine} of the people it is asked of.` : "Added.");
}

function saveError(error: { code?: string; message: string }) {
  if (error.code === "23505") {
    return error.message.includes("course") ? "Another training already uses this course." : "There is already one with this name.";
  }
  if (error.code === "42501") return "You can't do this.";
  return `Could not save: ${error.message}`;
}

/**
 * Archive a document (it is no longer asked for) or restore it. What was uploaded stays. Archive / Archived / Restore,
 * the words of every other list (Irene, 06/12/2026; it was "Stop asking for it" and "Ask for it again").
 */
export async function setTypeArchived(
  scope: "service" | "base",
  id: string,
  archived: boolean,
  area: Area = "document",
): Promise<ActionResult> {
  const editor = await listEditor(scope, areaOf(area));
  if (!editor || !UUID.test(id)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("document_types")
    .update({ archived_at: archived ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return fail(saveError(error));
  if (!data.length) return fail("Document not found.");
  if (area === "training" && scope === "service") await renewCourses([await courseOfType(id)]);
  refresh();
  return ok(archived ? "Archived: it is no longer asked for. What was uploaded stays." : "Restored: it is asked for again.");
}

/**
 * Delete an archived document that nothing uses: no upload, nobody asked one by one or left out, no service's copy
 * (Irene, 06/12/2026). The database checks it again (policy document_types_delete, public.document_types_in_use).
 */
export async function deleteType(scope: "service" | "base", id: string, area: Area = "document"): Promise<ActionResult> {
  const editor = await listEditor(scope, areaOf(area));
  if (!editor || !UUID.test(id)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data: used, error: usedError } = await supabase.rpc("document_types_in_use", { p_ids: [id] });
  if (usedError) return fail(`Could not delete it: ${usedError.message}`);
  if ((used ?? []).length) {
    return fail("It is still used (an upload, a person asked one by one or a service's copy): it stays archived.");
  }
  const { data, error } = await supabase
    .from("document_types")
    .delete()
    .eq("id", id)
    .not("archived_at", "is", null)
    .select("id");
  if (error) return fail(error.code === "23503" ? "It is still used: it stays archived." : `Could not delete it: ${error.message}`);
  if (!data.length) return fail("Only an archived document that nothing uses can be deleted.");
  refresh();
  return ok("Deleted.");
}

/** Moves a document one place up or down in its list. */
export async function moveType(
  scope: "service" | "base",
  id: string,
  direction: -1 | 1,
  area: Area = "document",
): Promise<ActionResult> {
  const editor = await listEditor(scope, areaOf(area));
  if (!editor || !UUID.test(id)) return fail("You can't do this.");
  const supabase = await createClient();
  const data = await readTypes(editor.serviceId, false, areaOf(area));
  const i = data.findIndex((t) => t.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= data.length) return ok("");
  const order = data.map((t) => t.id);
  [order[i], order[j]] = [order[j], order[i]];
  const results = await Promise.all(
    order.map((typeId, n) => supabase.from("document_types").update({ sort_order: n + 1 }).eq("id", typeId)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return fail(failed.error.message);
  refresh();
  return ok("");
}

/**
 * The service takes the NQSphere list (Irene, 05/12/2026: "hay una lista de partida"): copies the documents of the list
 * it does not have yet (also the ones it stopped asking for are not copied again). Done by the database
 * (public.copy_base_document_types), which checks the code.
 */
/**
 * Copies the documents of the NQSphere list the service chose (Irene, 05/12/2026: "debería mostrar una lista con lo que
 * se pretende añadir, y el FDC admin decide qué copia"). The database skips what the service already has.
 */
export async function copyBaseList(ids: string[], inArea: Area = "document"): Promise<ActionResult> {
  const area = areaOf(inArea);
  const editor = await listEditor("service", area);
  if (!editor) return fail("You can't do this.");
  const chosen = [...new Set(ids)].filter((id) => UUID.test(id));
  if (chosen.length === 0) return fail("Choose at least one document.");
  const supabase = await createClient();
  const copy = area === "training" ? "copy_base_training_types" : "copy_base_document_types";
  const { data, error } = await supabase.rpc(copy, { p_ids: chosen });
  if (error) return fail(`Could not copy them: ${error.message}`);
  refresh();
  const n = typeof data === "number" ? data : 0;
  const noun = area === "training" ? "training" : "document";
  return ok(n === 0 ? `You already had those ${noun}s.` : `${n} ${noun}${n === 1 ? "" : "s"} added.`);
}

// ---------- uploads ----------

export type UploadInput = {
  area?: Area;
  /** Training only. */
  provider?: string;
  personId: string;
  /** null = an other document (not asked). */
  typeId: string | null;
  name: string;
  number: string;
  issuedOn: string;
  expiresOn: string;
  files: FileAnswer[];
};

type Dates = { issued: string | null; expires: string | null; number: string | null };

/**
 * The dates and number of a document, by the rule of its type (other documents: like "none", without number rule).
 * Training: the day it was done is always needed, and a certificate's own "valid until" wins over the worked-out one.
 */
function cleanDates(
  type: { expiry: ExpiryMode; period_value: number | null; period_unit: PeriodUnit | null; ask_number: boolean } | null,
  input: { issuedOn: string; expiresOn: string; number: string },
  today: string,
  area: Area = "document",
): { value: Dates } | { error: string } {
  const issued = input.issuedOn?.trim() || null;
  let expires = input.expiresOn?.trim() || null;
  const training = area === "training";
  if ((issued && !DATE.test(issued)) || (expires && !DATE.test(expires))) return { error: "A date is not valid." };
  if (training && !issued) return { error: "Write the day it was done." };
  if (issued && issued > today) {
    return { error: training ? "The day it was done can't be in the future." : "The issue date can't be in the future." };
  }
  const expiry = type?.expiry ?? "none";
  if (expiry === "period") {
    if (!issued) return { error: "Write the issue date: the expiry is worked out from it." };
    if (!training || !expires) expires = expiryFrom(issued, type?.period_value ?? 1, type?.period_unit ?? "years");
  }
  if (expiry === "written" && !expires) return { error: training ? 'Write "Valid until".' : "Write the expiry date." };
  if (issued && expires && expires < issued) return { error: "The expiry date can't be before the issue date." };
  const number = input.number?.trim() || null;
  if (number && number.length > NUMBER_MAX) return { error: `The number is too long (at most ${NUMBER_MAX}).` };
  return { value: { issued, expires, number: type?.ask_number || !type ? number : null } };
}

function cleanFiles(raw: unknown, serviceId: string): FileAnswer[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_FILES_PER_FIELD) return null;
  const files: FileAnswer[] = [];
  for (const f of raw) {
    if (typeof f !== "object" || f === null) return null;
    const r = f as Record<string, unknown>;
    const path = typeof r.path === "string" ? r.path : "";
    // A file of this service only, uploaded to the documents folder (components/documents/upload-window.tsx).
    if (!path.startsWith(`${serviceId}/documents/`) || path.includes("..") || path.length > 400) return null;
    const size = typeof r.size === "number" && r.size >= 0 ? r.size : 0;
    if (size > MAX_FILE_BYTES) return null;
    files.push({
      path,
      name: (typeof r.name === "string" ? r.name : "file").slice(0, 200),
      size,
      type: (typeof r.type === "string" ? r.type : "").slice(0, 100),
    });
  }
  return files;
}

async function canCheck(personId: string, area: Area): Promise<boolean> {
  const supabase = await createClient();
  const rule = area === "training" ? "can_check_training_of" : "can_check_documents_of";
  const { data, error } = await supabase.rpc(rule, { p_person: personId });
  return !error && data === true;
}

/** Uploads a document: for herself (waits to be checked) or for somebody she can check (counts as checked by her). */
export async function uploadDocument(input: UploadInput): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(input.personId)) return fail("You can't do this.");
  const serviceId = me.service.id;
  const area = areaOf(input.area);
  const forMe = input.personId === me.id;
  if (forMe && !hasAuth(me, CODES[area].mine)) return fail("You can't do this.");
  if (!forMe && !(await canCheck(input.personId, area))) return fail("You can't upload for this person.");
  const provider = area === "training" ? input.provider?.trim() || null : null;
  if (provider && provider.length > NAME_MAX) return fail(`The provider is too long (at most ${NAME_MAX}).`);

  const files = cleanFiles(input.files, serviceId);
  if (!files) return fail("Add the file (a PDF or a photo).");

  const supabase = await createClient();
  let type = null;
  let name: string | null = null;
  if (input.typeId) {
    if (!UUID.test(input.typeId)) return fail("Document not found.");
    const { data } = await supabase
      .from("document_types")
      .select("expiry, period_value, period_unit, ask_number, archived_at")
      .eq("id", input.typeId)
      .eq("service_id", serviceId)
      .maybeSingle();
    if (!data || data.archived_at) return fail("This document is archived: it is no longer asked for.");
    type = data;
  } else {
    name = input.name?.trim() ?? "";
    if (!name) return fail("Write what the document is.");
    if (name.length > NAME_MAX) return fail(`The name is too long (at most ${NAME_MAX}).`);
  }
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const dates = cleanDates(type, input, today, area);
  if ("error" in dates) return fail(dates.error);

  const { error } = await supabase.from("team_documents").insert({
    ...(area === "training" ? { area, provider } : {}),
    service_id: serviceId,
    person_id: input.personId,
    type_id: input.typeId,
    name,
    number: dates.value.number,
    issued_on: dates.value.issued,
    expires_on: dates.value.expires,
    files,
    // The database fills in who uploaded it and, for somebody else, who checked it (public.team_documents_guard).
    status: forMe ? "to_check" : "confirmed",
  });
  if (error) {
    return fail(error.code === "42501" ? "You can't do this." : `Could not save it: ${error.message}`);
  }
  if (area === "training") await renewCourses([await courseOfType(input.typeId)]);
  // The card is here: the details an Excel gave while it was missing are no longer needed (the upload has them).
  if (input.typeId) {
    await supabase.from("team_document_pending").delete().eq("person_id", input.personId).eq("type_id", input.typeId);
  }
  refresh();
  return ok(forMe ? "Sent. It will be checked soon." : "Saved, and counted as checked by you.");
}

export type CorrectInput = { name: string; number: string; issuedOn: string; expiresOn: string; provider?: string };

/**
 * Corrects the number, the dates (or the name of an other document) of a confirmed document, with the same files
 * (Irene, 05/12/2026: "Correct details"; "también para el dueño del documento… y de nuevo se tendrá que aprobar").
 * Nothing is changed in place: a new row with the same files, like an upload. So the history keeps what it said before.
 *   - The person herself: it waits to be checked; the one before still counts until then.
 *   - Who can check her documents: it counts as checked by them.
 */
export async function correctDocument(id: string, input: CorrectInput, inArea: Area = "document"): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(id)) return fail("You can't do this.");
  const area = areaOf(inArea);
  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("team_documents")
    .select(
      "person_id, type_id, name, number, issued_on, expires_on, files, status, type:document_types(expiry, period_value, period_unit, ask_number, archived_at)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!doc) return fail("Document not found.");
  if (doc.status !== "confirmed") return fail("Only a confirmed document can be corrected.");
  const forMe = doc.person_id === me.id;
  if (forMe && !hasAuth(me, CODES[area].mine)) return fail("You can't do this.");
  if (!forMe && !(await canCheck(doc.person_id, area))) return fail("You can't correct this person's.");

  const type = (Array.isArray(doc.type) ? doc.type[0] : doc.type) as
    | (Parameters<typeof cleanDates>[0] & { archived_at: string | null })
    | null;
  if (doc.type_id && (!type || type.archived_at)) return fail("This document is archived: it is no longer asked for.");
  let name: string | null = null;
  if (!doc.type_id) {
    name = input.name?.trim() ?? "";
    if (!name) return fail("Write what the document is.");
    if (name.length > NAME_MAX) return fail(`The name is too long (at most ${NAME_MAX}).`);
  }
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const dates = cleanDates(type, input, today, area);
  if ("error" in dates) return fail(dates.error);
  const provider = area === "training" ? input.provider?.trim() || null : null;
  if (provider && provider.length > NAME_MAX) return fail(`The provider is too long (at most ${NAME_MAX}).`);
  let providerBefore: string | null = null;
  if (area === "training") {
    const { data: row } = await supabase.from("team_documents").select("provider").eq("id", id).maybeSingle();
    providerBefore = (row?.provider as string | null | undefined) ?? null;
  }
  const same =
    provider === providerBefore &&
    name === (doc.name ?? null) &&
    dates.value.number === (doc.number ?? null) &&
    dates.value.issued === (doc.issued_on ?? null) &&
    dates.value.expires === (doc.expires_on ?? null);
  if (same) return fail("Nothing has changed.");

  const { error } = await supabase.from("team_documents").insert({
    ...(area === "training" ? { area, provider } : {}),
    service_id: me.service.id,
    person_id: doc.person_id,
    type_id: doc.type_id,
    name,
    number: dates.value.number,
    issued_on: dates.value.issued,
    expires_on: dates.value.expires,
    // The same files: they are not uploaded again (isCorrection in lib/documents/types.ts tells it by them).
    files: doc.files,
    status: forMe ? "to_check" : "confirmed",
  });
  if (error) {
    return fail(error.code === "42501" ? "You can't do this." : `Could not save the correction: ${error.message}`);
  }
  if (area === "training") await renewCourses([await courseOfType(doc.type_id)]);
  refresh();
  return ok(forMe ? "Sent. The correction will be checked soon." : "Corrected, and counted as checked by you.");
}

/** The person takes back a document nobody has checked yet: the row goes, and its files unless another row uses them. */
export async function withdrawDocument(id: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(id)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_documents")
    .delete()
    .eq("id", id)
    .eq("person_id", me.id)
    .eq("status", "to_check")
    .select("files, type_id");
  if (error) return fail(`Could not withdraw it: ${error.message}`);
  if (!data.length) return fail("It can't be withdrawn: it has been checked already.");
  // A correction shares its files with the one it corrects: those stay.
  const { data: rest, error: restError } = await supabase.from("team_documents").select("files").eq("person_id", me.id);
  const used = new Set((rest ?? []).flatMap((r) => ((r.files as FileAnswer[] | null) ?? []).map((f) => f.path)));
  const paths = restError
    ? []
    : (data[0].files as FileAnswer[] | null ?? [])
        .map((f) => f.path)
        .filter((p) => typeof p === "string" && p.startsWith(`${me.service!.id}/documents/`) && !used.has(p));
  if (paths.length) await createAdminClient().storage.from(FILES_BUCKET).remove(paths);
  await renewCourses([await courseOfType(data[0].type_id as string | null)]);
  refresh();
  return ok("Withdrawn.");
}

export type CheckInput = {
  decision: "confirm" | "send_back";
  issuedOn: string;
  expiresOn: string;
  number: string;
  comment: string;
};

/** Confirms a document (with the dates and number corrected if needed) or sends it back with why. */
export async function checkDocument(id: string, input: CheckInput, inArea: Area = "document"): Promise<ActionResult> {
  const me = await getCurrentUser();
  const area = areaOf(inArea);
  if (!me?.service || !UUID.test(id) || !hasAuth(me, CODES[area].check)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("team_documents")
    .select("person_id, status, type_id, type:document_types(expiry, period_value, period_unit, ask_number)")
    .eq("id", id)
    .maybeSingle();
  if (!doc) return fail("Document not found.");
  if (doc.status !== "to_check") return fail("This document has been checked already.");

  const comment = input.comment?.trim() ?? "";
  if (comment.length > COMMENT_MAX) return fail(`The comment is too long (at most ${COMMENT_MAX}).`);
  if (input.decision === "send_back" && !comment) return fail("Write why you send it back: the person will read it.");

  const type = (Array.isArray(doc.type) ? doc.type[0] : doc.type) as Parameters<typeof cleanDates>[0];
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const dates = cleanDates(type, input, today, area);
  if (input.decision === "confirm" && "error" in dates) return fail(dates.error);
  const value = "value" in dates ? dates.value : null;

  const { error } = await supabase.rpc("check_team_document", {
    p_id: id,
    p_confirm: input.decision === "confirm",
    p_issued_on: value?.issued ?? null,
    p_expires_on: value?.expires ?? null,
    p_number: value?.number ?? null,
    p_comment: comment || null,
  });
  if (error) return fail(error.message);
  if (area === "training") await renewCourses([await courseOfType(doc.type_id)]);
  refresh();
  const mine = area === "training" ? "My Training" : "My Documents";
  return ok(input.decision === "confirm" ? "Confirmed." : `Sent back. The person sees why in ${mine}.`);
}


// ---------- exceptions of one person ----------

/**
 * Asks one person for a document her roles don't ask ("add"), stops asking her one her roles ask ("skip"), or takes
 * the exception away (null). Who manages the list does it (MASTER_DATA.DOCUMENTS.MANAGE: the Service Admin; Irene,
 * 05/12/2026: "el fdc admin debería gestionar esas excepciones, por más o por menos"). What she uploaded stays.
 */
export async function setDocumentException(
  personId: string,
  typeId: string,
  kind: "add" | "skip" | null,
  /** add: asked of her as required (true) or as optional. */
  required = true,
  area: Area = "document",
): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, CODES[areaOf(area)].manage)) return fail("You can't do this.");
  if (!UUID.test(personId) || !UUID.test(typeId)) return fail("Document not found.");
  const supabase = await createClient();
  const gone = await supabase.from("document_exceptions").delete().eq("person_id", personId).eq("type_id", typeId);
  if (gone.error) return fail(`Could not save: ${gone.error.message}`);
  if (kind) {
    const { error } = await supabase.from("document_exceptions").insert({
      service_id: me.service.id,
      person_id: personId,
      type_id: typeId,
      kind,
      required: kind === "add" ? Boolean(required) : true,
    });
    if (error) return fail(error.code === "42501" ? "You can't do this." : `Could not save: ${error.message}`);
  }
  if (areaOf(area) === "training") await renewCourses([await courseOfType(typeId)]);
  refresh();
  if (kind === "add") return ok(required ? "Asked of this person, as required." : "Asked of this person, as optional.");
  if (kind === "skip") return ok("No longer asked of this person. What she uploaded stays.");
  return ok("Back to what her roles ask.");
}
