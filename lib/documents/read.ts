import "server-only";
import { seesLevelOf } from "@/lib/team/levels";
import { flagsOf } from "@/lib/documents/conditions";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { FILES_BUCKET, type FileAnswer } from "@/lib/forms/types";
import { NOT_IN_TEAM_ROLES } from "@/lib/people/types";
import type { Area, DocException, DocumentStatus, DocumentType, ExpiryMode, PendingDoc, PeriodUnit, TeamDocument } from "@/lib/documents/types";

// Reading Documents (docs/base-documentos.md). Everything with the person's session: RLS decides what each one sees
// (herself; who can check her documents; the list of her service and the NQSphere list).

const TYPE_COLUMNS =
  "id, service_id, base_id, name, help, roles, optional_roles, expiry, period_value, period_unit, ask_number, sort_order, archived_at";
const TRAINING_TYPE_COLUMNS = "area, course_id, accepts_certificate, ask_days_before";
// "Only asked if" (docs/base-documentos.md, 21/12/2026). Until its SQL is run there is no column: nothing is conditional.
const ONLY_IF_COLUMN = "only_if";

// Until the SQL of Training is run there is no "area" column: Documents keeps working without it, and Training is empty.
const NO_COLUMN = "42703";

/** Has the SQL of Training been run. */
export async function trainingReady(): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.from("document_types").select("area").limit(1);
  return !error;
}

type TypeRow = {
  id: string;
  service_id: string | null;
  base_id: string | null;
  name: string;
  help: string;
  roles: string[];
  optional_roles: string[];
  expiry: ExpiryMode;
  period_value: number | null;
  period_unit: PeriodUnit | null;
  ask_number: boolean;
  sort_order: number;
  archived_at: string | null;
  area?: Area;
  course_id?: string | null;
  accepts_certificate?: boolean;
  ask_days_before?: number;
  only_if?: string | null;
};

const toType = (r: TypeRow): DocumentType => ({
  id: r.id,
  area: r.area ?? "document",
  courseId: r.course_id ?? null,
  acceptsCertificate: r.accepts_certificate ?? true,
  askDaysBefore: r.ask_days_before ?? 30,
  serviceId: r.service_id,
  baseId: r.base_id,
  name: r.name,
  help: r.help,
  roles: r.roles,
  optionalRoles: r.optional_roles ?? [],
  onlyIf: r.only_if ?? null,
  expiry: r.expiry,
  periodValue: r.period_value,
  periodUnit: r.period_unit,
  askNumber: r.ask_number,
  sortOrder: r.sort_order,
  archived: r.archived_at !== null,
});

/** The list of a service (serviceId) or the NQSphere list (null), in its order. Archived ones only when asked. */
export async function readTypes(serviceId: string | null, withArchived = false, area: Area = "document"): Promise<DocumentType[]> {
  const supabase = await createClient();
  const read = (withArea: boolean, withOnlyIf = true) => {
    const columns = [TYPE_COLUMNS, withArea ? TRAINING_TYPE_COLUMNS : "", withOnlyIf ? ONLY_IF_COLUMN : ""].filter(Boolean).join(", ");
    let query = supabase.from("document_types").select(columns);
    query = serviceId ? query.eq("service_id", serviceId) : query.is("service_id", null);
    if (withArea) query = query.eq("area", area);
    if (!withArchived) query = query.is("archived_at", null);
    return query.order("sort_order").order("name");
  };
  let { data, error } = await read(true);
  // A column is missing: try without the newest one, then without Training's.
  if (error?.code === NO_COLUMN) ({ data, error } = await read(true, false));
  if (error?.code === NO_COLUMN) {
    if (area === "training") return [];
    ({ data, error } = await read(false, false));
  }
  if (error) throw new Error(`Could not read the list asked for: ${error.message}`);
  const types = (data as unknown as TypeRow[]).map(toType);
  const archived = types.filter((t) => t.archived).map((t) => t.id);
  if (archived.length) {
    // Which archived ones something still uses: those can't be deleted (public.document_types_in_use sees every
    // upload, not only the ones this person sees). If it can't be read, none can be deleted.
    const { data: used, error: usedError } = await supabase.rpc("document_types_in_use", { p_ids: archived });
    const inUse = new Set(usedError ? archived : ((used ?? []) as string[]));
    for (const t of types) if (t.archived) t.inUse = inUse.has(t.id);
  }
  return types;
}

/** The roles a document can be asked of: the roles of a service that are part of the team (not parents). */
export async function teamRoleOptions(): Promise<{ value: string; label: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("roles").select("code, name").eq("scope", "service").order("sort_order");
  if (error) throw new Error(`Could not read the roles: ${error.message}`);
  return data.filter((r) => !NOT_IN_TEAM_ROLES.includes(r.code)).map((r) => ({ value: r.code, label: r.name }));
}

const DOC_COLUMNS =
  "id, person_id, type_id, name, number, issued_on, expires_on, files, status, uploaded_by, uploaded_by_name, created_at, checked_by_name, checked_at, comment";
const TRAINING_DOC_COLUMNS = "area, provider";

type DocRow = {
  id: string;
  person_id: string;
  type_id: string | null;
  name: string | null;
  number: string | null;
  issued_on: string | null;
  expires_on: string | null;
  files: unknown;
  status: DocumentStatus;
  uploaded_by: string | null;
  uploaded_by_name: string;
  created_at: string;
  checked_by_name: string | null;
  checked_at: string | null;
  comment: string | null;
  area?: Area;
  provider?: string | null;
};

const toDoc = (r: DocRow): TeamDocument => ({
  id: r.id,
  area: r.area ?? "document",
  provider: r.provider ?? null,
  personId: r.person_id,
  typeId: r.type_id,
  name: r.name,
  number: r.number,
  issuedOn: r.issued_on,
  expiresOn: r.expires_on,
  files: Array.isArray(r.files) ? (r.files as FileAnswer[]) : [],
  status: r.status,
  uploadedBy: r.uploaded_by,
  uploadedByName: r.uploaded_by_name,
  createdAt: r.created_at,
  checkedByName: r.checked_by_name,
  checkedAt: r.checked_at,
  comment: r.comment,
});

/** Every upload of these people (that I can see). */
export async function readDocumentsOf(personIds: string[], area: Area = "document"): Promise<TeamDocument[]> {
  if (personIds.length === 0) return [];
  const supabase = await createClient();
  const read = (withArea: boolean) => {
    let query = supabase
      .from("team_documents")
      .select(withArea ? `${DOC_COLUMNS}, ${TRAINING_DOC_COLUMNS}` : DOC_COLUMNS)
      .in("person_id", personIds);
    if (withArea) query = query.eq("area", area);
    return query.order("created_at", { ascending: false });
  };
  let { data, error } = await read(true);
  if (error?.code === NO_COLUMN) {
    if (area === "training") return [];
    ({ data, error } = await read(false));
  }
  if (error) throw new Error(`Could not read the uploads: ${error.message}`);
  return (data as unknown as DocRow[]).map(toDoc);
}

/**
 * The details the bulk upload gave for documents whose file is still to come (table team_document_pending). Until the
 * SQL is run there is no table: Documents keeps working and there is nothing pending.
 */
export async function readPending(personIds: string[]): Promise<PendingDoc[]> {
  if (personIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_document_pending")
    .select("person_id, type_id, number, expires_on")
    .in("person_id", personIds);
  if (error) return [];
  return (data as { person_id: string; type_id: string; number: string | null; expires_on: string | null }[]).map((r) => ({
    personId: r.person_id,
    typeId: r.type_id,
    number: r.number,
    expiresOn: r.expires_on,
  }));
}

/** The exceptions of these people (one document asked or not asked of one person). */
export async function readExceptions(personIds: string[]): Promise<DocException[]> {
  if (personIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("document_exceptions")
    .select("type_id, person_id, kind, required, created_by_name, created_at")
    .in("person_id", personIds);
  if (error) throw new Error(`Could not read the exceptions: ${error.message}`);
  return data.map((r) => ({
    typeId: r.type_id as string,
    personId: r.person_id as string,
    kind: r.kind as DocException["kind"],
    required: r.required !== false,
    byName: (r.created_by_name as string) ?? "",
    createdAt: r.created_at as string,
  }));
}

/** Every upload waiting to be checked that I can see (RLS), the oldest first. */
export async function readWaiting(serviceId: string, area: Area = "document"): Promise<TeamDocument[]> {
  const supabase = await createClient();
  const read = (withArea: boolean) => {
    let query = supabase
      .from("team_documents")
      .select(withArea ? `${DOC_COLUMNS}, ${TRAINING_DOC_COLUMNS}` : DOC_COLUMNS)
      .eq("service_id", serviceId)
      .eq("status", "to_check");
    if (withArea) query = query.eq("area", area);
    return query.order("created_at");
  };
  let { data, error } = await read(true);
  if (error?.code === NO_COLUMN) {
    if (area === "training") return [];
    ({ data, error } = await read(false));
  }
  if (error) throw new Error(`Could not read what is to be checked: ${error.message}`);
  return (data as unknown as DocRow[]).map(toDoc);
}

/**
 * Links to see the files (1 hour). Only for documents already read with RLS: who can read the row can see its files.
 * The bucket has no read policy (lib/forms/read.ts, fileLinks).
 */
export async function documentLinks(docs: TeamDocument[]): Promise<Record<string, string>> {
  const paths = docs.flatMap((d) => d.files.map((f) => f.path)).filter((p): p is string => typeof p === "string");
  if (paths.length === 0) return {};
  const { data, error } = await createAdminClient().storage.from(FILES_BUCKET).createSignedUrls(paths, 3600);
  if (error || !data) return {};
  const links: Record<string, string> = {};
  for (const item of data) if (item.path && item.signedUrl) links[item.path] = item.signedUrl;
  return links;
}

export type TeamPerson = {
  id: string;
  name: string;
  roles: string[];
  roleNames: string[];
  relief: boolean;
  /** The conditions she meets (lib/documents/conditions.ts): her professional details answered Yes. */
  flags: string[];
};

type PersonRow = {
  id: string;
  full_name: string;
  user_roles: { role_code: string; roles: { name: string; sort_order: number } | null }[];
};

/**
 * The people whose documents I look after on the Documents screen: the whole team (not archived) with SERVICE.ALL_DATA;
 * otherwise the educators I coordinate (team_links). Relief comes from their professional details (team_profiles).
 */
export async function peopleICheck(me: CurrentUser): Promise<TeamPerson[]> {
  if (!me.service) return [];
  const supabase = await createClient();
  let ids: string[] | null = null;
  if (!hasAuth(me, AUTH.SERVICE_ALL_DATA)) {
    const links = await supabase.from("team_links").select("educator_id").eq("member_id", me.id).eq("kind", "coordinator");
    if (links.error) throw new Error(`Could not read your educators: ${links.error.message}`);
    ids = [...new Set(links.data.map((l) => l.educator_id as string))];
    if (ids.length === 0) return [];
  }
  const people = await readPeople(me.service.id, ids);
  // Only the Service Admin looks at people of her own level or above (lib/team/levels.ts). Herself: only the Service Admin.
  return people.filter((p) => seesLevelOf(me, p.roles) || (p.id === me.id && me.roleCodes.includes("SERVICE_ADMIN")));
}

/** People of the service (not archived), with their team roles and whether they are relief. ids null = all. */
export async function readPeople(serviceId: string, ids: string[] | null): Promise<TeamPerson[]> {
  const supabase = await createClient();
  let query = supabase
    .from("app_users")
    .select("id, full_name, user_roles(role_code, roles(name, sort_order))")
    .eq("service_id", serviceId)
    .neq("status", "archived");
  if (ids) query = query.in("id", ids);
  const [people, profiles] = await Promise.all([
    query.order("full_name"),
    (ids ? supabase.from("team_profiles").select("user_id, answers").in("user_id", ids) : supabase.from("team_profiles").select("user_id, answers")),
  ]);
  if (people.error) throw new Error(`Could not read the team: ${people.error.message}`);
  // Professional details I can't read (RLS) just count as "not relief".
  const relief = new Set(
    (profiles.data ?? [])
      .filter((p) => (p.answers as Record<string, unknown> | null)?.relief_only === "yes")
      .map((p) => p.user_id as string),
  );
  const flags = new Map((profiles.data ?? []).map((p) => [p.user_id as string, flagsOf(p.answers as Record<string, unknown> | null)]));
  return (people.data as unknown as PersonRow[])
    .map((p) => {
      const team = p.user_roles.filter((r) => !NOT_IN_TEAM_ROLES.includes(r.role_code));
      team.sort((a, b) => (a.roles?.sort_order ?? 0) - (b.roles?.sort_order ?? 0));
      return {
        id: p.id,
        name: p.full_name,
        roles: team.map((r) => r.role_code),
        roleNames: team.map((r) => r.roles?.name ?? r.role_code),
        relief: relief.has(p.id),
        flags: flags.get(p.id) ?? [],
      };
    })
    .filter((p) => p.roles.length > 0);
}
