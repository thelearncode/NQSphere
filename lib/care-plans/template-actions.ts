"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { planKind } from "@/lib/care-plans/kinds";
import { readTemplateRows, standardTemplates } from "@/lib/care-plans/template-admin";
import type { TemplateRows } from "@/lib/care-plans/templates";
import { splitRisk } from "@/lib/forms/risk-matrix";
import { createClient } from "@/lib/supabase/server";

// The life of a template (the same as the forms; docs/base-medical-condition.md, B):
//   1. Irene writes the base and publishes it. 2. She duplicates it for a service (the copy starts as a draft the service
//   does not see). 3. She adapts it and publishes it: it is the service's. 4. The Service Admin (MASTER_DATA.FORMS)
//   changes its own copy, creates new templates, publishes them and archives them. The database checks the same (RLS).

const NO = "You can't do this.";
const MAX_ROWS = 100;
const WHO = ["educator", "parent", "service", "educator_parent"];

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function manager(): Promise<{ me: CurrentUser; platform: boolean } | null> {
  const me = await getCurrentUser();
  if (!me) return null;
  if (hasAuth(me, AUTH.PLATFORM_FORMS_MANAGE)) return { me, platform: true };
  if (me.service && hasAuth(me, AUTH.MASTER_DATA_FORMS)) return { me, platform: false };
  return null;
}

const problem = (message: string) => (/42501|row-level security/i.test(message) ? NO : `Could not save: ${message}`);

const slug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30) || "template";

function checkRows(raw: unknown): { ok: true; rows: TemplateRows } | { ok: false; error: string } {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null) : []);
  const comm = list(r.comm)
    .map((x) => ({ who: text(x.who, 100), will: text(x.will, 2000) }))
    .filter((x) => x.who || x.will);
  const risks = list(r.risks)
    .map((x) => ({
      risk: text(x.risk, 1000),
      strategy: text(x.strategy, 3000),
      who: WHO.includes(x.who as string) ? (x.who as string) : "",
      // The starting level: a square of the matrix ("major.unlikely") or none.
      ...(splitRisk(x.level) ? { level: x.level as string } : {}),
    }))
    .filter((x) => x.risk || x.strategy);
  if (comm.length > MAX_ROWS || risks.length > MAX_ROWS) return { ok: false, error: `At most ${MAX_ROWS} rows in each table.` };
  return { ok: true, rows: { comm, risks } };
}

/** A new template of the service (or Irene's base): empty, a draft. */
export async function createTemplate(kindKey: string, name: string, description: string): Promise<ActionResult & { id?: string }> {
  const who = await manager();
  const kind = planKind(kindKey);
  const title = text(name, 80);
  if (!who || !kind?.templates) return fail(NO);
  if (title.length < 2) return fail("Write the name of the template.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_templates")
    .insert({
      service_id: who.platform ? null : who.me.service!.id,
      plan_kind: kind.key,
      key: `${slug(title)}_${Math.random().toString(36).slice(2, 6)}`,
      name: title,
      description: text(description, 300),
      draft: { comm: [], risks: [] },
    })
    .select("id")
    .single();
  if (error) return fail(problem(error.message));
  refresh();
  return { ok: "Template created.", id: data.id as string };
}

/**
 * Edit a template that is not the person's own yet: Irene's base from the ones of the code, a service's copy from the
 * base or the code. A draft is made first; nobody sees it until it is published.
 */
export async function startTemplate(kindKey: string, key: string): Promise<ActionResult & { id?: string }> {
  const who = await manager();
  const kind = planKind(kindKey);
  if (!who || !kind?.templates) return fail(NO);
  const serviceId = who.platform ? null : who.me.service!.id;
  const all = await readTemplateRows(kind.key);
  const own = all.find((r) => r.key === key && r.serviceId === serviceId);
  if (own) return { ok: "Opened.", id: own.id };
  const base = all.find((r) => r.key === key && r.serviceId === null);
  const code = standardTemplates(kind.key).find((t) => t.key === key);
  const from = base ? { name: base.name, description: base.description, rows: base.published ?? base.draft } : code ? { name: code.name, description: code.description, rows: { comm: code.comm, risks: code.risks } } : null;
  if (!from?.rows) return fail("This template does not exist.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_templates")
    .insert({ service_id: serviceId, plan_kind: kind.key, key, name: from.name, description: from.description, draft: from.rows })
    .select("id")
    .single();
  if (error) return fail(problem(error.message));
  refresh();
  return { ok: "A copy was made to change it.", id: data.id as string };
}

/** Irene: a copy of her base for a service. It starts as a draft: the service sees it when she publishes it. */
export async function duplicateTemplate(kindKey: string, key: string, serviceId: string): Promise<ActionResult & { id?: string }> {
  const who = await manager();
  const kind = planKind(kindKey);
  if (!who?.platform || !kind?.templates) return fail(NO);
  const all = await readTemplateRows(kind.key);
  const base = all.find((r) => r.key === key && r.serviceId === null);
  const code = standardTemplates(kind.key).find((t) => t.key === key);
  const from = base ? { name: base.name, description: base.description, rows: base.published ?? base.draft } : code ? { name: code.name, description: code.description, rows: { comm: code.comm, risks: code.risks } } : null;
  if (!from?.rows) return fail("This template does not exist.");
  if (all.some((r) => r.key === key && r.serviceId === serviceId)) return fail("This service already has its copy.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("care_templates")
    .insert({ service_id: serviceId, plan_kind: kind.key, key, name: from.name, description: from.description, draft: from.rows })
    .select("id")
    .single();
  if (error) return fail(problem(error.message));
  refresh();
  return { ok: "Copy created for the service.", id: data.id as string };
}

/** Saves the draft; with `publish`, it is also what the service (or everybody, for the base) uses from now on. */
export async function saveTemplate(
  id: string,
  input: { name: string; description: string; comm: unknown; risks: unknown },
  publish: boolean,
): Promise<ActionResult> {
  const who = await manager();
  if (!who) return fail(NO);
  const name = text(input.name, 80);
  if (name.length < 2) return fail("Write the name of the template.");
  const rows = checkRows({ comm: input.comm, risks: input.risks });
  if (!rows.ok) return fail(rows.error);
  const supabase = await createClient();
  const { data: row, error: readError } = await supabase.from("care_templates").select("id, version").eq("id", id).maybeSingle();
  if (readError || !row) return fail("This template does not exist.");
  const change: Record<string, unknown> = { name, description: text(input.description, 300), updated_at: new Date().toISOString() };
  if (publish) {
    Object.assign(change, { content: rows.rows, draft: null, version: (row.version as number) + 1, published_at: new Date().toISOString(), status: "active" });
  } else {
    change.draft = rows.rows;
  }
  const { error } = await supabase.from("care_templates").update(change).eq("id", id);
  if (error) return fail(problem(error.message));
  refresh();
  return ok(publish ? "Published. It is offered when somebody creates a plan." : "Draft saved. Nobody sees it until you publish it.");
}

/** Archive hides a template from the list of New plan; the plans already made do not change. Of a base or code template: a service's own archived copy. */
export async function archiveTemplate(kindKey: string, key: string, archive: boolean): Promise<ActionResult> {
  const who = await manager();
  const kind = planKind(kindKey);
  if (!who || !kind?.templates) return fail(NO);
  const serviceId = who.platform ? null : who.me.service!.id;
  const supabase = await createClient();
  const all = await readTemplateRows(kind.key);
  const own = all.find((r) => r.key === key && r.serviceId === serviceId);
  if (own) {
    const { error } = await supabase.from("care_templates").update({ status: archive ? "archived" : "active" }).eq("id", own.id);
    if (error) return fail(problem(error.message));
  } else if (archive) {
    const base = all.find((r) => r.key === key && r.serviceId === null);
    const code = standardTemplates(kind.key).find((t) => t.key === key);
    const name = base?.name ?? code?.name;
    if (!name) return fail("This template does not exist.");
    // Archived copy with nothing published: it only hides the key for this service.
    const { error } = await supabase
      .from("care_templates")
      .insert({ service_id: serviceId, plan_kind: kind.key, key, name, description: base?.description ?? code?.description ?? "", content: { comm: [], risks: [] }, status: "archived", version: 1, published_at: new Date().toISOString() });
    if (error) return fail(problem(error.message));
  }
  refresh();
  return ok(archive ? "Archived." : "Restored.");
}

/** Irene: a draft that was never published is deleted. */
export async function deleteTemplateDraft(id: string): Promise<ActionResult> {
  const who = await manager();
  if (!who) return fail(NO);
  const supabase = await createClient();
  const { data } = await supabase.from("care_templates").select("content").eq("id", id).maybeSingle();
  if (!data) return fail("This template does not exist.");
  if (data.content !== null) return fail("A published template can't be deleted: archive it.");
  const { error } = await supabase.from("care_templates").delete().eq("id", id);
  if (error) return fail(problem(error.message));
  refresh();
  return ok("Deleted.");
}
