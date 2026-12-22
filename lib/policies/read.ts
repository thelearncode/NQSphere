import "server-only";
import { createClient } from "@/lib/supabase/server";
import { cleanParts, byNumber, standingOf, type Note, type Part, type Policy, type PolicyKind, type Section, type Version } from "@/lib/policies/types";

// Reading Policies (docs/base-policies.md). Everything with the person's session: RLS decides what each one sees (who
// reads: what is published and not archived; who manages the service, or NQSphere preparing it: everything).

const POLICY_COLUMNS = "id, service_id, kind, number, title, next_review, sort_order, archived_at";
const VERSION_COLUMNS =
  "id, policy_id, kind, version, number, title, effective_date, change_note, ask_team, tell_families, published_at, created_by_name, created_at";

type PolicyRow = {
  id: string;
  service_id: string;
  kind: PolicyKind;
  number: string;
  title: string;
  next_review: string | null;
  sort_order: number;
  archived_at: string | null;
};

type VersionRow = {
  id: string;
  policy_id: string;
  kind: "publish" | "review";
  version: number | null;
  number: string;
  title: string;
  effective_date: string | null;
  change_note: string;
  ask_team: boolean;
  tell_families: boolean;
  published_at: string | null;
  created_by_name: string;
  created_at: string;
};

const toPolicy = (r: PolicyRow): Policy => ({
  id: r.id,
  serviceId: r.service_id,
  kind: r.kind,
  number: r.number,
  title: r.title,
  nextReview: r.next_review,
  sortOrder: r.sort_order,
  archived: r.archived_at !== null,
});

const toVersion = (r: VersionRow): Version => ({
  id: r.id,
  policyId: r.policy_id,
  kind: r.kind,
  version: r.version,
  number: r.number,
  title: r.title,
  effectiveDate: r.effective_date,
  changeNote: r.change_note,
  askTeam: r.ask_team,
  tellFamilies: r.tell_families,
  publishedAt: r.published_at,
  createdByName: r.created_by_name,
  createdAt: r.created_at,
});

export async function readSections(serviceId: string): Promise<Section[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("policy_sections")
    .select("id, title, sort_order")
    .eq("service_id", serviceId)
    .is("archived_at", null)
    .order("sort_order");
  if (error) throw new Error(`Could not read the sections of the policies: ${error.message}`);
  return data.map((s) => ({ id: s.id, title: s.title, sortOrder: s.sort_order }));
}

/** What a service already has, for the card in Platform > Services (Irene, 18/12/2026): counts, without the text. */
export type PolicySummary = { policies: number; openings: number; sections: number; updatedAt: string | null };

export async function readPolicySummary(serviceId: string): Promise<PolicySummary> {
  const supabase = await createClient();
  const [policies, sections, last] = await Promise.all([
    supabase.from("policies").select("kind").eq("service_id", serviceId).is("archived_at", null).limit(5000),
    supabase.from("policy_sections").select("id", { count: "exact", head: true }).eq("service_id", serviceId).is("archived_at", null),
    supabase.from("policy_versions").select("created_at").eq("service_id", serviceId).order("created_at", { ascending: false }).limit(1),
  ]);
  if (policies.error) throw new Error(`Could not read the policies: ${policies.error.message}`);
  if (sections.error) throw new Error(`Could not read the sections of the policies: ${sections.error.message}`);
  if (last.error) throw new Error(`Could not read the versions of the policies: ${last.error.message}`);
  return {
    policies: policies.data.filter((p) => p.kind === "policy").length,
    openings: policies.data.filter((p) => p.kind === "opening").length,
    sections: sections.count ?? 0,
    updatedAt: (last.data[0]?.created_at as string | undefined) ?? null,
  };
}

export type PolicyWithVersions = Policy & { versions: Version[] };

/** The policies (or opening pages) of a service with their versions, without the text. */
export async function readPolicies(serviceId: string, kind: PolicyKind): Promise<PolicyWithVersions[]> {
  const supabase = await createClient();
  const [policies, versions] = await Promise.all([
    supabase.from("policies").select(POLICY_COLUMNS).eq("service_id", serviceId).eq("kind", kind),
    supabase.from("policy_versions").select(VERSION_COLUMNS).eq("service_id", serviceId).limit(5000),
  ]);
  if (policies.error) throw new Error(`Could not read the policies: ${policies.error.message}`);
  if (versions.error) throw new Error(`Could not read the versions of the policies: ${versions.error.message}`);
  const by = new Map<string, Version[]>();
  for (const v of (versions.data as VersionRow[]).map(toVersion)) {
    const list = by.get(v.policyId) ?? [];
    list.push(v);
    by.set(v.policyId, list);
  }
  const list = (policies.data as PolicyRow[]).map((r) => ({ ...toPolicy(r), versions: by.get(r.id) ?? [] }));
  return list.sort(kind === "opening" ? (a, b) => a.sortOrder - b.sortOrder : byNumber);
}

export async function readPolicy(policyId: string): Promise<PolicyWithVersions | null> {
  const supabase = await createClient();
  const [policy, versions] = await Promise.all([
    supabase.from("policies").select(POLICY_COLUMNS).eq("id", policyId).maybeSingle(),
    supabase.from("policy_versions").select(VERSION_COLUMNS).eq("policy_id", policyId).order("created_at", { ascending: false }),
  ]);
  if (policy.error) throw new Error(`Could not read the policy: ${policy.error.message}`);
  if (versions.error) throw new Error(`Could not read the versions: ${versions.error.message}`);
  if (!policy.data) return null;
  return { ...toPolicy(policy.data as PolicyRow), versions: (versions.data as VersionRow[]).map(toVersion) };
}

/** The text of some versions (version id -> parts). */
export async function readParts(versionIds: string[]): Promise<Map<string, Part[]>> {
  const out = new Map<string, Part[]>();
  if (!versionIds.length) return out;
  const supabase = await createClient();
  for (let i = 0; i < versionIds.length; i += 100) {
    const { data, error } = await supabase.from("policy_versions").select("id, parts").in("id", versionIds.slice(i, i + 100));
    if (error) throw new Error(`Could not read the text of the policies: ${error.message}`);
    for (const row of data) out.set(row.id, cleanParts(row.parts));
  }
  return out;
}

export async function readNotes(filter: { policyId: string } | { serviceId: string }): Promise<Note[]> {
  const supabase = await createClient();
  let query = supabase
    .from("policy_notes")
    .select("id, policy_id, note, status, created_by, created_by_name, created_at, resolved_version")
    .order("created_at");
  query = "policyId" in filter ? query.eq("policy_id", filter.policyId) : query.eq("service_id", filter.serviceId).eq("status", "pending");
  const { data, error } = await query;
  if (error) throw new Error(`Could not read the notes: ${error.message}`);
  return data.map((n) => ({
    id: n.id,
    policyId: n.policy_id,
    note: n.note,
    status: n.status,
    createdBy: n.created_by,
    createdByName: n.created_by_name,
    createdAt: n.created_at,
    resolvedVersion: n.resolved_version,
  }));
}

export type PendingRead = {
  policyId: string;
  versionId: string;
  number: string;
  title: string;
  effectiveDate: string;
  publishedAt: string;
};

/** What the person has been asked to read and has not confirmed (public.policy_pending_reads). */
export async function readPendingReads(): Promise<PendingRead[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("policy_pending_reads");
  if (error) throw new Error(`Could not read what is waiting to be read: ${error.message}`);
  type Row = { policy_id: string; version_id: string; number: string; title: string; effective_date: string; published_at: string };
  return ((data ?? []) as Row[]).map((r) => ({
    policyId: r.policy_id,
    versionId: r.version_id,
    number: r.number,
    title: r.title,
    effectiveDate: r.effective_date,
    publishedAt: r.published_at,
  }));
}

/**
 * What a PERSON still has to read (public.policy_pending_reads_of), for her coordinator: the To do of an educator in her
 * file (Irene, 21/12/2026). `team`: she is asked as team (she has GOVERNANCE.POLICIES.SUGGEST), not as families.
 */
export async function readPendingReadsOf(personId: string, team: boolean): Promise<PendingRead[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("policy_pending_reads_of", { p_person: personId, p_team: team });
  if (error) throw new Error(`Could not read what is waiting to be read: ${error.message}`);
  type Row = { policy_id: string; version_id: string; number: string; title: string; effective_date: string; published_at: string };
  return ((data ?? []) as Row[]).map((r) => ({
    policyId: r.policy_id,
    versionId: r.version_id,
    number: r.number,
    title: r.title,
    effectiveDate: r.effective_date,
    publishedAt: r.published_at,
  }));
}

export type Reader = { personId: string; name: string; readAt: string | null };

/** The team and who of them has confirmed the last version (only for who manages). */
export async function readReaders(policyId: string): Promise<Reader[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("policy_readers", { p_policy: policyId });
  if (error) throw new Error(`Could not read who has read it: ${error.message}`);
  type Row = { person_id: string; name: string; read_at: string | null };
  return ((data ?? []) as Row[]).map((r) => ({ personId: r.person_id, name: r.name, readAt: r.read_at }));
}

/** Policies with a published version in force or waiting, for pickers (courses) and the print of the manual. */
export async function readPublished(serviceId: string, today: string) {
  const [openings, policies] = await Promise.all([readPolicies(serviceId, "opening"), readPolicies(serviceId, "policy")]);
  const inForce = (list: PolicyWithVersions[]) =>
    list.flatMap((p) => {
      const { inForce: v } = standingOf(p.versions, today);
      return v && !p.archived ? [{ policy: p, version: v }] : [];
    });
  return { openings: inForce(openings), policies: inForce(policies).sort((a, b) => byNumber(a.version, b.version)) };
}
