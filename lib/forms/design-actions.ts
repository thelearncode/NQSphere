"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { checkDesign, readContent } from "@/lib/forms/content";
import { FORM_KINDS, formKind, type FormKind } from "@/lib/forms/kinds";
import type { FormContent } from "@/lib/forms/types";
import { DEFINITION_COLUMNS, mayEditDesign, type DefinitionRow } from "@/lib/forms/read";

// The life of a design (docs/base-formularios.md, "NQSphere: un solo motor de campos por servicio"):
//   1. Irene creates the base of a kind (it starts as the Standard design) and publishes it: every service uses it.
//   2. Irene duplicates it for a service ("Assigned"), adapts it and publishes it: from then on it is the service's.
//   3. The service (MASTER_DATA.FORMS) changes the draft of its copy and publishes it.
// Irene never touches a service copy once it is published. Publishing never changes the type of a question already
// published (its answers would stop making sense): checkDesign refuses it.

const NOT_ALLOWED = "You can't do this.";

async function editable(id: string): Promise<{ me: CurrentUser; row: DefinitionRow } | ActionResult> {
  const me = await getCurrentUser();
  if (!me) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { data } = await supabase.from("form_definitions").select(DEFINITION_COLUMNS).eq("id", id).maybeSingle();
  const row = data as DefinitionRow | null;
  if (!row) return fail("Form not found.");
  if (!mayEditDesign(me, row)) return fail(NOT_ALLOWED);
  return { me, row };
}

const problem = (message: string) =>
  /42501|row-level security/i.test(message) ? NOT_ALLOWED : `Could not save: ${message}`;

/**
 * "Who does what" of a plan (who fills each part, the order of the signatures, the months of the review, the title of the
 * quick guide) is changed only by Irene: it comes locked for the Service Admin (docs/base-medical-condition.md, 21/11/2026).
 * The screen locks it; this is the check.
 */
function whoDoesWhat(kind: FormKind, me: CurrentUser, row: DefinitionRow, next: FormContent): string | null {
  if (!kind.plan || hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE)) return null;
  const before = readContent(kind, row.draft ?? row.content ?? kind.seed);
  const who = (c: FormContent) => JSON.stringify(c.sections.map((x) => [x.key, x.who ?? ""]));
  if (JSON.stringify(before.plan) !== JSON.stringify(next.plan) || who(before) !== who(next)) {
    return "Who does what (the parts, the signatures and the review) is changed by the platform team only.";
  }
  return null;
}

/** Irene: the base of a kind, starting from the Standard design. */
export async function createBase(kindKey: string): Promise<ActionResult & { id?: string }> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE)) return fail(NOT_ALLOWED);
  const kind = formKind(kindKey);
  if (!kind) return fail("This kind of form does not exist.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("form_definitions")
    .insert({ kind: kind.key, service_id: null, draft: kind.seed })
    .select("id")
    .single();
  if (error) return fail(error.code === "23505" ? "This form already has a base." : problem(error.message));
  refresh();
  return { ok: "Base created.", id: data.id };
}

/** Irene: a copy for a service, from the base (what is published, else its draft, else the Standard design). */
export async function duplicateForService(kindKey: string, serviceId: string): Promise<ActionResult & { id?: string }> {
  const me = await getCurrentUser();
  if (!hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE)) return fail(NOT_ALLOWED);
  const kind = formKind(kindKey);
  if (!kind) return fail("This kind of form does not exist.");
  if (!serviceId) return fail("Choose the service.");
  const supabase = await createClient();
  const [service, base] = await Promise.all([
    supabase.from("services").select("id").eq("id", serviceId).maybeSingle(),
    supabase.from("form_definitions").select("content, draft").eq("kind", kind.key).is("service_id", null).maybeSingle(),
  ]);
  if (!service.data) return fail("That service is not available.");
  const from = base.data?.content ?? base.data?.draft ?? kind.seed;
  const { data, error } = await supabase
    .from("form_definitions")
    .insert({ kind: kind.key, service_id: serviceId, draft: readContent(kind, from) })
    .select("id")
    .single();
  if (error) return fail(error.code === "23505" ? "This service already has its copy of this form." : problem(error.message));
  refresh();
  return { ok: "Copy created for the service.", id: data.id };
}

/** Save the changes as a draft: checked, not used by anybody until published. */
export async function saveDraft(id: string, raw: unknown): Promise<ActionResult> {
  const found = await editable(id);
  if (!("row" in found)) return found;
  const { me, row } = found;
  const kind = formKind(row.kind);
  if (!kind) return fail("This kind of form does not exist.");
  const published = row.content === null ? null : readContent(kind, row.content);
  const checked = checkDesign(row.kind, raw, published);
  if (!checked.ok) return fail(checked.error);
  const locked = whoDoesWhat(kind, me, row, checked.content);
  if (locked) return fail(locked);
  const supabase = await createClient();
  const { error } = await supabase
    .from("form_definitions")
    .update({ draft: checked.content, updated_by: me.id })
    .eq("id", id);
  if (error) return fail(problem(error.message));
  refresh();
  return ok("Draft saved. Nobody sees it until you publish it.");
}

/** Publish the draft: from now on it is the form the service fills in. */
export async function publishDraft(id: string, raw: unknown): Promise<ActionResult> {
  const found = await editable(id);
  if (!("row" in found)) return found;
  const { me, row } = found;
  const kind = formKind(row.kind);
  if (!kind) return fail("This kind of form does not exist.");
  const published = row.content === null ? null : readContent(kind, row.content);
  const checked = checkDesign(row.kind, raw, published);
  if (!checked.ok) return fail(checked.error);
  const locked = whoDoesWhat(kind, me, row, checked.content);
  if (locked) return fail(locked);
  // The same design again: nothing to publish, so no new version (Irene, 06/12/2026). Both are read the same way.
  if (published && JSON.stringify(checked.content) === JSON.stringify(published)) {
    return fail("Nothing to publish: it is the same as what is published.");
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("form_definitions")
    .update({
      content: checked.content,
      draft: null,
      version: row.version + 1,
      published_at: new Date().toISOString(),
      published_by: me.id,
      updated_by: me.id,
    })
    .eq("id", id);
  if (error) return fail(problem(error.message));
  refresh();
  return ok(
    row.service_id && row.content === null
      ? "Published. The service uses it from now on, and its admin can change it."
      : "Published. It is used from now on.",
  );
}

/** Throw away the draft and go back to what is published. */
export async function discardDraft(id: string): Promise<ActionResult> {
  const found = await editable(id);
  if (!("row" in found)) return found;
  if (found.row.content === null) return fail("This form has never been published: there is nothing to go back to.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("form_definitions")
    .update({ draft: null, updated_by: found.me.id })
    .eq("id", id);
  if (error) return fail(problem(error.message));
  refresh();
  return ok("Draft discarded.");
}

/** Irene: delete a design never published (a base or a copy for a service). Published ones stay. */
export async function deleteUnpublished(id: string): Promise<ActionResult> {
  const found = await editable(id);
  if (!("row" in found)) return found;
  if (found.row.content !== null) return fail("A published form can't be deleted.");
  const supabase = await createClient();
  const { error } = await supabase.from("form_definitions").delete().eq("id", id);
  if (error) return fail(problem(error.message));
  refresh();
  return ok("Deleted.");
}

/**
 * Irene, 19/12/2026: "todos son templates míos como master, quiero que estén todos en estado publicado". Creates and
 * publishes the base of every kind that has none, from its Standard design (the same two steps as "Create the base" and
 * Publish, so the database checks the same). The kinds that already have a base are not touched. A published base is
 * from now on what the services use: what is added later to the Standard design in the code does not reach it.
 */
export async function publishAllBases(): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me || !hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE)) return fail(NOT_ALLOWED);
  const supabase = await createClient();
  const { data, error } = await supabase.from("form_definitions").select("kind").is("service_id", null);
  if (error) return fail(`Could not read the forms: ${error.message}`);
  const have = new Set((data ?? []).map((r) => r.kind as string));
  let done = 0;
  const failed: string[] = [];
  for (const kind of FORM_KINDS) {
    if (have.has(kind.key)) continue;
    const checked = checkDesign(kind.key, kind.seed, null);
    if (!checked.ok) {
      failed.push(`${kind.label} (${checked.error})`);
      continue;
    }
    const created = await supabase
      .from("form_definitions")
      .insert({ kind: kind.key, service_id: null, draft: kind.seed })
      .select("id")
      .single();
    if (created.error) {
      failed.push(`${kind.label} (${problem(created.error.message)})`);
      continue;
    }
    const published = await supabase
      .from("form_definitions")
      .update({
        content: checked.content,
        draft: null,
        version: 1,
        published_at: new Date().toISOString(),
        published_by: me.id,
        updated_by: me.id,
      })
      .eq("id", created.data.id);
    if (published.error) {
      // Not left half done: a base never published would show as a draft.
      await supabase.from("form_definitions").delete().eq("id", created.data.id);
      failed.push(`${kind.label} (${problem(published.error.message)})`);
      continue;
    }
    done += 1;
  }
  refresh();
  if (failed.length) return fail(`${done} published. Not published: ${failed.join("; ")}.`);
  return ok(done === 0 ? "Every form already has its base." : `${done} form${done === 1 ? "" : "s"} published.`);
}
