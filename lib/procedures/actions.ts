"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth, timeZoneOf } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { AREA_MAX, cleanContent, NOTE_MAX, TITLE_MAX, type Content, type ProcedurePaper } from "@/lib/procedures/types";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { readOverview } from "@/lib/procedures/overview";
import { paperOf } from "@/lib/procedures/paper";
import { readServiceRoles } from "@/lib/procedures/read";

// Changing Procedures (docs/base-procedimientos.md). Every write goes through a function of the database (SQL in the
// chat), which checks who may: GOVERNANCE.PROCEDURES.MANAGE in their own service, or NQSphere
// (PLATFORM.SERVICES.MANAGE) in any, giving `serviceId`. These checks give a clear message and decide nothing alone.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `serviceId`: only NQSphere gives it, working on another service. */
async function manages(serviceId?: string) {
  const me = await getCurrentUser();
  if (serviceId) return UUID.test(serviceId) && hasAuth(me, AUTH.PLATFORM_SERVICES_MANAGE);
  return Boolean(me?.service && hasAuth(me, AUTH.GOVERNANCE_PROCEDURES_MANAGE));
}

/** The service of the functions of the database; left out, the person's own. */
const of = (serviceId?: string) => (serviceId ? { p_service: serviceId } : {});

function said(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "You can't do this.";
  if (error.code === "P0001") return error.message;
  return `Could not save: ${error.message}`;
}

export type ProcedureInput = {
  /** Only from the platform: the service the procedure is of. */
  serviceId?: string;
  /** null while the database has no row for it. */
  id: string | null;
  appKey: string | null;
  title: string;
  area: string;
  content: Content;
  roles: string[];
};

function checked(input: ProcedureInput) {
  const title = String(input.title ?? "").trim();
  if (!title) return { error: "Write the name of the procedure." };
  if (title.length > TITLE_MAX) return { error: `The name is too long (at most ${TITLE_MAX}).` };
  if (input.id && !UUID.test(input.id)) return { error: "Procedure not found." };
  return {
    args: {
      p_id: input.id,
      p_app_key: input.appKey ? String(input.appKey).slice(0, 60) : null,
      p_title: title,
      p_area: String(input.area ?? "").trim().slice(0, AREA_MAX),
      p_content: cleanContent(input.content),
      p_roles: (input.roles ?? []).map(String),
      ...of(input.serviceId),
    },
  };
}

/** Keeps what is written without showing it to the team. */
export async function saveProcedure(input: ProcedureInput): Promise<{ id: string } | { error: string }> {
  if (!(await manages(input.serviceId))) return { error: "You can't do this." };
  const c = checked(input);
  if (!c.args) return { error: c.error };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("procedure_save", c.args);
  if (error) return { error: said(error) };
  refresh();
  return { id: data as string };
}

export async function publishProcedure(
  input: ProcedureInput & { note: string; reviewDate: string },
): Promise<{ id: string } | { error: string }> {
  if (!(await manages(input.serviceId))) return { error: "You can't do this." };
  const c = checked(input);
  if (!c.args) return { error: c.error };
  if (!c.args.p_content.steps.some((s) => !s.hidden)) {
    return { error: "Write at least one step." };
  }
  // A procedure the service wrote does not update by itself: it has a review date.
  if (!input.appKey && !DATE.test(input.reviewDate)) return { error: "Choose the next review." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("procedure_publish", {
    ...c.args,
    p_note: String(input.note ?? "").trim().slice(0, NOTE_MAX),
    p_review: DATE.test(input.reviewDate) ? input.reviewDate : null,
  });
  if (error) return { error: said(error) };
  refresh();
  return { id: data as string };
}

async function run(rpc: string, args: Record<string, unknown>, done: string, serviceId?: string): Promise<ActionResult> {
  if (!(await manages(serviceId))) return fail("You can't do this.");
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, args);
  if (error) return fail(said(error));
  refresh();
  return ok(done);
}

/** Who sees it. It changes at once and makes no new version. */
export async function setProcedureRoles(input: Omit<ProcedureInput, "content">): Promise<ActionResult> {
  const c = checked({ ...input, content: { intro: "", steps: [] } });
  if (!c.args) return fail(c.error);
  const { p_content, ...args } = c.args;
  void p_content;
  return run("procedure_set_roles", args, "Saved.", input.serviceId);
}

export async function discardProcedureDraft(id: string, serviceId?: string): Promise<ActionResult> {
  if (!UUID.test(id)) return fail("Procedure not found.");
  return run("procedure_discard_draft", { p_id: id }, "Draft discarded.", serviceId);
}

export async function setProcedureArchived(id: string, archived: boolean): Promise<ActionResult> {
  if (!UUID.test(id)) return fail("Procedure not found.");
  return run(
    "procedure_set_archived",
    { p_id: id, p_archived: archived },
    archived ? "Archived: nobody but who manages sees it." : "Restored.",
  );
}

/**
 * Every procedure the person can read, published and not archived, to print them together (Irene, 10/12/2026). The
 * database decides what each one sees, as on the list.
 */
export async function proceduresToPrint(
  serviceId?: string,
  area?: string,
): Promise<{ serviceName: string; asAt: string; papers: ProcedurePaper[] } | { error: string }> {
  const me = await getCurrentUser();
  const platform = Boolean(serviceId);
  const allowed = serviceId
    ? UUID.test(serviceId) && hasAuth(me, AUTH.PLATFORM_SERVICES_MANAGE)
    : Boolean(me?.service) && hasAuth(me, AUTH.GOVERNANCE_PROCEDURES);
  if (!me || !allowed) return { error: "You can't do this." };
  const supabase = await createClient();
  const other = serviceId ? (await supabase.from("services").select("name, time_zone").eq("id", serviceId).maybeSingle()).data : null;
  if (serviceId && !other) return { error: "Service not found." };
  const service = other ? { id: serviceId!, name: other.name as string, timeZone: other.time_zone as string } : me.service!;
  const write = (d: string) => formatDate(d, me.profile?.dateFormat ?? "dd/mm/yyyy", service.timeZone ?? timeZoneOf(me));
  const [procedures, roleOptions] = await Promise.all([
    readOverview(service.id, platform || hasAuth(me, AUTH.GOVERNANCE_PROCEDURES_MANAGE), platform),
    readServiceRoles(),
  ]);
  const ctx = { serviceName: service.name, roleOptions, write };
  const papers = procedures.flatMap((p) =>
    p.published && !p.row?.archived && (!area || p.area === area) ? [paperOf(p, p.published, ctx)] : [],
  );
  if (!papers.length) return { error: area ? `Nothing is published in ${area}.` : "Nothing is published yet." };
  return { serviceName: service.name, asAt: write(todayIn(service.timeZone)), papers };
}
