import "server-only";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { signPaths } from "@/lib/files/sign";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { readRecord, type RecordView } from "@/lib/forms/records";
import type { ChildLogRow } from "@/lib/children/history";
import {
  childStatus,
  TICKS,
  type ChildNeed,
  type CareRow,
  type ChildAccess,
  type ChildLink,
  type ChildStatus,
  type Relationship,
} from "@/lib/children/types";

// Reading children and their adults (docs/base-ninos-padres.md). Everything is read with the session of the person:
// the database decides who sees what (public.child_access, public.contact_access). Names of educators and whether an
// adult is in the app come from database functions, because not everybody can read the people of the service.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether an adult is in the app: no login, invited (not accepted yet) or in. */
export type AppLogin = { state: "none" } | { state: "invited"; since: string } | { state: "in"; since: string };

type ChildRow = {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  created_at: string;
  leaving_last_day: string | null;
  leaving_reason: string | null;
  leaving_status: "waiting" | "approved" | "changes_requested" | "rejected" | null;
  leaving_comment: string | null;
  archived_at?: string | null;
};

type CareFnRow = {
  id: string;
  child_id: string;
  educator_id: string;
  educator_name: string;
  days: string[];
  start_time: string | null;
  end_time: string | null;
  starts_on: string;
  ends_on: string | null;
};

type LinkRow = {
  child_id: string;
  contact_id: string;
  relationship: Relationship;
  relationship_other: string | null;
  lives_with: boolean;
  parent_guardian: boolean;
  emergency_contact: boolean;
  can_collect: boolean;
  medical_treatment: boolean;
  medication: boolean;
  outings: boolean;
  must_not_collect: boolean;
  must_not_collect_note: string | null;
};

const LINK_COLUMNS =
  "child_id, contact_id, relationship, relationship_other, lives_with, parent_guardian, emergency_contact, can_collect, medical_treatment, medication, outings, must_not_collect, must_not_collect_note";

/**
 * The adults who see nothing of a child in the app (a court order; Irene, 16/12/2026: "sí, hazlo"), as
 * "contactId:childId". Read on its own so that, before the database update, there is simply nobody.
 */
export async function readHidden(): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("child_contacts").select("child_id, contact_id").eq("sees_child", false);
  return new Set(((data ?? []) as { child_id: string; contact_id: string }[]).map((r) => `${r.contact_id}:${r.child_id}`));
}

const toLink = (r: LinkRow, hidden: Set<string>): ChildLink => ({
  seesChild: !hidden.has(`${r.contact_id}:${r.child_id}`),
  relationship: r.relationship,
  relationshipOther: r.relationship_other,
  livesWith: r.lives_with,
  mustNotCollect: r.must_not_collect,
  mustNotCollectNote: r.must_not_collect_note,
  ...(Object.fromEntries(TICKS.map((t) => [t.key, r[t.key]])) as Record<(typeof TICKS)[number]["key"], boolean>),
});

const toCare = (r: CareFnRow): CareRow => ({
  id: r.id,
  educatorId: r.educator_id,
  educatorName: r.educator_name,
  days: r.days,
  startTime: r.start_time ? r.start_time.slice(0, 5) : null,
  endTime: r.end_time ? r.end_time.slice(0, 5) : null,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
});

export const todayOf = (me: CurrentUser) => todayIn(timeZoneOf(me));

async function accessOf(ids: string[]): Promise<Map<string, ChildAccess>> {
  if (ids.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("children_access", { p_children: ids });
  if (error) throw new Error(`Could not check the access: ${error.message}`);
  return new Map(
    ((data ?? []) as { child_id: string; access: ChildAccess | null }[])
      .filter((r) => r.access)
      .map((r) => [r.child_id, r.access as ChildAccess]),
  );
}

/** The documents each child needs now (table child_needs; the open rows). */
export async function needsOf(ids: string[]): Promise<Map<string, ChildNeed[]>> {
  const out = new Map<string, ChildNeed[]>();
  if (ids.length === 0) return out;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("child_needs")
    .select("child_id, need, created_at")
    .in("child_id", ids)
    .is("ended_at", null)
    .order("created_at");
  if (error) throw new Error(`Could not read the documents the children need: ${error.message}`);
  for (const r of data as { child_id: string; need: ChildNeed["need"]; created_at: string }[]) {
    const list = out.get(r.child_id) ?? [];
    list.push({ need: r.need, since: r.created_at.slice(0, 10) });
    out.set(r.child_id, list);
  }
  return out;
}

/** The history of a child: the rows of public.record_log, the newest first (only edit and view can read them). */
export async function historyOf(childId: string): Promise<ChildLogRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("record_log")
    .select("id, at, by_name, table_name, operation, label, old_row, new_row")
    .eq("scope", "child")
    .eq("record_id", childId)
    .order("at", { ascending: false })
    .order("id", { ascending: false })
    .limit(300);
  if (error) throw new Error(`Could not read the history: ${error.message}`);
  type Row = {
    id: number;
    at: string;
    by_name: string | null;
    table_name: string;
    operation: ChildLogRow["operation"];
    label: string | null;
    old_row: Record<string, unknown> | null;
    new_row: Record<string, unknown> | null;
  };
  return (data as Row[]).map((r) => ({
    id: r.id,
    at: r.at,
    byName: r.by_name,
    table: r.table_name,
    operation: r.operation,
    label: r.label,
    oldRow: r.old_row,
    newRow: r.new_row,
  }));
}

export async function careOf(ids: string[]): Promise<Map<string, CareRow[]>> {
  const out = new Map<string, CareRow[]>();
  if (ids.length === 0) return out;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("children_care", { p_children: ids });
  if (error) throw new Error(`Could not read Cared for by: ${error.message}`);
  for (const r of (data ?? []) as CareFnRow[]) {
    const list = out.get(r.child_id) ?? [];
    list.push(toCare(r));
    out.set(r.child_id, list);
  }
  return out;
}

async function loginsOf(contactIds: string[]): Promise<Map<string, AppLogin>> {
  if (contactIds.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("contacts_login", { p_contacts: contactIds });
  if (error) throw new Error(`Could not read who is in the app: ${error.message}`);
  type Row = { contact_id: string; status: string; invited_at: string | null; created_at: string };
  return new Map(
    ((data ?? []) as Row[]).map((r) => [
      r.contact_id,
      r.status === "invited"
        ? { state: "invited" as const, since: r.invited_at ?? r.created_at }
        : { state: "in" as const, since: r.created_at },
    ]),
  );
}

const loginOf = (map: Map<string, AppLogin>, id: string): AppLogin => map.get(id) ?? { state: "none" };

// ---------------------------------------------------------------- The list of children

export type ChildListRow = {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  access: ChildAccess;
  care: CareRow[];
  status: ChildStatus;
  statusDay: string | null;
  /** The documents the child needs (medical condition plan...). */
  needs: ChildNeed[];
  /** In Archived of the list (Irene, 22/12/2026). */
  archived: boolean;
  /** The parents and guardians (names). */
  parents: string[];
  /** Of the parents and guardians with an email or a login: how many are in the app. */
  inApp: { in: number; of: number };
};

export async function readChildren(me: CurrentUser): Promise<ChildListRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("children")
    .select("id, first_name, last_name, date_of_birth, archived_at")
    .order("first_name")
    .order("last_name");
  if (error) throw new Error(`Could not read the children: ${error.message}`);
  const rows = data as (Pick<ChildRow, "id" | "first_name" | "last_name" | "date_of_birth"> & { archived_at: string | null })[];
  const ids = rows.map((r) => r.id);
  const [access, care, needs, links] = await Promise.all([
    accessOf(ids),
    careOf(ids),
    needsOf(ids),
    ids.length
      ? supabase
          .from("child_contacts")
          .select("child_id, contact_id, contacts(first_name, last_name, email, user_id)")
          .eq("parent_guardian", true)
          .in("child_id", ids)
      : null,
  ]);
  if (links?.error) throw new Error(`Could not read the parents: ${links.error.message}`);
  type ParentRow = {
    child_id: string;
    contact_id: string;
    contacts: { first_name: string; last_name: string; email: string | null; user_id: string | null } | null;
  };
  const parentRows = (links?.data ?? []) as unknown as ParentRow[];
  const logins = await loginsOf([...new Set(parentRows.filter((p) => p.contacts?.user_id).map((p) => p.contact_id))]);
  const today = todayOf(me);

  return rows
    .filter((r) => access.has(r.id))
    .map((r) => {
      const rowsOfCare = care.get(r.id) ?? [];
      const { status, day } = childStatus(rowsOfCare, today);
      const parents = parentRows.filter((p) => p.child_id === r.id && p.contacts);
      const reachable = parents.filter((p) => p.contacts!.email || p.contacts!.user_id);
      return {
        id: r.id,
        firstName: r.first_name,
        lastName: r.last_name,
        dateOfBirth: r.date_of_birth,
        access: access.get(r.id)!,
        care: rowsOfCare,
        status,
        statusDay: day,
        needs: needs.get(r.id) ?? [],
        archived: Boolean(r.archived_at),
        parents: parents.map((p) => `${p.contacts!.first_name} ${p.contacts!.last_name}`.trim()),
        inApp: {
          in: reachable.filter((p) => loginOf(logins, p.contact_id).state === "in").length,
          of: reachable.length,
        },
      };
    });
}

/** The educators the person may put in Cared for by: all (Service Admin) or hers (a coordinator). */
export async function readEducatorOptions(): Promise<{ value: string; label: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("children_educators");
  if (error) throw new Error(`Could not read the educators: ${error.message}`);
  return ((data ?? []) as { id: string; full_name: string }[]).map((e) => ({ value: e.id, label: e.full_name }));
}

/** May the person add children? The Service Admin, or a coordinator with educators. */
export async function canAddChildren(me: CurrentUser): Promise<{ value: string; label: string }[] | null> {
  if (!hasAuth(me, AUTH.MASTER_DATA_CHILDREN)) return null;
  const educators = await readEducatorOptions();
  return hasAuth(me, AUTH.MASTER_DATA_CHILDREN_MANAGE) || educators.length > 0 ? educators : null;
}

// ---------------------------------------------------------------- The file of a child

export type PersonOfChild = {
  contactId: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  login: AppLogin;
  link: ChildLink;
};

export type Sibling = { id: string; firstName: string; lastName: string; dateOfBirth: string | null; editable: boolean };

export type ChildFile = {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  createdAt: string;
  access: ChildAccess;
  /** The Service Admin (MASTER_DATA.CHILDREN.MANAGE): deletes a child added by mistake. */
  canDelete: boolean;
  /** "Leo is leaving": her educator (sends it to Approvals), her coordinator or the Service Admin (applied at once). */
  canSayLeaving: boolean;
  care: CareRow[];
  status: ChildStatus;
  statusDay: string | null;
  /** The documents the child needs (medical condition plan...), and since when. */
  needs: ChildNeed[];
  leaving: {
    lastDay: string | null;
    reason: string | null;
    status: ChildRow["leaving_status"];
    comment: string | null;
  };
  people: PersonOfChild[];
  /** What the Court Order plan says for the door (never the plan itself: assistants and relief see only this). */
  pickup: CourtOrderPickup | null;
  siblings: Sibling[];
  /** The Child Registration Form: only edit and view. */
  form: RecordView | null;
  /** The educators that can be put in Cared for by (only edit). */
  educators: { value: string; label: string }[];
  archived: boolean;
  /** Who did what and when (only edit and view); the newest first. */
  history: ChildLogRow[];
  today: string;
};

export async function readChild(id: string, me: CurrentUser): Promise<ChildFile> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("children")
    .select("id, first_name, last_name, date_of_birth, created_at, leaving_last_day, leaving_reason, leaving_status, leaving_comment, archived_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the child: ${error.message}`);
  const c = data as ChildRow | null;
  if (!c) notFound();

  const [access, care, needs, links, hidden] = await Promise.all([
    accessOf([id]),
    careOf([id]),
    needsOf([id]),
    supabase
      .from("child_contacts")
      .select(`${LINK_COLUMNS}, contacts(first_name, last_name, phone, email, user_id)`)
      .eq("child_id", id)
      .order("created_at"),
    readHidden(),
  ]);
  const a = access.get(id);
  if (!a) notFound();
  if (links.error) throw new Error(`Could not read the people: ${links.error.message}`);
  type Row = LinkRow & {
    contacts: { first_name: string; last_name: string; phone: string | null; email: string | null; user_id: string | null } | null;
  };
  const linkRows = (links.data as unknown as Row[]).filter((r) => r.contacts);
  const logins = await loginsOf(linkRows.filter((r) => r.contacts!.user_id).map((r) => r.contact_id));
  const today = todayOf(me);
  const rowsOfCare = care.get(id) ?? [];
  const { status, day } = childStatus(rowsOfCare, today);

  const [siblings, form, educators, pickup, history] = await Promise.all([
    a === "parent" ? [] : readSiblings(id, linkRows.filter((r) => r.parent_guardian).map((r) => r.contact_id)),
    a === "edit" || a === "view" ? readRecord("child", id, me) : null,
    a === "edit" ? readEducatorOptions() : [],
    a === "parent" ? null : readPickup(id, me.service?.id ?? ""),
    a === "edit" || a === "view" ? historyOf(id) : [],
  ]);
  const ownEducator = rowsOfCare.some((r) => r.educatorId === me.id && (!r.endsOn || r.endsOn >= today));

  return {
    id,
    firstName: c.first_name,
    lastName: c.last_name,
    dateOfBirth: c.date_of_birth,
    createdAt: c.created_at,
    access: a,
    canDelete: hasAuth(me, AUTH.MASTER_DATA_CHILDREN_MANAGE),
    canSayLeaving: (a === "edit" || (a === "view" && ownEducator)) && (status === "active" || status === "leaving"),
    care: rowsOfCare,
    status,
    statusDay: day,
    needs: needs.get(id) ?? [],
    archived: Boolean(c.archived_at),
    leaving: { lastDay: c.leaving_last_day, reason: c.leaving_reason, status: c.leaving_status, comment: c.leaving_comment },
    people: linkRows.map((r) => ({
      contactId: r.contact_id,
      firstName: r.contacts!.first_name,
      lastName: r.contacts!.last_name,
      phone: r.contacts!.phone,
      email: r.contacts!.email,
      login: loginOf(logins, r.contact_id),
      link: toLink(r, hidden),
    })),
    pickup,
    siblings,
    form,
    educators,
    history,
    today,
  };
}

export type CourtOrderPickup = { ifArrives: string; arrangement: string; photos: string[] };

/** "At pick-up" of the child's Court Order plan (public.court_order_pickup). Before the database update there is none. */
async function readPickup(childId: string, serviceId: string): Promise<CourtOrderPickup | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("court_order_pickup", { p_child: childId });
  if (error) return null;
  const row = ((data ?? []) as { if_arrives: string | null; arrangement: string | null; photos?: { path?: string }[] | null }[])[0];
  if (!row) return null;
  // The database already said this person may see the box: the photo of who must not collect gets a link of 1 hour.
  const paths = (Array.isArray(row.photos) ? row.photos : []).map((f) => f.path ?? "");
  const links = await signPaths(`${serviceId}/`, paths);
  return { ifArrives: row.if_arrives ?? "", arrangement: row.arrangement ?? "", photos: Object.values(links) };
}

/** Brothers and sisters: the children that share a parent or guardian (only the ones the person can see). */
async function readSiblings(childId: string, parentIds: string[]): Promise<Sibling[]> {
  if (parentIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("child_contacts")
    .select("child_id, children(first_name, last_name, date_of_birth)")
    .in("contact_id", parentIds)
    .eq("parent_guardian", true)
    .neq("child_id", childId);
  if (error) throw new Error(`Could not read the brothers and sisters: ${error.message}`);
  type Row = { child_id: string; children: { first_name: string; last_name: string; date_of_birth: string | null } | null };
  const seen = new Map<string, Row>();
  for (const r of data as unknown as Row[]) if (r.children && !seen.has(r.child_id)) seen.set(r.child_id, r);
  const access = await accessOf([...seen.keys()]);
  return [...seen.values()]
    .filter((r) => access.has(r.child_id))
    .map((r) => ({
      id: r.child_id,
      firstName: r.children!.first_name,
      lastName: r.children!.last_name,
      dateOfBirth: r.children!.date_of_birth,
      editable: access.get(r.child_id) === "edit",
    }));
}

// ---------------------------------------------------------------- Parents

export type ContactAccess = "edit" | "view" | "care" | "self";

export type ChildOfContact = { childId: string; firstName: string; lastName: string; link: ChildLink };

export type ContactListRow = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  login: AppLogin;
  children: ChildOfContact[];
  /** A parent or guardian of any of their children. */
  isParent: boolean;
  /** In Archived of the list (Irene, 22/12/2026); their children still list them in People. */
  archived: boolean;
  /** The person logged in may change and invite them (edit on one of their children, or the Service Admin). */
  canEdit: boolean;
};

type ContactRow = {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  user_id: string | null;
  created_at: string;
  archived_at: string | null;
  child_contacts: (LinkRow & { children: { first_name: string; last_name: string } | null })[];
};

const CONTACT_COLUMNS = `id, first_name, last_name, phone, email, user_id, created_at, archived_at, child_contacts(${LINK_COLUMNS}, children(first_name, last_name))`;

function toContact(r: ContactRow, logins: Map<string, AppLogin>, canEdit: boolean, hidden: Set<string>): ContactListRow {
  const children = r.child_contacts
    .filter((l) => l.children)
    .map((l) => ({ childId: l.child_id, firstName: l.children!.first_name, lastName: l.children!.last_name, link: toLink(l, hidden) }))
    .sort((a, b) => a.firstName.localeCompare(b.firstName));
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    phone: r.phone,
    email: r.email,
    login: loginOf(logins, r.id),
    children,
    isParent: children.some((c) => c.link.parent_guardian),
    archived: Boolean(r.archived_at),
    canEdit,
  };
}

/** The adults the person can see: of the children they see (the Service Admin: all of them). */
export async function readContacts(me: CurrentUser): Promise<ContactListRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contacts").select(CONTACT_COLUMNS).order("first_name").order("last_name");
  if (error) throw new Error(`Could not read the parents: ${error.message}`);
  const rows = data as unknown as ContactRow[];
  const manager = hasAuth(me, AUTH.MASTER_DATA_CHILDREN_MANAGE);
  const [logins, access, hidden] = await Promise.all([
    loginsOf(rows.filter((r) => r.user_id).map((r) => r.id)),
    manager ? new Map<string, ChildAccess>() : accessOf([...new Set(rows.flatMap((r) => r.child_contacts.map((l) => l.child_id)))]),
    readHidden(),
  ]);
  return rows.map((r) => toContact(r, logins, manager || r.child_contacts.some((l) => access.get(l.child_id) === "edit"), hidden));
}

export type ContactFile = ContactListRow & {
  access: ContactAccess;
  form: RecordView | null;
  createdAt: string;
};

export async function readContact(id: string, me: CurrentUser): Promise<ContactFile> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [row, access] = await Promise.all([
    supabase.from("contacts").select(CONTACT_COLUMNS).eq("id", id).maybeSingle(),
    supabase.rpc("contact_access", { p_contact: id }),
  ]);
  if (row.error) throw new Error(`Could not read the person: ${row.error.message}`);
  const r = row.data as unknown as ContactRow | null;
  const a = access.data as ContactAccess | null;
  if (!r || !a) notFound();
  const [logins, hidden] = await Promise.all([loginsOf(r.user_id ? [id] : []), readHidden()]);
  return {
    ...toContact(r, logins, a === "edit", hidden),
    access: a,
    form: a === "edit" || a === "view" ? await readRecord("contact", id, me) : null,
    createdAt: r.created_at,
  };
}
