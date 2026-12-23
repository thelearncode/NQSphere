import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { addDays } from "@/lib/calendar/days";
import { DAYS_AHEAD, readAppointmentRows } from "@/lib/calendar/sources/appointments";
import { peopleICheck, type TeamPerson } from "@/lib/documents/read";
import { recordName } from "@/lib/forms/answers";
import { ADULT_AGE, daysBetween, expiryState, expiryText, WARN_DAYS } from "@/lib/forms/dates";
import { recordDates, warners, type ListSpec } from "@/lib/forms/list-dates";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import { recordKind } from "@/lib/forms/records";
import { checkInStatus } from "@/lib/growth/checkins";
import { DEFAULT_FLOW, stepOf } from "@/lib/growth/flow";
import { readFlowOf } from "@/lib/growth/flow-read";
import type { MenuSource } from "@/lib/menu/sources";
import { readPendingReadsOf } from "@/lib/policies/read";
import { labelOf } from "@/lib/policies/types";
import type { Check, Fact, Standing } from "@/lib/readiness/types";
import { worstOf } from "@/lib/readiness/types";
import type { TodoContext } from "@/lib/todo/provider";

// What People counts for Readiness besides documents and training (docs/base-readiness.md): the policies a person has to
// read, the Growth Plan, Digital Devices and car seats. One fact per
// person. Same rules as their To do, so the two never disagree.

/** The file of a person (The Team) if the viewer can open it; otherwise the screen of the menu. */
const personHref = (ctx: TodoContext, id: string, screen: string, own?: string) =>
  id === ctx.user.id && own ? own : ctx.user.authorizations.has(AUTH.MASTER_DATA_THE_TEAM) ? `/master-data/the-team/${id}` : screen;

/** Names and roles of people by id: the ones the viewer checks, and (for anyone else a list shows) their name. */
async function describe(ctx: TodoContext, ids: string[]): Promise<Map<string, { name: string; roles: string }>> {
  const people: TeamPerson[] = await peopleICheck(ctx.user);
  const out = new Map(people.map((p) => [p.id, { name: p.name, roles: p.roleNames.join(", ") }]));
  const missing = [...new Set(ids)].filter((id) => !out.has(id));
  if (missing.length) {
    const { data, error } = await ctx.supabase.from("app_users").select("id, full_name").in("id", missing);
    if (error) throw new Error(error.message);
    for (const u of (data ?? []) as { id: string; full_name: string }[]) out.set(u.id, { name: u.full_name, roles: "" });
  }
  return out;
}

const check = (c: Omit<Check, "area" | "level" | "critical" | "subjectKind"> & Partial<Pick<Check, "critical" | "consequence">>): Check => ({
  area: "people",
  level: "required",
  critical: false,
  subjectKind: "person",
  ...c,
});

// ---- Policies read

/** Has she confirmed every version she was asked to read? In force and not read: gap. Not in force yet: in progress. */
export const policyReadsReadiness: MenuSource<Check> = {
  key: "readiness-policy-reads",
  entryKey: "policies",
  async load(ctx) {
    const { user, today } = ctx;
    if (!user.service) return [];
    const people = await peopleICheck(user);
    if (people.length === 0) return [];
    // The same rule as To do (lib/todo/providers/policies.ts): asked as team if the viewer can suggest policies.
    const team = user.authorizations.has(AUTH.GOVERNANCE_POLICIES_SUGGEST);
    const facts: Fact[] = await Promise.all(
      people.map(async (p): Promise<Fact> => {
        const pending = await readPendingReadsOf(p.id, team);
        const inForce = pending.filter((x) => x.effectiveDate <= today);
        const base = {
          id: `policy-reads:${p.id}`,
          subjectId: p.id,
          subject: p.name,
          owner: p.roleNames.join(", "),
          until: null,
          href: personHref(ctx, p.id, "/governance/policies"),
        };
        if (inForce.length) {
          return {
            ...base,
            standing: "gap",
            state: `${inForce.length} to read: ${inForce.slice(0, 2).map(labelOf).join(", ")}${inForce.length > 2 ? "…" : ""}`,
            with: p.name,
          };
        }
        if (pending.length) return { ...base, standing: "progress", state: `${pending.length} to read before they start`, with: p.name };
        return { ...base, standing: "valid", state: "All read", with: "Nobody" };
      }),
    );
    return [
      check({
        key: "policy-reads",
        title: "Policies read (current version)",
        counts: "people asked to read",
        entryKey: "policies",
        facts,
      }),
    ];
  },
};

// ---- Growth Plan

const daysText = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const empty = (raw: unknown) => Object.keys(storedAnswers(raw)).length === 0;

type PlanRow = {
  id: string;
  educator_id: string;
  started_on: string;
  self_assessment: unknown;
  closing_started_on: string | null;
  closing_educator_signature_id: string | null;
  closing_coordinator_signature_id: string | null;
  educator: { full_name: string } | null;
};

/**
 * One fact per educator with an open plan. Only plans that exist are counted: nothing says every educator must have
 * one, so "no plan" is not a gap (Opción, Claude). The check-ins use the months of the flow of the service.
 */
export const growthReadiness: MenuSource<Check> = {
  key: "readiness-growth",
  entryKey: "growth-plans",
  async load(ctx) {
    const { supabase, user, today, timeZone } = ctx;
    const flow = user.service ? await readFlowOf(user.service.id) : DEFAULT_FLOW;
    const selfOn = stepOf(flow, "self_assessment").on;
    const { data, error } = await supabase
      .from("growth_plans")
      .select(
        "id, educator_id, started_on, self_assessment, closing_started_on, closing_educator_signature_id, closing_coordinator_signature_id, educator:app_users!growth_plans_educator_id_fkey(full_name)",
      )
      .neq("educator_id", user.id)
      .is("closed_on", null);
    if (error) throw new Error(error.message);
    const plans = (data ?? []) as unknown as PlanRow[];
    if (plans.length === 0) return [];
    const ids = plans.map((p) => p.id);
    const [agreements, checkIns, goals] = await Promise.all([
      supabase.from("growth_agreements").select("plan_id, number, status, decided_at").in("plan_id", ids).order("number"),
      supabase.from("growth_checkins").select("plan_id, appointment_id, held_on").in("plan_id", ids),
      supabase.from("growth_goals").select("plan_id").in("plan_id", ids).in("status", ["active", "achieved"]),
    ]);
    if (agreements.error) throw new Error(agreements.error.message);
    if (checkIns.error) throw new Error(checkIns.error.message);
    if (goals.error) throw new Error(goals.error.message);
    const planned = (checkIns.data ?? []).some((c) => !c.held_on && c.appointment_id);
    const appointments = new Map<string, string>();
    if (planned) {
      for (const a of await readAppointmentRows(supabase, addDays(today, -400), addDays(today, DAYS_AHEAD))) appointments.set(a.id, a.starts_on);
    }
    const localDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone });

    const facts: Fact[] = plans.map((p) => {
      const mine = (agreements.data ?? []).filter((a) => a.plan_id === p.id);
      const last = mine[mine.length - 1]?.status as string | undefined;
      const firstAgreed = mine.find((a) => a.status === "agreed" && a.decided_at);
      const hasGoals = (goals.data ?? []).some((g) => g.plan_id === p.id);
      const name = p.educator?.full_name ?? "An educator";
      const base = {
        id: `growth:${p.id}`,
        subjectId: p.educator_id,
        subject: name,
        owner: "",
        href: `/people/growth-plans/${p.id}`,
      };
      const progress = (state: string, who: string): Fact => ({ ...base, standing: "progress", state, until: null, with: who });

      if (p.closing_started_on) {
        if (!p.closing_educator_signature_id) return progress("Closing review: the educator has to sign", name);
        if (!p.closing_coordinator_signature_id) return progress("Closing review: waiting for the coordinator", "Her coordinator");
      }
      if (selfOn && empty(p.self_assessment)) return progress("Self-assessment not written", name);
      if (last === "changes_requested" || last === "rejected") return progress("Sent back to the educator", name);
      if (!last) return progress(hasGoals ? "Goals not sent for agreement" : "No goals yet", name);
      if (last !== "agreed") return progress("Waiting for the coordinator to agree", "Her coordinator");

      const days = (checkIns.data ?? [])
        .filter((c) => c.plan_id === p.id)
        .flatMap((c) => {
          const date = (c.held_on as string | null) ?? appointments.get(c.appointment_id as string);
          return date ? [{ date, held: Boolean(c.held_on) }] : [];
        });
      const status = checkInStatus({
        months: flow.checkInMonths,
        agreedOn: firstAgreed ? localDay(firstAgreed.decided_at as string) : null,
        checkIns: days,
        today,
      });
      if (status.state === "late") {
        return { ...base, standing: "gap", state: `Check-in late (${daysText(daysBetween(status.dueOn!, today))})`, until: status.dueOn, with: "Her coordinator" };
      }
      if (status.state === "confirm") return progress("A check-in was planned: mark it as held", "Her coordinator");
      if (status.state === "soon") return { ...base, standing: "soon", state: "Check-in due soon", until: status.dueOn, with: "Nobody" };
      return { ...base, standing: "valid", state: "Agreed, check-ins on time", until: status.dueOn, with: "Nobody" };
    });

    const roles = await describe(ctx, facts.map((f) => f.subjectId));
    return [
      check({
        key: "growth-plan",
        title: "Growth Plan up to date",
        counts: "educators with an open plan",
        entryKey: "growth-plans",
        facts: facts.map((f) => ({ ...f, owner: roles.get(f.subjectId)?.roles ?? "" })),
      }),
    ];
  },
};

// ---- Digital Devices (the generic reader of the masters that are a list stays, in case another one is asked for)

type Row = { id: string; owner: string; answers: unknown; approval_status?: string | null };

/** A record's standing, and what to say. */
type Verdict = { standing: Standing; state: string; until: string | null };

/** The dates of one record (what expires, and the details owed at 18), as the To do reads them. */
function datesOf(row: Row, w: ReturnType<typeof warners>, name: string, today: string): Verdict[] {
  return recordDates(storedAnswers(row.answers), w, today).flatMap((d): Verdict[] => {
    if (d.kind === "adult") {
      if (d.age >= ADULT_AGE) return [{ standing: "gap", state: `${name} is ${ADULT_AGE} or older: details missing`, until: d.date }];
      if (daysBetween(today, d.date) <= WARN_DAYS) return [{ standing: "soon", state: `${name} turns ${ADULT_AGE} soon: details needed`, until: d.date }];
      return [];
    }
    const st = expiryState(d.date, today);
    if (st.state === "expired") return [{ standing: "gap", state: `${name}: ${d.label} expired`, until: d.date }];
    if (st.state === "soon") return [{ standing: "soon", state: `${name}: ${d.label} ${expiryText(st)}`, until: d.date }];
    return [{ standing: "valid", state: `${name}: ${d.label} in date`, until: d.date }];
  });
}

/** A device's approval (Digital Devices only): nobody has to approve a vehicle or an animal. */
function approvalOf(status: string | null | undefined, name: string): Verdict {
  switch (status) {
    case "approved":
      return { standing: "valid", state: `${name}: approved`, until: null };
    case "waiting":
      return { standing: "progress", state: `${name}: waiting for approval`, until: null };
    case "changes_requested":
      return { standing: "progress", state: `${name}: changes requested`, until: null };
    case "rejected":
      return { standing: "gap", state: `${name}: not approved`, until: null };
    default:
      return { standing: "gap", state: `${name}: not sent for approval`, until: null };
  }
}

/**
 * One tile for a screen of the masters that are a list. One fact per owner: the worst of her
 * records. The owner is counted only if she has records.
 */
function listReadiness(opts: {
  key: string;
  entryKey: string;
  title: string;
  counts: string;
  specs: ListSpec[];
  approval?: boolean;
}): MenuSource<Check> {
  return {
    key: `readiness-${opts.key}`,
    // These screens are the educator's own; her coordinator and who manages the team read them from her file in The Team
    // (the same entry the To do of the team uses: lib/todo/providers/list-records.ts). RLS decides whose records show.
    entryKey: "the-team",
    async load(ctx) {
      const { user, supabase, today } = ctx;
      const service = user.service;
      if (!service) return [];
      const perOwner = new Map<string, Verdict[]>();
      for (const spec of opts.specs) {
        const rk = recordKind(spec.kind);
        if (!rk?.list) continue;
        const w = warners((await effectiveForm(spec.kind, service.id)).content);
        // A design with no dates only counts for what has an approval to give.
        if (!opts.approval && w.expiring.length === 0 && w.forAdults.size === 0) continue;
        const owner = rk.list.ownerColumn;
        const { data, error } = await supabase
          .from(rk.table)
          .select(`id, owner:${owner}, answers${opts.approval ? ", approval_status" : ""}`)
          .is("archived_at", null);
        if (error) throw new Error(error.message);
        for (const row of (data ?? []) as unknown as Row[]) {
          const answers = storedAnswers(row.answers);
          const name = recordName(answers, rk.list.nameKey, rk.list.lastNameKey) || `A ${rk.list.noun[0]}`;
          const verdicts = [...datesOf(row, w, name, today), ...(opts.approval ? [approvalOf(row.approval_status, name)] : [])];
          perOwner.set(row.owner, [...(perOwner.get(row.owner) ?? []), ...(verdicts.length ? verdicts : [{ standing: "valid" as const, state: `${name}: nothing expires`, until: null }])]);
        }
      }
      if (perOwner.size === 0) return [];
      const who = await describe(ctx, [...perOwner.keys()]);
      const facts: Fact[] = [...perOwner.entries()].map(([ownerId, verdicts]) => {
        const worst = worstOf(verdicts.map((v) => v.standing));
        const at = verdicts.find((v) => v.standing === worst)!;
        const person = who.get(ownerId);
        const screen = `/master-data/${opts.specs[0].path}`;
        return {
          id: `${opts.key}:${ownerId}`,
          subjectId: ownerId,
          subject: person?.name ?? "Someone",
          owner: person?.roles ?? "",
          standing: worst,
          state: verdicts.filter((v) => v.standing === worst).length > 1 && worst !== "valid" ? `${at.state} (+${verdicts.filter((v) => v.standing === worst).length - 1} more)` : at.state,
          until: worst === "valid" ? verdicts.reduce<string | null>((m, v) => (v.until && (!m || v.until < m) ? v.until : m), null) : at.until,
          with: worst === "valid" || worst === "soon" ? "Nobody" : worst === "progress" && opts.approval ? "Who approves" : person?.name ?? "The owner",
          href: ownerId === user.id ? screen : user.authorizations.has(AUTH.MASTER_DATA_THE_TEAM) ? `/master-data/the-team/${ownerId}/${opts.specs[0].path}` : screen,
        };
      });
      return [check({ key: opts.key, title: opts.title, counts: opts.counts, entryKey: opts.entryKey, facts })];
    },
  };
}

export const devicesReadiness = listReadiness({
  key: "digital-devices",
  entryKey: "digital-devices",
  title: "Digital Devices approved",
  counts: "people with a device",
  specs: [{ kind: "digital_devices", entryKey: "digital-devices", path: "digital-devices", label: "Digital Devices" }],
  approval: true,
});

// Irene, 23/12/2026: car seats only ("si los restrains estan due debe dar aviso en todo"; "Sí, añádelos"). Vehicles and
// animals stay out (Irene, 21/12/2026).
export const carSeatsReadiness = listReadiness({
  key: "car-seats",
  entryKey: "transport",
  title: "Car seats in date",
  counts: "educators with a car seat",
  specs: [{ kind: "car_seats", entryKey: "transport", path: "transport", label: "Transport" }],
});

export const TEAM_READINESS_SOURCES: MenuSource<Check>[] = [
  policyReadsReadiness,
  growthReadiness,
  devicesReadiness,
  carSeatsReadiness,
];
