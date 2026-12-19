import "server-only";
import type { CurrentUser } from "@/lib/auth/current-user";
import { readChildren, todayOf } from "@/lib/children/read";
import { fullName } from "@/lib/children/types";
import { readPlanChildren, readStartPeople } from "@/lib/care-plans/read";
import { createClient } from "@/lib/supabase/server";

// Who a Parent Requirement is for (docs/base-parent-requirements.md, "NQSphere"; Irene, 16/12/2026): the children a
// person can start one for, their educators and their parents.

export type RequirementEducator = { id: string; name: string };
export type RequirementParent = { contactId: string; name: string; relationship: string; hasLogin: boolean };
export type RequirementChild = {
  id: string;
  name: string;
  dateOfBirth: string | null;
  access: "edit" | "view" | "parent";
  educators: RequirementEducator[];
  /** Only for the staff: a parent does not choose who it is sent to. */
  parents: RequirementParent[];
};

/**
 * The educators who care for each child now. A parent can not read who cares for their child (child_care is for the
 * staff), so it is read with a database function that only answers for children the person reaches
 * (care_requirement_educators).
 */
export async function educatorsOf(me: CurrentUser, childIds: string[]): Promise<Map<string, RequirementEducator[]>> {
  const out = new Map<string, RequirementEducator[]>(childIds.map((id) => [id, []]));
  if (childIds.length === 0 || !me.service) return out;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("care_requirement_educators", { p_children: childIds });
  if (error) throw new Error(`Could not read who cares for the child: ${error.message}`);
  type Row = { child_id: string; educator_id: string; educator_name: string; ends_on: string | null };
  const today = todayOf(me);
  for (const r of data as unknown as Row[]) {
    const list = out.get(r.child_id);
    if (!list || (r.ends_on && r.ends_on < today) || list.some((e) => e.id === r.educator_id)) continue;
    list.push({ id: r.educator_id, name: r.educator_name });
  }
  return out;
}

/** The parents and guardians of a child, for "Send it to" (the staff can read them). */
export async function parentsOf(childId: string): Promise<RequirementParent[]> {
  return (await readStartPeople(childId))
    .filter((p) => p.parentGuardian)
    .map((p) => ({ contactId: p.contactId, name: p.name, relationship: p.relationship, hasLogin: p.hasLogin }));
}

/**
 * The contact of the parent who is logged in, for one of their children. A parent can not read the contacts, so this is
 * read with a database function that answers only with their own row (care_requirement_own_contact).
 */
export async function ownContact(me: CurrentUser, childId: string): Promise<{ contactId: string; name: string; email: string } | null> {
  void me;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("care_requirement_own_contact", { p_child: childId });
  if (error) throw new Error(`Could not read your details: ${error.message}`);
  const row = ((data ?? []) as { contact_id: string; first_name: string; last_name: string; email: string | null }[])[0];
  return row ? { contactId: row.contact_id, name: fullName({ firstName: row.first_name, lastName: row.last_name }), email: row.email ?? "" } : null;
}

/** The children this person can write one for: their own (a parent) or the ones they care for or coordinate. */
export async function requirementChildren(me: CurrentUser): Promise<RequirementChild[]> {
  const [staff, all] = await Promise.all([readPlanChildren(me), readChildren(me)]);
  const family = all.filter((c) => c.access === "parent" && c.status !== "left");
  const children = [...staff, ...family];
  const educators = await educatorsOf(me, children.map((c) => c.id));
  return Promise.all(
    children.map(async (c) => ({
      id: c.id,
      name: fullName(c),
      dateOfBirth: c.dateOfBirth,
      access: c.access as "edit" | "view" | "parent",
      educators: educators.get(c.id) ?? [],
      parents: c.access === "parent" ? [] : await parentsOf(c.id),
    })),
  );
}
