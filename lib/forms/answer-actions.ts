"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { checkAnswers, visibleKeys } from "@/lib/forms/answers";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import { answersColumn, fillLinked, keepLinkedPicks, listOwner, recordKind, withStoredForm, writtenBy } from "@/lib/forms/records";
import { FILES_BUCKET, type Answers, type FileAnswer } from "@/lib/forms/types";

// Saving the answers of a record (the sheet of any master). The design of the service decides what is checked.
// Answers are never lost by changing the design: what the sheet does not show now (a question removed, a section of
// another role, a question hidden by "Show only if") keeps its old answer. Only files taken out of a question that
// shows are deleted from the bucket.
// Records of a list (an educator's animals...: lib/forms/records.ts) are also created, archived, restored and deleted
// here: the same rule of who changes them (their owner's), checked again by the database (RLS).

/**
 * Lists with approval (Digital Devices): after every save, the record goes for approval, or is approved at once when
 * who saves may approve it (her coordinator or the Service Admin: Irene, 05/12/2026, "Save and approve"). The
 * database does it in one step (the function of the kind) and checks who may: nothing to trust from here.
 */
async function submitForApproval(fn: string, recordId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, { p_id: recordId });
  if (error) return `Saved, but not sent for approval: ${error.message}`;
  return data === "approved" ? "Saved and approved." : data === "unchanged" ? "Saved. Nothing changed: it stays approved." : "Saved and sent for approval.";
}

const filesOf = (answers: Answers, keys: Iterable<string>) =>
  [...keys].flatMap((k) => (Array.isArray(answers[k]) ? (answers[k] as FileAnswer[]) : [])).filter((f) => f?.path);

export async function saveAnswers(kindKey: string, recordId: string, raw: unknown): Promise<ActionResult> {
  const me = await getCurrentUser();
  const rk = recordKind(kindKey);
  if (!me?.service || !rk) return fail("You can't do this.");
  const subject = await rk.subject(recordId);
  if (!subject || subject.serviceId !== me.service.id || !subject.access) return fail("Record not found.");
  if (subject.access !== "edit") return fail("You can't change this.");

  const supabase = await createClient();
  const column = answersColumn(rk);
  const [read, before] = await Promise.all([
    effectiveForm(kindKey, subject.serviceId),
    supabase
      .from(rk.table)
      .select([column, rk.formColumn].filter(Boolean).join(", "))
      .eq(rk.idColumn, recordId)
      .maybeSingle(),
  ]);
  if (before.error) return fail(`Could not read the record: ${before.error.message}`);
  const beforeRow = before.data as unknown as Record<string, unknown> | null;
  const form = withStoredForm(rk, read, beforeRow);
  // A linked question ("Used in") offers the records of the owner today.
  const whole = await fillLinked(kindKey, form.content, subject.ownerId);
  // Written by two people: each save checks and changes only the part of who saves; the other part stays as it was.
  const content = writtenBy(rk, whole, me.id === subject.ownerId);
  // Written by two and signed at the end (the closing review of a Growth Plan): it can be saved half done, to go on later;
  // signing asks for what is required (Irene, 08/12/2026: "para qué tantos save").
  const asked = rk.part
    ? {
        ...content,
        sections: content.sections.map((s) => ({ ...s, fields: s.fields.map((f) => ({ ...f, required: false })) })),
      }
    : content;
  const checked = checkAnswers(asked, keepLinkedPicks(content, kindKey, raw), subject.ctx, subject.serviceId);
  if (!checked.ok) return fail(checked.error);
  const old = storedAnswers(beforeRow?.[column]);

  const shown = visibleKeys(content, checked.answers, subject.ctx);
  const merged: Answers = {};
  for (const [k, v] of Object.entries(old)) if (!shown.has(k)) merged[k] = v;
  for (const k of shown) if (checked.answers[k] !== undefined) merged[k] = checked.answers[k];

  const changes = { [column]: merged, updated_at: new Date().toISOString(), updated_by: me.id };
  // A record of a list already exists (createRecord made it); one per person is made the first time it is saved.
  const saved = rk.list || rk.existing
    ? await supabase.from(rk.table).update(changes).eq(rk.idColumn, recordId)
    : await supabase.from(rk.table).upsert({ [rk.idColumn]: recordId, service_id: subject.serviceId, ...changes });
  if (saved.error) {
    return fail(saved.error.code === "42501" ? "You can't change this." : `Could not save: ${saved.error.message}`);
  }

  // Files taken out of a question that shows: out of the bucket too (only files of this service).
  const kept = new Set(filesOf(merged, Object.keys(merged)).map((f) => f.path));
  const gone = filesOf(old, shown)
    .map((f) => f.path)
    .filter((p) => !kept.has(p) && p.startsWith(`${subject.serviceId}/`));
  if (gone.length) await createAdminClient().storage.from(FILES_BUCKET).remove(gone);

  const approval = rk.list?.approval;
  if (approval) {
    const message = await submitForApproval(approval.submitFn, recordId);
    refresh();
    return message?.startsWith("Saved, but") ? fail(message) : ok(message ?? "Saved.");
  }
  refresh();
  return ok("Saved.");
}

/** A new record of a list (an animal of an educator...), with its first answers. */
export async function createRecord(kindKey: string, ownerId: string, raw: unknown): Promise<ActionResult> {
  const me = await getCurrentUser();
  const rk = recordKind(kindKey);
  if (!me?.service || !rk?.list) return fail("You can't do this.");
  const owner = await listOwner(kindKey, ownerId, me);
  if (!owner) return fail("This person can't have these records.");
  if (owner.access !== "edit") return fail("You can't change this.");

  const form = await effectiveForm(kindKey, owner.serviceId);
  const content = await fillLinked(kindKey, form.content, ownerId);
  const checked = checkAnswers(content, keepLinkedPicks(content, kindKey, raw), owner.ctx, owner.serviceId);
  if (!checked.ok) return fail(checked.error);

  const supabase = await createClient();
  const saved = await supabase
    .from(rk.table)
    .insert({
      service_id: owner.serviceId,
      [rk.list.ownerColumn]: ownerId,
      answers: checked.answers,
      created_by: me.id,
      updated_by: me.id,
    })
    .select("id")
    .single();
  if (saved.error) {
    return fail(saved.error.code === "42501" ? "You can't change this." : `Could not save: ${saved.error.message}`);
  }
  const approval = rk.list.approval;
  if (approval) {
    const message = await submitForApproval(approval.submitFn, saved.data.id as string);
    refresh();
    return message?.startsWith("Saved, but") ? fail(message) : ok(message?.replace("Saved", "Added") ?? "Added.");
  }
  refresh();
  return ok("Added.");
}

/** A record of a list that the person logged in may change, or why not. */
async function changeable(kindKey: string, recordId: string) {
  const me = await getCurrentUser();
  const rk = recordKind(kindKey);
  if (!me?.service || !rk?.list) return { error: "You can't do this." };
  const subject = await rk.subject(recordId);
  if (!subject || subject.serviceId !== me.service.id || !subject.access) return { error: "Record not found." };
  if (subject.access !== "edit") return { error: "You can't change this." };
  return { me, rk, subject };
}

/**
 * Archive (no longer there: the animal died or left the home) or restore a record of a list. It keeps its answers. A
 * kind with reasons (Digital Devices) needs one to archive, and keeps who and when (the authorisation ended).
 */
export async function setRecordArchived(
  kindKey: string,
  recordId: string,
  archived: boolean,
  reason?: string,
): Promise<ActionResult> {
  const c = await changeable(kindKey, recordId);
  if (c.error !== undefined) return fail(c.error);
  const reasons = c.rk.list?.archiveReasons;
  if (reasons && archived && !reasons.some((r) => r.key === reason)) return fail("Choose why.");
  const now = new Date().toISOString();
  const supabase = await createClient();
  const { error } = await supabase
    .from(c.rk.table)
    .update({
      archived_at: archived ? now : null,
      updated_at: now,
      updated_by: c.me.id,
      ...(reasons
        ? { archived_reason: archived ? reason : null, archived_by_name: archived ? c.me.profile?.fullName ?? null : null }
        : {}),
    })
    .eq(c.rk.idColumn, recordId);
  if (error) return fail(error.code === "42501" ? "You can't change this." : `Could not save: ${error.message}`);
  refresh();
  return ok(archived ? "Archived." : "Restored.");
}

/** Delete a record of a list for good, with its files. Only an archived one (docs/base-formularios.md). */
export async function deleteRecord(kindKey: string, recordId: string): Promise<ActionResult> {
  const c = await changeable(kindKey, recordId);
  if (c.error !== undefined) return fail(c.error);
  const supabase = await createClient();
  const approval = Boolean(c.rk.list?.approval);
  const row = await supabase
    .from(c.rk.table)
    .select(approval ? "answers, archived_at, approved_at" : "answers, archived_at")
    .eq(c.rk.idColumn, recordId)
    .maybeSingle();
  const data = row.data as { answers: unknown; archived_at: string | null; approved_at?: string | null } | null;
  if (row.error || !data) return fail("Record not found.");
  if (data.archived_at === null) return fail("Archive it first: only archived records can be deleted.");
  // Something approved once stays, archived, as the record of its authorisation (docs/base-digital-devices.md).
  if (approval && data.approved_at) return fail("It was approved once, so it stays archived as a record of that approval.");
  const { error } = await supabase.from(c.rk.table).delete().eq(c.rk.idColumn, recordId);
  if (error) return fail(error.code === "42501" ? "You can't change this." : `Could not delete: ${error.message}`);
  const answers = storedAnswers(data.answers);
  const paths = filesOf(answers, Object.keys(answers))
    .map((f) => f.path)
    .filter((p) => p.startsWith(`${c.subject.serviceId}/`));
  if (paths.length) await createAdminClient().storage.from(FILES_BUCKET).remove(paths);
  refresh();
  return ok("Deleted.");
}
