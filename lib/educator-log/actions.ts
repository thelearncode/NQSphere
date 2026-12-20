"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { emailConfigurationProblem, sendEmail } from "@/lib/email/resend";
import { emailLayout } from "@/lib/email/layout";
import { todayIn } from "@/lib/time-zones";
import type { StoredFile } from "@/lib/files/upload";
import { canUseEducatorLog } from "@/lib/educator-log/access";
import { readEducatorOptions } from "@/lib/educator-log/read";
import {
  BODY_MAX,
  isEvidence,
  logFolder,
  OUTCOME_MAX,
  PHOTOS_MAX,
  TITLE_MAX,
  WRITABLE,
  type EducatorOption,
  type Kind,
} from "@/lib/educator-log/types";

// Changing the educator log (docs/base-notas-educadora.md). Every write goes through a function of the database (SQL in
// the chat, public.el_*), which checks who may. These checks give a clear message and decide nothing alone.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const id = (v: unknown) => (typeof v === "string" && UUID.test(v) ? v : null);
const day = (v: unknown) => (typeof v === "string" && DAY.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) ? v : null);

function said(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "You can't do this.";
  if (error.code === "P0001") return error.message;
  return `Could not save: ${error.message}`;
}

async function writer(): Promise<(CurrentUser & { service: NonNullable<CurrentUser["service"]> }) | null> {
  const me = await getCurrentUser();
  return me?.service && canUseEducatorLog(me) ? { ...me, service: me.service } : null;
}

async function run(rpc: string, args: Record<string, unknown>, done: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);
  if (error) return fail(said(error));
  refresh();
  return ok(done);
}

/** Only files of this service's folder of the log are kept. */
const cleanPhotos = (serviceId: string, files: StoredFile[]) =>
  (files ?? [])
    .filter((f) => typeof f?.path === "string" && f.path.startsWith(logFolder(serviceId)) && !f.path.includes(".."))
    .slice(0, PHOTOS_MAX)
    .map((f) => ({ path: f.path, name: text(f.name, 200), size: Number(f.size) || 0, type: text(f.type, 100) }));

/** For the picker of the Log panel. */
export async function listEducators(): Promise<EducatorOption[]> {
  if (!(await writer())) return [];
  return readEducatorOptions();
}

// ---------- notes and contacts ----------

export type EntryInput = {
  educatorId: string;
  kind: Kind;
  title: string;
  body: string;
  /** YYYY-MM-DD: when it happened (a call yesterday). */
  happenedOn: string;
  confidential: boolean;
  /** A situation that stops mattering on a date ("she closes in June"). */
  untilOn: string;
};

/** A note, a situation, something to clarify, or a call, a meeting or something else that happened (written by hand). */
export async function saveEntry(input: EntryInput): Promise<ActionResult> {
  const me = await writer();
  if (!me || !id(input.educatorId)) return fail("You can't do this.");
  if (!WRITABLE.includes(input.kind)) return fail("Choose what you are writing.");
  const title = text(input.title, TITLE_MAX);
  if (!title) return fail(input.kind === "email" ? "Write the subject." : input.kind === "call" || input.kind === "meeting" ? "Write what was said or agreed." : "Write the note.");
  const when = day(input.happenedOn) ?? todayIn(timeZoneOf(me));
  const supabase = await createClient();
  const { error } = await supabase.rpc("el_entry_save", {
    p: {
      educator_id: input.educatorId,
      kind: input.kind,
      title,
      body: text(input.body, BODY_MAX),
      happened_on: when,
      confidential: Boolean(input.confidential),
      until_on: input.kind === "situation" ? day(input.untilOn) : null,
      // An email sent from the own mail: only a copy (the educator sees the ones sent from the app).
      email_status: input.kind === "email" ? "logged" : null,
    },
  });
  if (error) return fail(said(error));
  refresh();
  return ok("Saved in her Follow-up.");
}

/**
 * An email to the educator, sent from the app with the common look. The answer goes to the mailbox of who writes
 * (Reply-To). A copy stays in her Contacts, and she sees it in her profile. If it can't be sent, nothing is saved.
 */
export async function sendEmailToEducator(input: { educatorId: string; subject: string; message: string }): Promise<ActionResult> {
  const me = await writer();
  if (!me || !id(input.educatorId)) return fail("You can't do this.");
  const subject = text(input.subject, TITLE_MAX);
  const message = text(input.message, BODY_MAX);
  if (!subject) return fail("Write the subject.");
  if (!message) return fail("Write the message.");
  const problem = emailConfigurationProblem();
  if (problem) return fail(`The email was not sent. ${problem}`);

  const supabase = await createClient();
  // The address comes from the database, not from the screen: the educator must be one the person works with.
  const target = await supabase.rpc("el_educator_email", { p_educator: input.educatorId });
  if (target.error) return fail(said(target.error));
  const row = (target.data ?? [])[0] as { full_name: string; email: string } | undefined;
  if (!row?.email) return fail("She has no email address.");

  const sender = me.profile?.fullName ?? me.service.name;
  const first = row.full_name.trim().split(/\s+/)[0] || row.full_name;
  const { html, text: plain } = emailLayout({
    from: me.service.name,
    title: subject,
    paragraphs: [`Hi ${first},`, ...message.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean), sender],
    note: me.email ? `You can answer this email: it goes to ${sender}.` : undefined,
  });
  const result = await sendEmail({
    to: row.email,
    subject,
    text: plain,
    html,
    replyTo: me.email,
    idempotencyKey: `el-${me.id}-${input.educatorId}-${Math.floor(Date.now() / 60_000)}-${subject.length}-${message.length}`,
  });
  if (!result.ok) return fail(`The email was not sent: ${result.error}`);

  const saved = await supabase.rpc("el_entry_save", {
    p: {
      educator_id: input.educatorId,
      kind: "email",
      title: subject,
      body: message,
      happened_on: todayIn(timeZoneOf(me)),
      email_to: row.email,
      email_status: "sent",
    },
  });
  refresh();
  if (saved.error) return ok("The email was sent, but the copy could not be saved in her Contacts.");
  return ok("Email sent. A copy is in her Contacts.");
}

/** A typo or a wrong detail: what it said before stays in its history. Only who wrote it, or the Service Admin. */
export async function correctEntry(input: { id: string; title: string; body: string }): Promise<ActionResult> {
  if (!(await writer()) || !id(input.id)) return fail("You can't do this.");
  const title = text(input.title, TITLE_MAX);
  if (!title) return fail("Write the note.");
  return run("el_entry_correct", { p_id: input.id, p_title: title, p_body: text(input.body, BODY_MAX) }, "Corrected. What it said before is kept.");
}

/** To clarify: mark it clarified, with the outcome. Situation: it is no longer true (the outcome is optional). */
export async function resolveEntry(entryId: string, outcome: string): Promise<ActionResult> {
  if (!(await writer()) || !id(entryId)) return fail("You can't do this.");
  return run("el_entry_resolve", { p_id: entryId, p_outcome: text(outcome, OUTCOME_MAX) }, "Saved.");
}

/** Never deleted: the Service Admin archives it, with the reason. */
export async function archiveEntry(entryId: string, reason: string): Promise<ActionResult> {
  const me = await writer();
  if (!me || !hasAuth(me, AUTH.SERVICE_ALL_DATA) || !id(entryId)) return fail("You can't do this.");
  const why = text(reason, 500);
  if (!why) return fail("Write why.");
  return run("el_entry_archive", { p_id: entryId, p_reason: why }, "Archived. It is no longer in the list.");
}

// ---------- to dos for the educator ----------

export async function saveTask(input: {
  id?: string;
  educatorId: string;
  title: string;
  details: string;
  due: string;
  evidence: string;
}): Promise<ActionResult> {
  const me = await writer();
  if (!me) return fail("You can't do this.");
  const title = text(input.title, TITLE_MAX);
  if (!title) return fail("Write what she has to do.");
  if (!id(input.educatorId)) return fail("Choose the educator.");
  if (input.due && !day(input.due)) return fail("The date is not right.");
  if (!isEvidence(input.evidence)) return fail("Choose if a photo is needed.");
  return run(
    "el_task_save",
    {
      p_id: id(input.id),
      p: {
        educator_id: input.educatorId,
        title,
        details: text(input.details, 2000),
        due_on: day(input.due),
        evidence: input.evidence,
      },
    },
    "Sent to her To do.",
  );
}

/**
 * Who has the to do (the educator) or her coordinators mark it done, always with the outcome written. With "Photo
 * required" it needs at least one photo or file (the database checks both too). They are already in the bucket
 * (lib/files/upload.ts).
 */
export async function setTaskDone(taskId: string, done: boolean, photos: StoredFile[], comment: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !id(taskId)) return fail("You can't do this.");
  // Something is always written when a to do is closed (Irene, 20/12/2026).
  if (done && !text(comment, 1000)) return fail("Write the outcome: what was done?");
  return run(
    "el_task_done",
    { p_id: taskId, p_done: Boolean(done), p_photos: cleanPhotos(me.service.id, photos), p_comment: text(comment, 1000) },
    done ? "Done." : "Open again.",
  );
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  if (!(await writer()) || !id(taskId)) return fail("You can't do this.");
  return run("el_task_delete", { p_id: taskId }, "Deleted.");
}
