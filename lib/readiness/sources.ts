import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { builtPlanKinds, type PlanKind } from "@/lib/care-plans/kinds";
import { stateOf } from "@/lib/care-plans/model";
import { NOT_SET_UP, readPlanChildren, readPlans, type CarePlan } from "@/lib/care-plans/read";
import { fullName } from "@/lib/children/types";
import { peopleICheck, readDocumentsOf, readExceptions, readPending, readTypes, type TeamPerson } from "@/lib/documents/read";
import { daysBetween, WARN_DAYS, type DocStanding, type DocumentType } from "@/lib/documents/types";
import { personItems, type DocItem } from "@/lib/documents/view";
import type { MenuSource } from "@/lib/menu/sources";
import { linesOf, readTraining } from "@/lib/training/read";
import type { Check, Fact, Standing } from "@/lib/readiness/types";
import { worstOf } from "@/lib/readiness/types";
import { CARE_READINESS_SOURCES } from "@/lib/readiness/sources-care";
import { policyReviewReadiness } from "@/lib/readiness/sources-governance";
import { TEAM_READINESS_SOURCES } from "@/lib/readiness/sources-team";

// What each menu counts for Readiness (docs/base-readiness.md). A source is tied to the menu entry it comes from, like the
// To do providers: it only runs for people who can open that entry, with their session (RLS), so a coordinator only
// counts her educators and the Service Admin everybody. To count something new: write its source here and add it to
// READINESS_SOURCES at the end. The rules of "valid, expiring, in progress, gap" are the ones To do already uses.

/**
 * The checks whose gaps are shown apart, whatever the percentage (Irene, 21/12/2026: critical = Working with Children
 * Check, Medical Conditions, Court Order, Medication; the proposal of Claude, to confirm).
 */
const CRITICAL_DOCUMENT = /working with children|wwcc/i;

// ---- People: documents and training (what the service asks for, by role)

/** A document or training standing, in the four standings. `doing`: she is on it (a course started). */
function standingOfDocument(s: DocStanding, doing: boolean): { standing: Standing; state: string } {
  if (s.state === "valid") return { standing: "valid", state: s.waiting ? "Valid (a new one to check)" : "Valid" };
  if (s.state === "soon") return { standing: "soon", state: s.waiting ? "Expires soon (a new one to check)" : "Expires soon" };
  // Nothing valid today: missing or expired.
  if (s.waiting) return { standing: "progress", state: "To check" };
  if (s.sentBack) return { standing: "gap", state: "Sent back" };
  if (doing) return { standing: "progress", state: "In progress" };
  return { standing: "gap", state: s.state === "expired" ? "Expired" : "Missing" };
}

type LineOf = { item: DocItem; doing: boolean };

function peopleChecks(
  prefix: string,
  entryKey: string,
  order: DocumentType[],
  people: TeamPerson[],
  linesOfPerson: (p: TeamPerson) => LineOf[],
  hrefOf: (p: TeamPerson) => string,
): Check[] {
  const byType = new Map<string, Fact[]>();
  for (const p of people) {
    for (const { item, doing } of linesOfPerson(p)) {
      // Only what is required of her: an optional one is not counted (it can't be a gap).
      if (item.other || !item.rule.required || !item.rule.typeId) continue;
      const { standing, state } = standingOfDocument(item.standing, doing);
      const list = byType.get(item.rule.typeId) ?? [];
      list.push({
        id: `${prefix}:${item.rule.typeId}:${p.id}`,
        subjectId: p.id,
        subject: p.name,
        owner: p.roleNames.join(", "),
        standing,
        state,
        until: item.standing.current?.expiresOn ?? null,
        with: standing === "valid" || standing === "soon" ? "Nobody" : standing === "progress" && item.standing.waiting ? "Who checks it" : p.name,
        href: hrefOf(p),
      });
      byType.set(item.rule.typeId, list);
    }
  }
  return order
    .filter((t) => byType.has(t.id))
    .map((t) => {
      const critical = prefix === "doc" && CRITICAL_DOCUMENT.test(t.name);
      return {
        key: `${prefix}-${t.id}`,
        area: "people" as const,
        title: t.name,
        level: "required" as const,
        critical,
        consequence: critical ? "She cannot work with children while it is not valid." : undefined,
        counts: "people asked for it",
        subjectKind: "person" as const,
        entryKey,
        facts: byType.get(t.id)!,
      };
    });
}

/** The file of a person (The Team) if the viewer can open it; otherwise the screen of the menu. */
const fileOrScreen = (canOpenTeam: boolean, screen: string) => (p: TeamPerson) => (canOpenTeam ? `/master-data/the-team/${p.id}` : screen);

export const documentsReadiness: MenuSource<Check> = {
  key: "readiness-documents",
  entryKey: "documents",
  async load({ user, today }) {
    if (!user.service) return [];
    const people = await peopleICheck(user);
    if (people.length === 0) return [];
    const ids = people.map((p) => p.id);
    const [types, docs, exceptions, pending] = await Promise.all([
      readTypes(user.service.id),
      readDocumentsOf(ids),
      readExceptions(ids),
      readPending(ids),
    ]);
    return peopleChecks(
      "doc",
      "documents",
      types.filter((t) => !t.archived),
      people,
      (p) =>
        personItems(
          types,
          docs.filter((d) => d.personId === p.id),
          p.roles,
          exceptions.filter((e) => e.personId === p.id),
          today,
          pending.filter((x) => x.personId === p.id),
          p.flags,
        ).map((item) => ({ item, doing: false })),
      fileOrScreen(user.authorizations.has(AUTH.MASTER_DATA_THE_TEAM), "/master-data/documents"),
    );
  },
};

export const trainingReadiness: MenuSource<Check> = {
  key: "readiness-training",
  entryKey: "training",
  async load({ user, today }) {
    if (!user.service) return [];
    const people = await peopleICheck(user);
    if (people.length === 0) return [];
    const data = await readTraining(user.service.id, people.map((p) => p.id));
    return peopleChecks(
      "trn",
      "training",
      data.types.filter((t) => !t.archived),
      people,
      (p) =>
        linesOf(data, p, today).flatMap((l) =>
          l.item && l.kind === "asked" ? [{ item: l.item, doing: Boolean(l.open?.startedAt) }] : [],
        ),
      fileOrScreen(user.authorizations.has(AUTH.MASTER_DATA_THE_TEAM), "/people/training"),
    );
  },
};

// ---- Children: the four plans of Care

/** What a plan is today. The same days as To do: Renewal due 30 days before, overdue after the review day. */
function planStanding(p: CarePlan, today: string): { standing: Standing; state: string; until: string | null } {
  if (p.status === "draft") return { standing: "progress", state: "Draft", until: null };
  if (p.status === "waiting") {
    return { standing: "progress", state: p.approval === "asked" ? "Waiting for approval" : "Waiting for signatures", until: null };
  }
  let out: { standing: Standing; state: string; until: string | null } = { standing: "valid", state: "Signed", until: p.reviewOn };
  if (p.reviewOn && p.reviewOn < today) out = { standing: "gap", state: "Review overdue", until: p.reviewOn };
  else if (stateOf(p.status, p.reviewOn, today) === "renewal") out = { standing: "soon", state: "Renewal due", until: p.reviewOn };
  // A date inside the plan that expires (the doctor's plan, "Renew this plan on").
  for (const f of p.frame.sections.flatMap((x) => x.fields)) {
    const v = p.answers[f.key];
    if (f.type !== "date" || !f.expires || typeof v !== "string" || !v) continue;
    const left = daysBetween(today, v);
    if (left < 0) return { standing: "gap", state: `${f.label} expired`, until: v };
    if (left <= WARN_DAYS && out.standing === "valid") out = { standing: "soon", state: `${f.label} ends soon`, until: v };
  }
  return out;
}

const PLAN_WORDS: Record<string, { title: string; counts: string; critical?: string }> = {
  medical_condition: {
    title: "Medical Conditions plans",
    counts: "children with a medical condition",
    critical: "A child with a medical condition is in care without a valid plan.",
  },
  support: { title: "Support Plans", counts: "children who need individual support" },
  parent_requirement: { title: "Parent Requirements signed", counts: "children whose family asks for requirements" },
  court_order: {
    title: "Court Order",
    counts: "children with a court order",
    critical: "The order is not recorded or not up to date: who can collect the child may be wrong.",
  },
};

function planReadiness(kind: PlanKind): MenuSource<Check> {
  const words = PLAN_WORDS[kind.key];
  return {
    key: `readiness-plans-${kind.key}`,
    entryKey: kind.entryKey,
    async load({ user, today }) {
      let data;
      try {
        data = await Promise.all([readPlans(user, kind), readPlanChildren(user)]);
      } catch (error) {
        // Before the database update the rest still works.
        if (error instanceof Error && error.message === NOT_SET_UP) return [];
        throw error;
      }
      const [all, children] = data;
      const live = all.filter((p) => p.status !== "archived");
      const byChild = new Map<string, CarePlan[]>();
      for (const p of live) byChild.set(p.childId, [...(byChild.get(p.childId) ?? []), p]);
      // Who needs it: ticked in the child's file, or already has one.
      const kids = children.filter((c) => c.needs.some((n) => n.need === kind.need) || byChild.has(c.id));
      const facts: Fact[] = kids.map((c) => {
        const plans = byChild.get(c.id) ?? [];
        const owner = [...new Set(c.care.filter((x) => !x.endsOn || x.endsOn >= today).map((x) => x.educatorName))].join(", ");
        if (plans.length === 0) {
          return {
            id: `plan:${kind.key}:${c.id}`,
            subjectId: c.id,
            subject: fullName(c),
            owner,
            standing: "gap" as const,
            state: "No plan",
            until: null,
            with: "Nobody: not started",
            href: `${kind.href}?child=${c.id}`,
          };
        }
        const stands = plans.map((p) => ({ p, ...planStanding(p, today) }));
        const worst = worstOf(stands.map((s) => s.standing));
        const at = stands.find((s) => s.standing === worst)!;
        return {
          id: `plan:${kind.key}:${c.id}`,
          subjectId: c.id,
          subject: fullName(c),
          owner,
          standing: worst,
          state: plans.length > 1 ? `${at.p.title}: ${at.state}` : at.state,
          until: at.until,
          with: worst === "valid" || worst === "soon" ? "Nobody" : at.p.with,
          href: `${kind.href}/${at.p.id}`,
        };
      });
      if (facts.length === 0) return [];
      return [
        {
          key: `plan-${kind.key}`,
          area: "children" as const,
          title: words.title,
          level: "required" as const,
          critical: Boolean(words.critical),
          consequence: words.critical,
          counts: words.counts,
          subjectKind: "child" as const,
          entryKey: kind.entryKey,
          facts,
        },
      ];
    },
  };
}

/** Every source of Readiness, in the order of the areas (the engine keeps the order within each area). */
export const READINESS_SOURCES: MenuSource<Check>[] = [
  documentsReadiness,
  trainingReadiness,
  ...TEAM_READINESS_SOURCES,
  ...builtPlanKinds().map(planReadiness),
  ...CARE_READINESS_SOURCES,
  policyReviewReadiness,
];
