import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signPaths } from "@/lib/files/sign";
import {
  helpdeskFolder,
  type Candidate,
  type Family,
  type GoesTo,
  type HdAccess,
  type HdPriority,
  type HdStatus,
  type HdType,
  type RoleOption,
  type TicketMessage,
  type TicketRow,
  type TicketView,
} from "@/lib/helpdesk/types";

// Reading the Helpdesk (docs/base-helpdesk.md). Always with the person's session. The tables have no policy for
// anybody: only the functions of the SQL of 06/12/2026 read them (public.helpdesk_list, public.helpdesk_ticket…), and
// they decide what each person sees: who asked never sees internal notes, a family never sees the activity, an
// educator never sees a ticket of a family. Files are read with signed links (1 hour) made here, only for files of
// the ticket's service folder and only after the database has given the ticket.

/** The message when the SQL of Helpdesk has not been run yet in Supabase. */
export const HELPDESK_NOT_READY = "The Helpdesk is not ready yet: the SQL of Helpdesk has to be run in Supabase.";

/** A function or table that does not exist yet. */
const isMissing = (code: string | undefined) =>
  code === "PGRST202" || code === "PGRST205" || code === "42883" || code === "42P01";

export type Read<T> = { ok: true; data: T } | { ok: false; error: string };

function failed<T>(error: { code?: string; message: string }): Read<T> {
  return { ok: false, error: isMissing(error.code) ? HELPDESK_NOT_READY : error.message };
}

type ListRow = {
  ticket_id: string;
  code: string;
  service_name: string;
  subject: string;
  type_name: string;
  goes_to: GoesTo;
  goes_to_label: string;
  requester_name: string;
  requester_role: string;
  written_by_name: string | null;
  status: HdStatus;
  priority: HdPriority;
  assigned_to: string | null;
  assigned_name: string | null;
  last_at: string;
  created_at: string;
  access: HdAccess;
  to_handle: boolean;
  is_new: boolean;
};

/** Every ticket the person can see, most recent activity first. */
export async function readList(): Promise<Read<TicketRow[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_list");
  if (error) return failed(error);
  return {
    ok: true,
    data: ((data ?? []) as ListRow[]).map((r) => ({
      id: r.ticket_id,
      code: r.code,
      serviceName: r.service_name,
      subject: r.subject,
      typeName: r.type_name,
      goesTo: r.goes_to,
      goesToLabel: r.goes_to_label,
      requesterName: r.requester_name,
      requesterRole: r.requester_role,
      writtenByName: r.written_by_name,
      status: r.status,
      priority: r.priority,
      assignedTo: r.assigned_to,
      assignedName: r.assigned_name,
      lastAt: r.last_at,
      createdAt: r.created_at,
      access: r.access,
      toHandle: r.to_handle,
      isNew: r.is_new,
    })),
  };
}

type TypeRow = {
  type_id: string;
  name: string;
  role_codes: string[];
  goes_to: GoesTo;
  sort_order: number;
  archived: boolean;
  tickets: number;
  mine: boolean;
};

/** The ticket types of the service (every one; the screens choose what to show). */
export async function readTypes(): Promise<Read<HdType[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_types_list");
  if (error) return failed(error);
  return {
    ok: true,
    data: ((data ?? []) as TypeRow[]).map((t) => ({
      id: t.type_id,
      name: t.name,
      roleCodes: t.role_codes ?? [],
      goesTo: t.goes_to,
      archived: t.archived,
      tickets: t.tickets,
      mine: t.mine,
    })),
  };
}

/** The roles a type can be chosen by (only who changes the types reads them). */
export async function readRoles(): Promise<RoleOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_roles");
  if (error) return [];
  return ((data ?? []) as { code: string; name: string }[]).map((r) => ({ code: r.code, name: r.name }));
}

/** The families the person may open a ticket for (after a call); empty for most people. */
export async function readFamilies(): Promise<Family[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_families");
  if (error) return [];
  return ((data ?? []) as { user_id: string; full_name: string }[]).map((f) => ({ id: f.user_id, name: f.full_name }));
}

/** The ticket of an address: HD-0028 (in her service) or an id (NQSphere support). null: not found or not hers. */
export async function findTicket(ref: string): Promise<Read<string | null>> {
  if (!/^HD-\d{1,7}$/i.test(ref) && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref)) {
    return { ok: true, data: null };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_find", { p_ref: ref.toUpperCase().startsWith("HD-") ? ref.toUpperCase() : ref });
  if (error) return failed(error);
  return { ok: true, data: (data as string | null) ?? null };
}

type TicketJson = {
  id: string;
  code: string;
  service_id: string;
  service_name: string;
  subject: string;
  type_name: string;
  goes_to: GoesTo;
  receivers: string;
  requester_id: string | null;
  requester_name: string;
  requester_role: string;
  requester_is_parent: boolean;
  written_by_name: string | null;
  about_name: string | null;
  priority: HdPriority;
  status: HdStatus;
  assigned_to: string | null;
  assigned_name: string | null;
  resolved_at: string | null;
  created_at: string;
  access: HdAccess;
  messages: {
    id: string;
    kind: "message" | "note" | "event";
    author_id: string | null;
    author_name: string;
    author_role: string;
    body: string;
    files: { path: string; name: string; size: number; type: string }[];
    created_at: string;
  }[];
};

/** One ticket as the person may see it, with signed links for its files. null: she cannot see it. */
export async function readTicket(id: string): Promise<Read<TicketView | null>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_ticket", { p_ticket: id });
  if (error) return failed(error);
  const t = data as TicketJson | null;
  if (!t) return { ok: true, data: null };

  const links = await signPaths(
    helpdeskFolder(t.service_id),
    t.messages.flatMap((m) => (Array.isArray(m.files) ? m.files : []).map((f) => f.path)),
  );

  const messages: TicketMessage[] = t.messages.map((m) => ({
    id: m.id,
    kind: m.kind,
    authorId: m.author_id,
    authorName: m.author_name,
    authorRole: m.author_role,
    body: m.body,
    files: (Array.isArray(m.files) ? m.files : []).map((f) => ({ ...f, url: links[f.path] ?? null })),
    createdAt: m.created_at,
  }));

  return {
    ok: true,
    data: {
      id: t.id,
      code: t.code,
      serviceId: t.service_id,
      serviceName: t.service_name,
      subject: t.subject,
      typeName: t.type_name,
      goesTo: t.goes_to,
      receivers: t.receivers,
      requesterId: t.requester_id,
      requesterName: t.requester_name,
      requesterRole: t.requester_role,
      requesterIsParent: t.requester_is_parent,
      writtenByName: t.written_by_name,
      aboutName: t.about_name,
      priority: t.priority,
      status: t.status,
      assignedTo: t.assigned_to,
      assignedName: t.assigned_name,
      resolvedAt: t.resolved_at,
      createdAt: t.created_at,
      access: t.access,
      messages,
    },
  };
}

/** Who a ticket can be passed to (only who handles it reads them). */
export async function readCandidates(id: string): Promise<Candidate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("helpdesk_candidates", { p_ticket: id });
  if (error) return [];
  return ((data ?? []) as { user_id: string; full_name: string; role_name: string }[]).map((c) => ({
    id: c.user_id,
    name: c.full_name,
    role: c.role_name,
  }));
}
