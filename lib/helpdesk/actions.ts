"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { MAX_FILE_BYTES } from "@/lib/forms/types";
import type { StoredFile } from "@/lib/files/upload";
import { notifyHelpdesk } from "@/lib/helpdesk/email";
import {
  BODY_MAX,
  helpdeskFolder,
  MAX_TICKET_FILES,
  SUBJECT_MAX,
  type GoesTo,
  type HdPriority,
} from "@/lib/helpdesk/types";

// Changing the Helpdesk (docs/base-helpdesk.md). The database decides everything (public.helpdesk_* functions, SQL of
// 06/12/2026): these checks only give a clear message first. After a change the page reads again (refresh).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIORITY_KEYS: HdPriority[] = ["low", "normal", "high", "critical"];
const GOES_TO_KEYS: GoesTo[] = ["coordinator", "office", "nqsphere"];

async function me() {
  const user = await getCurrentUser();
  if (!user?.profile) return null;
  if (!hasAuth(user, AUTH.COMMUNICATION_HELPDESK) && !hasAuth(user, AUTH.PLATFORM_HELPDESK_SUPPORT)) return null;
  return user;
}

function cleanFiles(list: StoredFile[], folder: string | null): StoredFile[] | null {
  if (!Array.isArray(list)) return [];
  if (list.length > MAX_TICKET_FILES) return null;
  const out: StoredFile[] = [];
  for (const f of list) {
    if (!folder || typeof f?.path !== "string" || !f.path.startsWith(folder) || f.path.includes("..")) return null;
    out.push({
      path: f.path,
      name: String(f.name ?? "file").slice(0, 200),
      size: Math.max(0, Math.min(Number(f.size) || 0, MAX_FILE_BYTES)),
      type: String(f.type ?? "").slice(0, 100),
    });
  }
  return out;
}

const codeOf = (data: unknown) => (data as { code?: string } | null)?.code ?? "";

/** Who the ticket will go to, for the new ticket window ("Goes to: Anna Lee, your coordinator"). */
export async function goesToOf(typeId: string, forId: string | null): Promise<{ label: string; detail: string } | null> {
  const user = await me();
  if (!user || !UUID.test(typeId) || (forId !== null && !UUID.test(forId))) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_goes_to", { p_type: typeId, p_for: forId });
  if (error || !data) return null;
  const d = data as { label?: string | null; detail?: string | null };
  return { label: d.label ?? "", detail: d.detail ?? "" };
}

export type NewTicket = {
  typeId: string;
  subject: string;
  body: string;
  files: StoredFile[];
  blocking: boolean;
  /** A family, when the coordinator or the office writes it for them (after a call). */
  forId: string | null;
};

/** Opens a ticket; answers its address in ok (the screen goes there). */
export async function createTicket(input: NewTicket): Promise<ActionResult> {
  const user = await me();
  if (!user?.service || !hasAuth(user, AUTH.COMMUNICATION_HELPDESK)) return fail("You cannot open tickets.");
  if (!UUID.test(String(input.typeId))) return fail("Choose what it is about.");
  if (input.forId !== null && !UUID.test(String(input.forId))) return fail("Choose the family.");
  const subject = String(input.subject ?? "").trim();
  const body = String(input.body ?? "").trim();
  if (!subject) return fail("Write a subject.");
  if (subject.length > SUBJECT_MAX) return fail(`The subject is too long (at most ${SUBJECT_MAX}).`);
  if (!body) return fail("Write what you need.");
  if (body.length > BODY_MAX) return fail(`The text is too long (at most ${BODY_MAX}).`);
  const files = cleanFiles(input.files, helpdeskFolder(user.service.id));
  if (!files) return fail(`At most ${MAX_TICKET_FILES} files, uploaded here.`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_create", {
    p_type: input.typeId,
    p_subject: subject,
    p_body: body,
    p_files: files,
    p_blocking: Boolean(input.blocking) && input.forId === null,
    p_for: input.forId,
  });
  if (error) return fail(error.message);
  const d = data as { id: string; code: string; notify: unknown };
  // High or Critical: an email to who handles it (Normal and Low go to To do).
  await notifyHelpdesk(d.notify, `New urgent ticket ${d.code}`, `There is a new High priority ticket, ${d.code}, for you in the Helpdesk.`, `/helpdesk/${d.id}`);
  refresh();
  return ok(`/helpdesk/${d.code}`);
}

/** A reply, an internal note or (who asked) a message; with `resolve`, it is also marked as resolved. */
export async function postMessage(
  ticketId: string,
  kind: "message" | "note",
  body: string,
  files: StoredFile[],
  resolve: boolean,
): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(ticketId)) return fail("Ticket not found.");
  const text = String(body ?? "").trim();
  if (!text) return fail("Write the message first.");
  if (text.length > BODY_MAX) return fail(`The message is too long (at most ${BODY_MAX}).`);
  const clean = Array.isArray(files) && files.length ? cleanFiles(files, user.service ? helpdeskFolder(user.service.id) : null) : [];
  if (!clean) return fail(`At most ${MAX_TICKET_FILES} files, uploaded here.`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_post", {
    p_ticket: ticketId,
    p_kind: kind === "note" ? "note" : "message",
    p_body: text,
    p_files: clean,
    p_resolve: Boolean(resolve),
  });
  if (error) return fail(error.message);
  const d = data as { notify: unknown; resolved: boolean };
  await mailRequester(ticketId, d.notify, d.resolved);
  refresh();
  return ok(resolve ? "Sent and resolved." : kind === "note" ? "Note added." : "Sent.");
}

/** The email to who asked: a reply, or resolved. */
async function mailRequester(ticketId: string, notify: unknown, resolved: boolean) {
  if (!Array.isArray(notify) || !notify.length) return;
  const supabase = await createClient();
  const { data } = await supabase.rpc("helpdesk_ticket", { p_ticket: ticketId });
  const code = codeOf(data);
  if (!code) return;
  await notifyHelpdesk(
    notify,
    resolved ? `${code} is resolved` : `New reply on ${code}`,
    resolved
      ? `Your ticket ${code} has been marked as resolved. Tell us if it solved your question.`
      : `There is a reply to your ticket ${code} in the Helpdesk.`,
    `/helpdesk/${code}`,
  );
}

async function simple(fn: string, args: Record<string, unknown>, message: string): Promise<ActionResult> {
  const user = await me();
  if (!user) return fail("Not allowed.");
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) return fail(error.message);
  refresh();
  return ok(message);
}

export async function takeTicket(ticketId: string): Promise<ActionResult> {
  if (!UUID.test(ticketId)) return fail("Ticket not found.");
  return simple("helpdesk_take", { p_ticket: ticketId }, "It is yours now.");
}

export async function releaseTicket(ticketId: string): Promise<ActionResult> {
  if (!UUID.test(ticketId)) return fail("Ticket not found.");
  return simple("helpdesk_release", { p_ticket: ticketId }, "Released: anybody it reaches can take it.");
}

export async function assignTicket(ticketId: string, userId: string): Promise<ActionResult> {
  if (!UUID.test(ticketId) || !UUID.test(userId)) return fail("Ticket not found.");
  return simple("helpdesk_assign", { p_ticket: ticketId, p_user: userId }, "Passed on.");
}

export async function setPriority(ticketId: string, priority: HdPriority): Promise<ActionResult> {
  if (!UUID.test(ticketId) || !PRIORITY_KEYS.includes(priority)) return fail("Choose a priority.");
  return simple("helpdesk_set_priority", { p_ticket: ticketId, p_priority: priority }, "Priority changed.");
}

export async function setStatus(ticketId: string, status: "in_progress" | "waiting" | "resolved"): Promise<ActionResult> {
  const user = await me();
  if (!user || !UUID.test(ticketId) || !["in_progress", "waiting", "resolved"].includes(status)) return fail("Choose a status.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_set_status", { p_ticket: ticketId, p_status: status });
  if (error) return fail(error.message);
  await mailRequester(ticketId, (data as { notify?: unknown } | null)?.notify, true);
  refresh();
  return ok(status === "resolved" ? "Marked as resolved." : "Status changed.");
}

/** "Did this solve it?": yes closes it; no reopens it with her message. */
export async function answerResolved(ticketId: string, solved: boolean, body: string): Promise<ActionResult> {
  if (!UUID.test(ticketId)) return fail("Ticket not found.");
  const text = String(body ?? "").trim();
  if (!solved && !text) return fail("Tell us what is still missing.");
  return simple("helpdesk_answer", { p_ticket: ticketId, p_solved: Boolean(solved), p_body: text }, solved ? "Closed. Thank you." : "Sent: it is open again.");
}

/** She has opened the ticket (the blue dot and the Help number go). No refresh: the next page reads it. */
export async function markTicketSeen(ticketId: string): Promise<void> {
  if (!UUID.test(ticketId)) return;
  const supabase = await createClient();
  await supabase.rpc("helpdesk_seen", { p_ticket: ticketId });
}

export type TypeInput = { id: string | null; name: string; roleCodes: string[]; goesTo: GoesTo; archived: boolean };

export async function saveType(input: TypeInput): Promise<ActionResult> {
  const user = await me();
  if (!user || !hasAuth(user, AUTH.COMMUNICATION_HELPDESK_ALL)) return fail("You cannot change the ticket types.");
  if (input.id !== null && !UUID.test(String(input.id))) return fail("Type not found.");
  const name = String(input.name ?? "").trim();
  if (!name) return fail("Write a name.");
  if (!GOES_TO_KEYS.includes(input.goesTo)) return fail("Choose where it goes.");
  const roles = (Array.isArray(input.roleCodes) ? input.roleCodes : []).filter((r) => /^[A-Z][A-Z0-9_]{0,59}$/.test(r));
  if (!roles.length) return fail("Choose who can choose it.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("helpdesk_type_save", {
    p_id: input.id,
    p_name: name,
    p_roles: roles,
    p_goes_to: input.goesTo,
    p_archived: Boolean(input.archived),
  });
  if (error) return fail(error.message);
  refresh();
  return ok("Saved.");
}

export async function deleteType(id: string): Promise<ActionResult> {
  const user = await me();
  if (!user || !hasAuth(user, AUTH.COMMUNICATION_HELPDESK_ALL)) return fail("You cannot change the ticket types.");
  if (!UUID.test(id)) return fail("Type not found.");
  return simple("helpdesk_type_delete", { p_id: id }, "Deleted.");
}
