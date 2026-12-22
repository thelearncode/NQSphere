import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { StoredFile } from "@/lib/files/upload";
import { isEvidence, isKind, type EducatorOption, type EducatorTask, type LogEntry } from "@/lib/educator-log/types";

// Reading the educator log (docs/base-notas-educadora.md). Everything with the person's session: RLS decides what each
// one sees (the educators they work with, or all with SERVICE.ALL_DATA; Confidential only the Service Admin and who
// wrote it; the educator herself only the emails sent to her and her own to dos).

const ENTRY_COLUMNS =
  "id, educator_id, kind, title, body, happened_on, confidential, state, outcome, resolved_by_name, resolved_at, until_on, email_to, link_label, link_href, created_by, created_by_name, created_at, archived_at, archive_reason";

type EntryRow = {
  id: string;
  educator_id: string;
  kind: string;
  title: string;
  body: string;
  happened_on: string;
  confidential: boolean;
  state: LogEntry["state"];
  outcome: string;
  resolved_by_name: string;
  resolved_at: string | null;
  until_on: string | null;
  email_to: string;
  link_label: string;
  link_href: string;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
  archived_at: string | null;
  archive_reason: string;
};

/** The entries of one educator, newest first. Archived ones only come back for who may see them (RLS). */
export async function readEntries(educatorId: string): Promise<LogEntry[]> {
  const supabase = await createClient();
  const [entries, changes] = await Promise.all([
    supabase.from("educator_log").select(ENTRY_COLUMNS).eq("educator_id", educatorId).order("happened_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("educator_log_changes").select("entry_id"),
  ]);
  if (entries.error) throw new Error(`Could not read the notes and contacts: ${entries.error.message}`);
  const corrected = new Set(((changes.data ?? []) as { entry_id: string }[]).map((c) => c.entry_id));
  return ((entries.data ?? []) as unknown as EntryRow[])
    .filter((r) => isKind(r.kind))
    .map((r) => ({
      id: r.id,
      educatorId: r.educator_id,
      kind: r.kind as LogEntry["kind"],
      title: r.title,
      body: r.body,
      happenedOn: r.happened_on,
      confidential: r.confidential,
      state: r.state,
      outcome: r.outcome,
      resolvedByName: r.resolved_by_name,
      resolvedAt: r.resolved_at,
      untilOn: r.until_on,
      emailTo: r.email_to,
      linkLabel: r.link_label,
      linkHref: r.link_href,
      createdBy: r.created_by,
      createdByName: r.created_by_name,
      createdAt: r.created_at,
      archivedAt: r.archived_at,
      archiveReason: r.archive_reason,
      corrected: corrected.has(r.id),
    }));
}

const TASK_COLUMNS =
  "id, educator_id, educator_name, title, details, due_on, evidence, photos, done_at, done_by_name, done_comment, source_label, source_href, created_by, created_by_name, created_at";

type TaskRow = {
  id: string;
  educator_id: string;
  educator_name: string;
  title: string;
  details: string;
  due_on: string | null;
  evidence: string;
  photos: StoredFile[] | null;
  done_at: string | null;
  done_by_name: string;
  done_comment: string;
  source_label: string;
  source_href: string;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
};

const toTask = (r: TaskRow): EducatorTask => ({
  id: r.id,
  educatorId: r.educator_id,
  educatorName: r.educator_name,
  title: r.title,
  details: r.details,
  due: r.due_on,
  evidence: isEvidence(r.evidence) ? r.evidence : "none",
  photos: Array.isArray(r.photos) ? r.photos : [],
  doneAt: r.done_at,
  doneByName: r.done_by_name,
  doneComment: r.done_comment,
  sourceLabel: r.source_label,
  sourceHref: r.source_href,
  createdBy: r.created_by,
  createdByName: r.created_by_name,
  createdAt: r.created_at,
});

/** The to dos set for one educator, open first. The coordinators of hers (and the educator herself) read them. */
export async function readTasks(educatorId: string): Promise<EducatorTask[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("educator_tasks")
    .select(TASK_COLUMNS)
    .eq("educator_id", educatorId)
    .order("done_at", { ascending: true, nullsFirst: true })
    .order("due_on", { ascending: true, nullsFirst: false });
  if (error) throw new Error(`Could not read the to dos: ${error.message}`);
  return ((data ?? []) as unknown as TaskRow[]).map(toTask);
}

/** My own to dos, set by a coordinator: they go to my To do and to the page of the Calendar. */
export async function readMyTasks(userId: string): Promise<EducatorTask[]> {
  return readTasks(userId);
}

/**
 * The Situations the person wrote whose date has passed and are still current: she confirms they are over and closes
 * them (Irene, 21/12/2026). It is her To do, not the educator's: it is calculated here, with no table of its own.
 */
export async function readSituationsToConfirm(userId: string, today: string): Promise<{ id: string; educatorId: string; educatorName: string; title: string; untilOn: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("educator_log")
    .select("id, educator_id, title, until_on")
    .eq("kind", "situation")
    .eq("state", "current")
    .eq("created_by", userId)
    .is("archived_at", null)
    .lt("until_on", today)
    .order("until_on");
  if (error) throw new Error(`Could not read the situations to confirm: ${error.message}`);
  const rows = (data ?? []) as { id: string; educator_id: string; title: string; until_on: string }[];
  if (!rows.length) return [];
  const names = await supabase.from("app_users").select("id, full_name").in("id", [...new Set(rows.map((r) => r.educator_id))]);
  const nameOf = new Map(((names.data ?? []) as { id: string; full_name: string }[]).map((n) => [n.id, n.full_name]));
  return rows.map((r) => ({ id: r.id, educatorId: r.educator_id, educatorName: nameOf.get(r.educator_id) ?? "an educator", title: r.title, untilOn: r.until_on }));
}

/** The educators the person may write about (public.el_educators): hers, or all with SERVICE.ALL_DATA. */
export async function readEducatorOptions(): Promise<EducatorOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("el_educators");
  if (error) throw new Error(`Could not read the educators: ${error.message}`);
  return ((data ?? []) as { id: string; full_name: string }[]).map((r) => ({ id: r.id, name: r.full_name }));
}
