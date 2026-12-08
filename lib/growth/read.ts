import "server-only";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { teamAccess } from "@/lib/team/links";
import { createAdminClient } from "@/lib/supabase/admin";
import { storedAnswers } from "@/lib/forms/read";
import { FILES_BUCKET, type Answers, type FileAnswer, type FormContent } from "@/lib/forms/types";
import { agreedGoalsOf, goalsChanged } from "@/lib/growth/agreement";
import {
  UUID,
  type ActionStatus,
  type Agreement,
  type AgreementStatus,
  type AgreedGoal,
  type ClosingState,
  type Goal,
  type GoalAction,
  type GoalStatus,
  type Note,
  type Plan,
  type PlanCoordinator,
  type PlanView,
} from "@/lib/growth/types";
import { actionCourses } from "./courses";

// Reading Growth Plans with the session of the person (RLS): who sees a plan is its educator, her coordinators, who
// manages the team, and who has SERVICE.ALL_DATA (the same rule as every record of a person: public.can_see_team_member).
// Tables: growth_plans, growth_goals, growth_actions, growth_notes.

type PlanRow = {
  id: string;
  educator_id: string;
  started_on: string;
  closed_on: string | null;
  closing_started_on: string | null;
  self_assessment: unknown;
  updated_at: string;
  educator: { full_name: string } | null;
};

const PLAN_COLUMNS =
  "id, educator_id, started_on, closed_on, closing_started_on, self_assessment, updated_at, educator:app_users!growth_plans_educator_id_fkey(full_name)";

/** Links (1 hour) to some files of the private bucket. Only called after the plan was read with the session of the person (RLS). */
async function linksOfFiles(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await createAdminClient().storage.from(FILES_BUCKET).createSignedUrls(paths, 3600);
  if (error) throw new Error(`Could not read the files: ${error.message}`);
  const links: Record<string, string> = {};
  for (const f of data ?? []) if (f.path && f.signedUrl) links[f.path] = f.signedUrl;
  return links;
}

/** The coordinators of some educators: educator id -> who. A coordinator link counts whatever its dates. */
async function coordinatorsOf(educatorIds: string[]): Promise<Map<string, PlanCoordinator[]>> {
  const result = new Map<string, PlanCoordinator[]>();
  if (educatorIds.length === 0) return result;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_links")
    .select("educator_id, member_id, member:app_users!team_links_member_id_fkey(full_name)")
    .eq("kind", "coordinator")
    .in("educator_id", educatorIds);
  if (error) throw new Error(`Could not read the coordinators: ${error.message}`);
  for (const l of data as unknown as {
    educator_id: string;
    member_id: string;
    member: { full_name: string } | null;
  }[]) {
    const list = result.get(l.educator_id) ?? [];
    list.push({ id: l.member_id, name: l.member?.full_name ?? "Unknown" });
    result.set(l.educator_id, list);
  }
  for (const list of result.values()) list.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}

type GoalCounts = Map<string, { total: number; achieved: number }>;

/** How many goals each plan has (the dropped ones not counted), read with the session. */
async function goalCounts(planIds: string[]): Promise<GoalCounts> {
  const counts: GoalCounts = new Map();
  if (planIds.length === 0) return counts;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_goals")
    .select("plan_id, status")
    .in("plan_id", planIds)
    .neq("status", "dropped");
  if (error) throw new Error(`Could not read the goals: ${error.message}`);
  for (const g of data as unknown as { plan_id: string; status: string }[]) {
    const c = counts.get(g.plan_id) ?? { total: 0, achieved: 0 };
    c.total += 1;
    if (g.status === "achieved") c.achieved += 1;
    counts.set(g.plan_id, c);
  }
  return counts;
}

const toPlan = (r: PlanRow, coordinators: Map<string, PlanCoordinator[]>, counts: GoalCounts): Plan => ({
  id: r.id,
  educatorId: r.educator_id,
  educatorName: r.educator?.full_name ?? "Unknown",
  coordinators: coordinators.get(r.educator_id) ?? [],
  startedOn: r.started_on,
  closedOn: r.closed_on,
  closingStartedOn: r.closing_started_on,
  status: r.closed_on ? "closed" : "open",
  selfDone: Object.keys(storedAnswers(r.self_assessment)).length > 0,
  goalsTotal: counts.get(r.id)?.total ?? 0,
  goalsAchieved: counts.get(r.id)?.achieved ?? 0,
  updatedAt: r.updated_at,
});

/** Every plan the person can see (open ones first, newest first), for the list of the coordinator. */
export async function readPlanList(): Promise<Plan[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_plans")
    .select(PLAN_COLUMNS)
    .order("started_on", { ascending: false });
  if (error) throw new Error(`Could not read the plans: ${error.message}`);
  const rows = data as unknown as PlanRow[];
  const [coordinators, counts] = await Promise.all([
    coordinatorsOf([...new Set(rows.map((r) => r.educator_id))]),
    goalCounts(rows.map((r) => r.id)),
  ]);
  return rows
    .map((r) => toPlan(r, coordinators, counts))
    .sort((a, b) => Number(a.status === "closed") - Number(b.status === "closed"));
}

/** The plans of one educator: the open one (if any) and the closed ones, newest first. */
export async function readPlansOf(educatorId: string): Promise<Plan[]> {
  if (!UUID.test(educatorId)) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_plans")
    .select(PLAN_COLUMNS)
    .eq("educator_id", educatorId)
    .order("started_on", { ascending: false });
  if (error) throw new Error(`Could not read the plans: ${error.message}`);
  const rows = data as unknown as PlanRow[];
  const [coordinators, counts] = await Promise.all([
    coordinatorsOf(rows.length ? [educatorId] : []),
    goalCounts(rows.map((r) => r.id)),
  ]);
  return rows.map((r) => toPlan(r, coordinators, counts));
}

/** One plan with its goals, actions and notes. null = not found or not theirs to see. */
export async function readPlan(planId: string, me: CurrentUser): Promise<PlanView | null> {
  if (!UUID.test(planId) || !me.service) return null;
  const supabase = await createClient();
  const [plan, goals, actions, notes, agreementRows, signatureRows, closingRows] = await Promise.all([
    supabase.from("growth_plans").select(PLAN_COLUMNS).eq("id", planId).maybeSingle(),
    supabase
      .from("growth_goals")
      .select("id, plan_id, title, area, source_key, status, due_on, created_at, carried_from, carry")
      .eq("plan_id", planId)
      .order("created_at"),
    supabase
      .from("growth_actions")
      .select("id, goal_id, title, status, due_on, done_on, suggested_by, suggested_by_name")
      .eq("plan_id", planId)
      .order("created_at"),
    supabase
      .from("growth_notes")
      .select("id, plan_id, goal_id, checkin_id, action_id, author_id, author_name, body, files, created_at")
      .eq("plan_id", planId)
      .order("created_at"),
    supabase
      .from("growth_agreements")
      .select("id, number, status, educator_name, sent_at, decided_by_name, decided_at, comment, goals_snapshot")
      .eq("plan_id", planId)
      .order("number"),
    // The drawings are read through a database function that checks who may see the plan.
    supabase.rpc("growth_agreement_signatures", { p_plan: planId }),
    supabase.rpc("growth_closing_signatures", { p_plan: planId }),
  ]);
  if (plan.error) throw new Error(`Could not read the plan: ${plan.error.message}`);
  if (!plan.data) return null;
  for (const r of [goals, actions, notes, agreementRows, signatureRows, closingRows])
    if (r.error) throw new Error(`Could not read the plan: ${r.error.message}`);

  const row = plan.data as unknown as PlanRow;
  const [coordinators, access, open] = await Promise.all([
    coordinatorsOf([row.educator_id]),
    teamAccess(row.educator_id),
    row.closed_on
      ? supabase.from("growth_plans").select("id").eq("educator_id", row.educator_id).is("closed_on", null).limit(1)
      : null,
  ]);
  const openElsewhere = Boolean(open?.data?.length);

  type ActionRow = {
    id: string;
    goal_id: string;
    title: string;
    status: ActionStatus;
    due_on: string | null;
    done_on: string | null;
    suggested_by: string | null;
    suggested_by_name: string | null;
  };
  const courses = await actionCourses(planId, row.educator_id, me.service.id);
  const actionsByGoal = new Map<string, GoalAction[]>();
  for (const a of (actions.data ?? []) as ActionRow[]) {
    const list = actionsByGoal.get(a.goal_id) ?? [];
    list.push({
      id: a.id,
      goalId: a.goal_id,
      title: a.title,
      status: a.status,
      dueOn: a.due_on,
      doneOn: a.done_on,
      suggestedBy: a.suggested_by,
      suggestedByName: a.suggested_by_name,
      course: courses.byAction.get(a.id),
    });
    actionsByGoal.set(a.goal_id, list);
  }

  type GoalRow = {
    id: string;
    plan_id: string;
    title: string;
    area: string | null;
    source_key: string | null;
    status: GoalStatus;
    due_on: string | null;
    created_at: string;
    carried_from: string | null;
    carry: boolean;
  };
  type NoteRow = {
    id: string;
    plan_id: string;
    goal_id: string | null;
    checkin_id: string | null;
    action_id: string | null;
    files: FileAnswer[] | null;
    author_id: string;
    author_name: string;
    body: string;
    created_at: string;
  };

  const openGoals = ((goals.data ?? []) as GoalRow[]).filter((g) => g.status !== "dropped");
  const drawings = new Map<string, string>();
  for (const s of (signatureRows.data ?? []) as {
    agreement_id: string;
    side: "educator" | "coordinator";
    image: string;
  }[]) {
    drawings.set(`${s.agreement_id}:${s.side}`, s.image);
  }
  const agreements = (
    (agreementRows.data ?? []) as {
      id: string;
      number: number;
      status: AgreementStatus;
      educator_name: string;
      sent_at: string;
      decided_by_name: string | null;
      decided_at: string | null;
      comment: string | null;
      goals_snapshot: unknown;
    }[]
  ).map((a): Agreement => ({
    id: a.id,
    number: a.number,
    status: a.status,
    sentAt: a.sent_at,
    educatorName: a.educator_name,
    educatorSignature: drawings.get(`${a.id}:educator`) ?? null,
    decidedByName: a.decided_by_name,
    decidedAt: a.decided_at,
    comment: a.comment,
    coordinatorSignature: drawings.get(`${a.id}:coordinator`) ?? null,
    goals: Array.isArray(a.goals_snapshot) ? (a.goals_snapshot as AgreedGoal[]) : [],
  }));
  const closing: ClosingState = { educator: null, coordinator: null };
  for (const s of (closingRows.data ?? []) as {
    side: "educator" | "coordinator";
    signer_name: string;
    signed_at: string;
    image: string;
  }[]) {
    closing[s.side] = {
      name: s.signer_name,
      signedAt: s.signed_at,
      image: s.image,
    };
  }
  const firstAgreed = agreements.find((a) => a.status === "agreed");
  const lastAgreed = [...agreements].reverse().find((a) => a.status === "agreed");
  const waitingRound = agreements.find((a) => a.status === "waiting");
  const waiting = Boolean(waitingRound);
  const goalList = ((goals.data ?? []) as GoalRow[]).map((g): Goal => ({
    id: g.id,
    planId: g.plan_id,
    title: g.title,
    area: g.area,
    sourceKey: g.source_key,
    status: g.status,
    dueOn: g.due_on,
    createdAt: g.created_at,
    carried: g.carried_from !== null,
    carry: g.carry,
    actions: actionsByGoal.get(g.id) ?? [],
  }));
  return {
    ...toPlan(
      row,
      coordinators,
      new Map([
        [
          row.id,
          {
            total: openGoals.length,
            achieved: openGoals.filter((g) => g.status === "achieved").length,
          },
        ],
      ]),
    ),
    goals: goalList,
    notes: ((notes.data ?? []) as NoteRow[]).map((n): Note => ({
      id: n.id,
      planId: n.plan_id,
      goalId: n.goal_id,
      checkInId: n.checkin_id,
      actionId: n.action_id,
      files: Array.isArray(n.files) ? n.files : [],
      authorId: n.author_id,
      authorName: n.author_name,
      body: n.body,
      createdAt: n.created_at,
    })),
    serviceId: me.service.id,
    courseChoices: courses.choices,
    fileLinks: await linksOfFiles(
      ((notes.data ?? []) as NoteRow[]).flatMap((n) => (Array.isArray(n.files) ? n.files.map((f) => f.path) : [])),
    ),
    canEdit: access === "edit" && !row.closed_on,
    mine: row.educator_id === me.id,
    agreements,
    // While a round waits, what counts is that round (the plan the coordinator is about to sign); otherwise the last agreed.
    goalsChangedSinceAgreement:
      (waitingRound ?? lastAgreed) ? goalsChanged(agreedGoalsOf(goalList), (waitingRound ?? lastAgreed)!.goals) : false,
    canDecideAgreement: waiting && access === "edit" && row.educator_id !== me.id && !row.closed_on,
    // The day (of the service) the first agreement was accepted: the check-ins count from it.
    agreedOn: firstAgreed?.decidedAt
      ? new Date(firstAgreed.decidedAt).toLocaleDateString("en-CA", {
          timeZone: timeZoneOf(me),
        })
      : null,
    closing,
    canManage: access === "edit" && row.educator_id !== me.id,
    canStartNext: Boolean(row.closed_on) && access === "edit" && !openElsewhere,
  };
}

/**
 * How the areas were rated when the last plan closed, to start the self-assessment of this one with them (Irene,
 * 08/12/2026). They are not kept in this plan until its self-assessment is saved, so it still counts as not done.
 */
export async function readLastRatings(planId: string, form: FormContent): Promise<Answers> {
  const supabase = await createClient();
  const plan = await supabase.from("growth_plans").select("previous_plan_id").eq("id", planId).maybeSingle();
  if (plan.error) throw new Error(`Could not read the plan: ${plan.error.message}`);
  if (!plan.data?.previous_plan_id) return {};
  const last = await supabase
    .from("growth_plans")
    .select("closing_review")
    .eq("id", plan.data.previous_plan_id as string)
    .maybeSingle();
  if (last.error) throw new Error(`Could not read the last plan: ${last.error.message}`);
  const closing = storedAnswers(last.data?.closing_review);
  const ratings: Answers = {};
  for (const f of form.sections.flatMap((s) => s.fields)) {
    if (f.type === "rating" && closing[f.key] !== undefined) ratings[f.key] = closing[f.key];
  }
  return ratings;
}

/** The educators of the service the person may start a plan for, with no open plan: for "Start a plan". */
export async function educatorsWithoutOpenPlan(serviceId: string): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const [educators, open] = await Promise.all([
    supabase
      .from("app_users")
      .select("id, full_name, user_roles!inner(role_code)")
      .eq("service_id", serviceId)
      .neq("status", "archived")
      .eq("user_roles.role_code", "EDUCATOR")
      .order("full_name"),
    supabase.from("growth_plans").select("educator_id").is("closed_on", null),
  ]);
  if (educators.error) throw new Error(`Could not read the educators: ${educators.error.message}`);
  if (open.error) throw new Error(`Could not read the plans: ${open.error.message}`);
  const busy = new Set((open.data ?? []).map((p) => p.educator_id as string));
  const free = (educators.data as unknown as { id: string; full_name: string }[]).filter((e) => !busy.has(e.id));
  // Only the ones the person may change (their own coordinated educators, or all for who manages the team).
  const access = await Promise.all(free.map((e) => teamAccess(e.id)));
  return free.filter((_, i) => access[i] === "edit").map((e) => ({ id: e.id, name: e.full_name }));
}
