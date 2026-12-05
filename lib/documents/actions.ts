"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { FILES_BUCKET, MAX_FILE_BYTES, MAX_FILES_PER_FIELD, type FileAnswer } from "@/lib/forms/types";
import {
  COMMENT_MAX,
  EXPIRY_MODES,
  expiryFrom,
  HELP_MAX,
  NAME_MAX,
  NUMBER_MAX,
  PERIOD_UNITS,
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
  expiry: ExpiryMode;
  periodValue: number | null;
  periodUnit: PeriodUnit | null;
  askNumber: boolean;
};

/** Who may change a list: the service's (serviceId) or the NQSphere one (null). */
async function listEditor(scope: "service" | "base") {
  const me = await getCurrentUser();
  if (!me) return null;
  if (scope === "base") return hasAuth(me, AUTH.PLATFORM_DOCUMENTS_MANAGE) ? { me, serviceId: null } : null;
  if (!me.service || !hasAuth(me, AUTH.MASTER_DATA_DOCUMENTS_MANAGE)) return null;
  return { me, serviceId: me.service.id };
}

function cleanType(input: TypeInput): { value: Record<string, unknown> } | { error: string } {
  const name = String(input.name ?? "").trim();
  if (!name) return { error: "Write the name of the document." };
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
  return {
    value: {
      name,
      help,
      roles,
      optional_roles: optionalRoles,
      expiry: input.expiry,
      period_value: periodValue,
      period_unit: periodUnit,
      ask_number: Boolean(input.askNumber),
    },
  };
}

/** Adds a document to a list (id missing) or changes one. */
export async function saveType(scope: "service" | "base", id: string | null, input: TypeInput): Promise<ActionResult> {
  const editor = await listEditor(scope);
  if (!editor) return fail("You can't do this.");
  const clean = cleanType(input);
  if ("error" in clean) return fail(clean.error);
  const supabase = await createClient();

  if (id) {
    if (!UUID.test(id)) return fail("Document not found.");
    const { data, error } = await supabase
      .from("document_types")
      .update({ ...clean.value, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (error) return fail(saveError(error));
    if (!data.length) return fail("Document not found.");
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
  });
  if (error) return fail(saveError(error));
  refresh();
  return ok(scope === "service" ? "Added. It shows now in the My Documents of the people it is asked of." : "Added.");
}

function saveError(error: { code?: string; message: string }) {
  if (error.code === "23505") return "There is already a document with this name.";
  if (error.code === "42501") return "You can't do this.";
  return `Could not save: ${error.message}`;
}

/** Stop asking for a document (archive) or ask for it again. What was uploaded stays. */
export async function setTypeArchived(scope: "service" | "base", id: string, archived: boolean): Promise<ActionResult> {
  const editor = await listEditor(scope);
  if (!editor || !UUID.test(id)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("document_types")
    .update({ archived_at: archived ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return fail(saveError(error));
  if (!data.length) return fail("Document not found.");
  refresh();
  return ok(archived ? "No longer asked for. What was uploaded stays." : "Asked for again.");
}

/** Moves a document one place up or down in its list. */
export async function moveType(scope: "service" | "base", id: string, direction: -1 | 1): Promise<ActionResult> {
  const editor = await listEditor(scope);
  if (!editor || !UUID.test(id)) return fail("You can't do this.");
  const supabase = await createClient();
  let query = supabase.from("document_types").select("id, sort_order").is("archived_at", null);
  query = editor.serviceId ? query.eq("service_id", editor.serviceId) : query.is("service_id", null);
  const { data, error } = await query.order("sort_order").order("name");
  if (error) return fail(error.message);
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
export async function copyBaseList(ids: string[]): Promise<ActionResult> {
  const editor = await listEditor("service");
  if (!editor) return fail("You can't do this.");
  const chosen = [...new Set(ids)].filter((id) => UUID.test(id));
  if (chosen.length === 0) return fail("Choose at least one document.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("copy_base_document_types", { p_ids: chosen });
  if (error) return fail(`Could not copy the documents: ${error.message}`);
  refresh();
  const n = typeof data === "number" ? data : 0;
  return ok(n === 0 ? "You already had those documents." : `${n} document${n === 1 ? "" : "s"} added.`);
}

// ---------- uploads ----------

export type UploadInput = {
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

/** The dates and number of a document, by the rule of its type (other documents: like "none", without number rule). */
function cleanDates(
  type: { expiry: ExpiryMode; period_value: number | null; period_unit: PeriodUnit | null; ask_number: boolean } | null,
  input: { issuedOn: string; expiresOn: string; number: string },
  today: string,
): { value: Dates } | { error: string } {
  const issued = input.issuedOn?.trim() || null;
  let expires = input.expiresOn?.trim() || null;
  if ((issued && !DATE.test(issued)) || (expires && !DATE.test(expires))) return { error: "A date is not valid." };
  if (issued && issued > today) return { error: "The issue date can't be in the future." };
  const expiry = type?.expiry ?? "none";
  if (expiry === "period") {
    if (!issued) return { error: "Write the issue date: the expiry is worked out from it." };
    expires = expiryFrom(issued, type?.period_value ?? 1, type?.period_unit ?? "years");
  }
  if (expiry === "written" && !expires) return { error: "Write the expiry date." };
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

async function canCheck(personId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("can_check_documents_of", { p_person: personId });
  return !error && data === true;
}

/** Uploads a document: for herself (waits to be checked) or for somebody she can check (counts as checked by her). */
export async function uploadDocument(input: UploadInput): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(input.personId)) return fail("You can't do this.");
  const serviceId = me.service.id;
  const forMe = input.personId === me.id;
  if (forMe && !hasAuth(me, AUTH.MASTER_DATA_MY_DOCUMENTS)) return fail("You can't do this.");
  if (!forMe && !(await canCheck(input.personId))) return fail("You can't upload documents for this person.");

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
    if (!data || data.archived_at) return fail("This document is no longer asked for.");
    type = data;
  } else {
    name = input.name?.trim() ?? "";
    if (!name) return fail("Write what the document is.");
    if (name.length > NAME_MAX) return fail(`The name is too long (at most ${NAME_MAX}).`);
  }
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const dates = cleanDates(type, input, today);
  if ("error" in dates) return fail(dates.error);

  const { error } = await supabase.from("team_documents").insert({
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
    return fail(error.code === "42501" ? "You can't do this." : `Could not save the document: ${error.message}`);
  }
  refresh();
  return ok(forMe ? "Sent. It will be checked soon." : "Saved, and counted as checked by you.");
}

export type CorrectInput = { name: string; number: string; issuedOn: string; expiresOn: string };

/**
 * Corrects the number, the dates (or the name of an other document) of a confirmed document, with the same files
 * (Irene, 05/12/2026: "Correct details"; "también para el dueño del documento… y de nuevo se tendrá que aprobar").
 * Nothing is changed in place: a new row with the same files, like an upload. So the history keeps what it said before.
 *   - The person herself: it waits to be checked; the one before still counts until then.
 *   - Who can check her documents: it counts as checked by them.
 */
export async function correctDocument(id: string, input: CorrectInput): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(id)) return fail("You can't do this.");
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
  if (forMe && !hasAuth(me, AUTH.MASTER_DATA_MY_DOCUMENTS)) return fail("You can't do this.");
  if (!forMe && !(await canCheck(doc.person_id))) return fail("You can't correct documents of this person.");

  const type = (Array.isArray(doc.type) ? doc.type[0] : doc.type) as
    | (Parameters<typeof cleanDates>[0] & { archived_at: string | null })
    | null;
  if (doc.type_id && (!type || type.archived_at)) return fail("This document is no longer asked for.");
  let name: string | null = null;
  if (!doc.type_id) {
    name = input.name?.trim() ?? "";
    if (!name) return fail("Write what the document is.");
    if (name.length > NAME_MAX) return fail(`The name is too long (at most ${NAME_MAX}).`);
  }
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const dates = cleanDates(type, input, today);
  if ("error" in dates) return fail(dates.error);
  const same =
    name === (doc.name ?? null) &&
    dates.value.number === (doc.number ?? null) &&
    dates.value.issued === (doc.issued_on ?? null) &&
    dates.value.expires === (doc.expires_on ?? null);
  if (same) return fail("Nothing has changed.");

  const { error } = await supabase.from("team_documents").insert({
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
    .select("files");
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
export async function checkDocument(id: string, input: CheckInput): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !UUID.test(id) || !hasAuth(me, AUTH.MASTER_DATA_DOCUMENTS)) return fail("You can't do this.");
  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("team_documents")
    .select("person_id, status, type:document_types(expiry, period_value, period_unit, ask_number)")
    .eq("id", id)
    .maybeSingle();
  if (!doc) return fail("Document not found.");
  if (doc.status !== "to_check") return fail("This document has been checked already.");

  const comment = input.comment?.trim() ?? "";
  if (comment.length > COMMENT_MAX) return fail(`The comment is too long (at most ${COMMENT_MAX}).`);
  if (input.decision === "send_back" && !comment) return fail("Write why you send it back: the person will read it.");

  const type = (Array.isArray(doc.type) ? doc.type[0] : doc.type) as Parameters<typeof cleanDates>[0];
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const dates = cleanDates(type, input, today);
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
  refresh();
  return ok(input.decision === "confirm" ? "Confirmed." : "Sent back. The person sees why in My Documents.");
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
): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.MASTER_DATA_DOCUMENTS_MANAGE)) return fail("You can't do this.");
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
  refresh();
  if (kind === "add") return ok(required ? "Asked of this person, as required." : "Asked of this person, as optional.");
  if (kind === "skip") return ok("No longer asked of this person. What she uploaded stays.");
  return ok("Back to what her roles ask.");
}
