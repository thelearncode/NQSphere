import "server-only";
import type { TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";
import { storedAnswers } from "@/lib/forms/read";
import { readFlowOf } from "@/lib/growth/flow-read";
import { DEFAULT_FLOW, stepOf } from "@/lib/growth/flow";
import { timeZoneOf } from "@/lib/auth/current-user";
import { addDays } from "@/lib/calendar/days";
import { DAYS_AHEAD, readAppointmentRows } from "@/lib/calendar/sources/appointments";
import { checkInStatus } from "@/lib/growth/checkins";

// To do of the Growth Plan (docs/base-growth-plan.md; calculated now, never stored):
//   - Growth Plan (the educator): the self-assessment not written yet, the actions their coordinator suggested, a plan with goals
//     not sent for agreement, and a plan sent back. (A plan waiting for the coordinator is in Approvals: not repeated here.)
//   - Growth Plans (the coordinator): an open plan whose educator has not written the self-assessment, a check-in late or due
//     soon (or planned and not marked as held), and a closing review the educator has signed, waiting for the coordinator.
//     A family feedback round past its day (close it) or closed and not shared (share it).
//     Only of the educators the person coordinates (team_links), also for who sees every plan: the Service Admin does not
//     get the notices of the whole service (Irene, 08/12/2026: "solo los suyos").
//   - Growth Plan (the educator) also: the closing review opened and not signed yet.
// The self-assessment rows only exist when the flow of the service has it on (lib/growth/flow.ts).

const daysSince = (day: string, today: string) =>
  Math.max(0, Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000));
const empty = (raw: unknown) => Object.keys(storedAnswers(raw)).length === 0;

export const myGrowthTodo: TodoProvider = {
  key: "growth-mine",
  entryKey: "growth-plan",
  // Read by her id; her coordinator opens the plans of the team.
  forPerson: { how: "as-her", href: () => "/people/growth-plans" },
  async load({ supabase, user, today }) {
    const selfOn = user.service ? stepOf(await readFlowOf(user.service.id), "self_assessment").on : true;
    const { data, error } = await supabase
      .from("growth_plans")
      .select("id, started_on, self_assessment, closing_started_on, closing_educator_signature_id")
      .eq("educator_id", user.id)
      .is("closed_on", null);
    if (error) throw new Error(error.message);
    const plans = data ?? [];
    const items: TodoItem[] = [];
    for (const p of plans) {
      if (selfOn && empty(p.self_assessment)) {
        items.push({
          id: `growth-mine:self:${p.id}`,
          urgency: "orange",
          title: "Write your self-assessment",
          detail: `Growth Plan started ${daysSince(p.started_on as string, today)} days ago`,
          action: "Open",
          href: "/people/growth-plan",
          due: p.started_on as string,
        });
      }
    }
    for (const p of plans) {
      if (p.closing_started_on && !p.closing_educator_signature_id) {
        items.push({
          id: `growth-mine:closing:${p.id}`,
          urgency: "orange",
          title: "Write your closing review and sign it",
          detail: "Your coordinator opened the closing review of your plan",
          action: "Open",
          href: "/people/growth-plan",
          due: p.closing_started_on as string,
        });
      }
    }
    if (plans.length) {
      const [agreements, goals] = await Promise.all([
        supabase
          .from("growth_agreements")
          .select("plan_id, number, status")
          .in(
            "plan_id",
            plans.map((p) => p.id as string),
          )
          .order("number"),
        supabase
          .from("growth_goals")
          .select("plan_id")
          .in(
            "plan_id",
            plans.map((p) => p.id as string),
          )
          .in("status", ["active", "achieved"]),
      ]);
      if (agreements.error) throw new Error(agreements.error.message);
      if (goals.error) throw new Error(goals.error.message);
      for (const p of plans) {
        const mine = (agreements.data ?? []).filter((a) => a.plan_id === p.id);
        const last = mine[mine.length - 1]?.status as string | undefined;
        const hasGoals = (goals.data ?? []).some((g) => g.plan_id === p.id);
        if (last === "changes_requested" || last === "rejected") {
          items.push({
            id: `growth-mine:sent-back:${p.id}`,
            urgency: "orange",
            title:
              last === "rejected"
                ? "Your coordinator rejected your plan"
                : "Your coordinator asked for changes to your plan",
            detail: "Change your goals and send it again",
            action: "Open",
            href: "/people/growth-plan",
          });
        } else if (!last && hasGoals && (!selfOn || !empty(p.self_assessment))) {
          items.push({
            id: `growth-mine:send:${p.id}`,
            urgency: "orange",
            title: "Sign and send your plan",
            detail: "Your goals are ready for your coordinator to agree",
            action: "Open",
            href: "/people/growth-plan",
          });
        }
      }
      const suggested = await supabase
        .from("growth_actions")
        .select("id")
        .in(
          "plan_id",
          plans.map((p) => p.id as string),
        )
        .eq("status", "suggested");
      if (suggested.error) throw new Error(suggested.error.message);
      const n = suggested.data?.length ?? 0;
      if (n > 0) {
        items.push({
          id: "growth-mine:suggested",
          urgency: "orange",
          title: n === 1 ? "An action suggested by your coordinator" : `${n} actions suggested by your coordinator`,
          detail: "Add them to your plan or say no thanks",
          action: "Answer",
          href: "/people/growth-plan",
          count: n,
        });
      }
    }
    return items;
  },
};

type TeamPlan = {
  id: string;
  started_on: string;
  self_assessment: unknown;
  closing_started_on: string | null;
  closing_educator_signature_id: string | null;
  closing_coordinator_signature_id: string | null;
  educator: { full_name: string } | null;
};

export const teamGrowthTodo: TodoProvider = {
  key: "growth-team",
  entryKey: "growth-plans",
  watches: true,
  async load({ supabase, user, today }) {
    const links = await supabase
      .from("team_links")
      .select("educator_id")
      .eq("member_id", user.id)
      .eq("kind", "coordinator");
    if (links.error) throw new Error(links.error.message);
    const mine = new Set((links.data ?? []).map((l) => l.educator_id as string));
    if (mine.size === 0) return [];
    const flow = user.service ? await readFlowOf(user.service.id) : DEFAULT_FLOW;
    const selfOn = stepOf(flow, "self_assessment").on;
    const { data, error } = await supabase
      .from("growth_plans")
      .select(
        "id, started_on, self_assessment, closing_started_on, closing_educator_signature_id, closing_coordinator_signature_id, educator:app_users!growth_plans_educator_id_fkey(full_name)",
      )
      .in("educator_id", [...mine])
      .neq("educator_id", user.id)
      .is("closed_on", null);
    if (error) throw new Error(error.message);
    const plans = (data ?? []) as unknown as TeamPlan[];
    const items: TodoItem[] = [];
    const who = (p: TeamPlan) => p.educator?.full_name ?? "An educator";

    for (const p of plans) {
      if (selfOn && empty(p.self_assessment)) {
        items.push({
          id: `growth-team:self:${p.id}`,
          urgency: "orange",
          title: "Self-assessment not written yet",
          detail: `${who(p)} · plan started ${daysSince(p.started_on, today)} days ago`,
          action: "Open",
          href: `/people/growth-plans/${p.id}`,
          due: p.started_on,
          // The educator has to write it; her coordinator follows it (Service overview).
          scope: "watch",
        });
      }
      if (p.closing_started_on && p.closing_educator_signature_id && !p.closing_coordinator_signature_id) {
        items.push({
          id: `growth-team:closing:${p.id}`,
          urgency: "orange",
          title: "Sign the closing review and close the plan",
          detail: `${who(p)} has written and signed their part`,
          action: "Open",
          href: `/people/growth-plans/${p.id}`,
          due: p.closing_started_on,
        });
      }
    }

    // Family feedback: a round past its day (close it), and a closed round with answers where nothing is shared yet (read them and
    // tick the ones the educator may see: Irene, 07/12/2026, answers are shared one by one). The tables are only open to the
    // coordinators of the educator, so these rows are theirs.
    if (stepOf(flow, "family_feedback").on) {
      const rounds = await supabase
        .from("growth_feedback_rounds")
        .select(
          "id, status, closes_on, plan_id, plan:growth_plans(educator_id, closed_on, educator:app_users!growth_plans_educator_id_fkey(full_name))",
        )
        .order("created_at", { ascending: false });
      if (rounds.error) throw new Error(rounds.error.message);
      type RoundRow = {
        id: string;
        status: "open" | "closed";
        closes_on: string;
        plan_id: string;
        plan: { educator_id: string; closed_on: string | null; educator: { full_name: string } | null } | null;
      };
      const mineToDo = ((rounds.data ?? []) as unknown as RoundRow[]).filter(
        (r) => r.plan && mine.has(r.plan.educator_id) && r.plan.closed_on === null,
      );
      if (mineToDo.length) {
        const requests = await supabase
          .from("growth_feedback_requests")
          .select("round_id, answered_at, shared_at")
          .in(
            "round_id",
            mineToDo.map((r) => r.id),
          );
        if (requests.error) throw new Error(requests.error.message);
        for (const r of mineToDo) {
          const asked = (requests.data ?? []).filter((q) => q.round_id === r.id);
          const answered = asked.filter((q) => q.answered_at).length;
          const sharedCount = asked.filter((q) => q.shared_at).length;
          const name = r.plan?.educator?.full_name ?? "An educator";
          if (r.status === "open" && r.closes_on < today) {
            items.push({
              id: `growth-team:family-close:${r.id}`,
              urgency: "orange",
              title: "Close the family feedback round",
              detail: `${name} · the day to answer passed ${daysSince(r.closes_on, today)} days ago · ${answered} of ${asked.length} answered`,
              action: "Open",
              href: `/people/growth-plans/${r.plan_id}#family-feedback`,
              due: r.closes_on,
            });
          } else if (r.status === "closed" && answered > 0 && sharedCount === 0) {
            items.push({
              id: `growth-team:family-share:${r.id}`,
              urgency: "orange",
              title: "Read the family answers and share them with the educator",
              detail: `${name} · ${answered} of ${asked.length} answered`,
              action: "Open",
              href: `/people/growth-plans/${r.plan_id}#family-feedback`,
            });
          }
        }
      }
    }

    // Check-ins: from the first agreement (or the last one held), every checkInMonths of the flow of the service.
    const open = plans.filter((p) => !p.closing_started_on);
    if (open.length) {
      const ids = open.map((p) => p.id);
      const [agreements, checkIns] = await Promise.all([
        supabase
          .from("growth_agreements")
          .select("plan_id, decided_at")
          .in("plan_id", ids)
          .eq("status", "agreed")
          .order("decided_at"),
        supabase.from("growth_checkins").select("plan_id, appointment_id, held_on").in("plan_id", ids),
      ]);
      if (agreements.error) throw new Error(agreements.error.message);
      if (checkIns.error) throw new Error(checkIns.error.message);
      const planned = (checkIns.data ?? []).some((c) => !c.held_on && c.appointment_id);
      const appointments = new Map<string, string>();
      if (planned) {
        for (const a of await readAppointmentRows(supabase, addDays(today, -400), addDays(today, DAYS_AHEAD)))
          appointments.set(a.id, a.starts_on);
      }
      const zone = timeZoneOf(user);
      for (const p of open) {
        const first = (agreements.data ?? []).find((a) => a.plan_id === p.id && a.decided_at);
        const days = (checkIns.data ?? [])
          .filter((c) => c.plan_id === p.id)
          .flatMap((c) => {
            const date = (c.held_on as string | null) ?? appointments.get(c.appointment_id as string);
            return date ? [{ date, held: Boolean(c.held_on) }] : [];
          });
        const status = checkInStatus({
          months: flow.checkInMonths,
          agreedOn: first ? new Date(first.decided_at as string).toLocaleDateString("en-CA", { timeZone: zone }) : null,
          checkIns: days,
          today,
        });
        const title =
          status.state === "late"
            ? "Check-in late"
            : status.state === "soon"
              ? "Check-in due soon"
              : status.state === "confirm"
                ? "Was the check-in held?"
                : null;
        if (!title || !status.dueOn) continue;
        items.push({
          id: `growth-team:checkin:${p.id}`,
          urgency: status.state === "late" ? "red" : "orange",
          title,
          detail:
            status.state === "confirm"
              ? `${who(p)} · planned ${daysSince(status.dueOn, today)} days ago: mark it as held`
              : status.state === "late"
                ? `${who(p)} · was due ${daysSince(status.dueOn, today)} days ago`
                : `${who(p)} · due in ${daysSince(today, status.dueOn)} days`,
          action: status.state === "confirm" ? "Open" : "Plan it",
          href: `/people/growth-plans/${p.id}#check-ins`,
          due: status.dueOn,
        });
      }
    }
    return items;
  },
};
