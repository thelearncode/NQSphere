"use server";

import { refresh } from "next/cache";
import { getCurrentUser, timeZoneOf } from "@/lib/auth/current-user";
import { todayIn } from "@/lib/time-zones";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { teamAccess } from "@/lib/team/links";
import { readContent } from "@/lib/forms/content";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import { answerText } from "@/lib/forms/answers";
import { formKind } from "@/lib/forms/kinds";
import { MAX_FILE_BYTES, MAX_FILES_PER_FIELD, type FileAnswer } from "@/lib/forms/types";
import { LIMITS, UUID, type ActionStatus, type GoalStatus } from "@/lib/growth/types";
import { denied, writablePlan, type Writable } from "@/lib/growth/writable";
import { courseInfos } from "@/lib/training/read";

// What a person does in a Growth Plan (docs/base-growth-plan.md). Who may change a plan: its educator, her coordinators
// and who manages the team (the same rule as every record of a person, public.can_edit_team_member); the database
// checks it again (RLS), this is the first check and gives the message. A closed plan is only read.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const GOAL_STATUS: GoalStatus[] = ["draft", "active", "achieved", "dropped"];

/** An empty text is "no date"; anything else must be a real date. */
function dateOrNull(raw: string | null | undefined): { value: string | null } | { error: string } {
  const v = (raw ?? "").trim();
  if (!v) return { value: null };
  return DATE.test(v) && !Number.isNaN(Date.parse(v)) ? { value: v } : { error: "That is not a valid date." };
}

/** The plan of a goal, as writablePlan. */
async function writableGoal(goalId: string): Promise<(Writable & { planId: string }) | { error: string }> {
  if (!UUID.test(goalId)) return { error: "Goal not found." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("growth_goals").select("plan_id").eq("id", goalId).maybeSingle();
  if (error) return { error: `Could not read the goal: ${error.message}` };
  if (!data) return { error: "Goal not found." };
  const plan = await writablePlan(data.plan_id as string);
  return "error" in plan ? plan : { ...plan, planId: data.plan_id as string };
}

/**
 * Starts the plan of an educator: the educator themself, or their coordinator for them. One open plan per educator. The plan
 * keeps a copy of the self-assessment form of the service as it is today: changing the form later does not touch a plan
 * already started (docs/base-growth-plan.md, point 2).
 */
export async function startPlan(educatorId: string): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service) return fail("You can't do this.");
  if (!UUID.test(educatorId)) return fail("Educator not found.");
  if ((await teamAccess(educatorId)) !== "edit") return fail("You can't start a plan for this person.");

  const form = await effectiveForm("growth_self", me.service.id);
  const supabase = await createClient();
  // The last plan of the educator, if it was closed: the unfinished goals ticked in its closing review come into this one,
  // each with its open actions (Irene, 08/12/2026; docs/base-growth-plan.md).
  const { data: last, error: lastError } = await supabase
    .from("growth_plans")
    .select("id")
    .eq("educator_id", educatorId)
    .not("closed_on", "is", null)
    .order("closed_on", { ascending: false })
    .order("started_on", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) return fail(`Could not read the last plan: ${lastError.message}`);
  const { data: created, error } = await supabase
    .from("growth_plans")
    .insert({
      service_id: me.service.id,
      educator_id: educatorId,
      // The day of the service (Perth is not the day of the database).
      started_on: todayIn(timeZoneOf(me)),
      self_form: form.content,
      previous_plan_id: last?.id ?? null,
      created_by: me.id,
      updated_by: me.id,
    })
    .select("id")
    .single();
  if (error?.code === "23505") return fail("There is already an open plan for this educator.");
  if (error || !created)
    return fail(denied(error?.code, `Could not start the plan: ${error?.message ?? "unknown error"}`));

  let carried = 0;
  if (last) {
    const { data: goals, error: goalsError } = await supabase
      .from("growth_goals")
      .select("id, title, area, source_key, status, due_on")
      .eq("plan_id", last.id as string)
      .in("status", ["draft", "active"])
      .eq("carry", true)
      .order("created_at");
    if (goalsError) return fail(`The plan started, but its goals could not be read: ${goalsError.message}`);
    if (goals && goals.length > 0) {
      // They come as they were (a draft stays a draft). The new plan is agreed again, from the start.
      const { data: made, error: carryError } = await supabase
        .from("growth_goals")
        .insert(
          goals.map((g) => ({
            service_id: me.service!.id,
            plan_id: created.id,
            title: g.title,
            area: g.area,
            // From a rated area: the new self-assessment then says "In the plan" instead of offering it again.
            source_key: g.area ? g.source_key : null,
            status: g.status,
            due_on: g.due_on,
            carried_from: g.id,
            created_by: me.id,
          })),
        )
        .select("id, carried_from");
      if (carryError)
        return fail(`The plan started, but the unfinished goals could not be carried over: ${carryError.message}`);
      carried = goals.length;

      // Their actions still open (going or stuck). Done ones, notes and evidence stay in the closed plan.
      const newGoal = new Map((made ?? []).map((g) => [g.carried_from as string, g.id as string]));
      const { data: actions, error: actionsError } = await supabase
        .from("growth_actions")
        .select("*")
        .in("goal_id", [...newGoal.keys()])
        .in("status", ["todo", "stuck"])
        .order("created_at");
      if (actionsError)
        return fail(`The plan started, but the open actions could not be read: ${actionsError.message}`);
      if (actions && actions.length > 0) {
        const { error: copyError } = await supabase.from("growth_actions").insert(
          actions.map((a) => ({
            title: a.title,
            status: a.status,
            due_on: a.due_on,
            suggested_by: a.suggested_by,
            suggested_by_name: a.suggested_by_name,
            ...(a.course_id ? { course_id: a.course_id } : {}),
            service_id: me.service!.id,
            plan_id: created.id,
            goal_id: newGoal.get(a.goal_id as string),
            created_by: me.id,
          })),
        );
        if (copyError)
          return fail(`The plan started, but the open actions could not be carried over: ${copyError.message}`);
      }
    }
  }
  refresh();
  return ok(
    carried > 0
      ? `Plan started. ${carried === 1 ? "1 unfinished goal" : `${carried} unfinished goals`} came from the last plan.`
      : "Plan started.",
  );
}

/**
 * Which unfinished goals go into the next plan (closing review). The ticked ones are sent; the other unfinished ones are
 * unticked. Fixed once the educator signs: the database refuses a change then.
 */
export async function setGoalsForNextPlan(planId: string, goalIds: string[]): Promise<ActionResult> {
  const w = await writablePlan(planId);
  if ("error" in w) return fail(w.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_goals")
    .select("id, carry")
    .eq("plan_id", planId)
    .in("status", ["draft", "active"]);
  if (error) return fail(`Could not read the goals: ${error.message}`);
  const ticked = new Set(goalIds);
  for (const carry of [true, false]) {
    const ids = (data ?? []).filter((g) => ticked.has(g.id as string) === carry && g.carry !== carry).map((g) => g.id);
    if (ids.length === 0) continue;
    const { error: saveError } = await supabase.from("growth_goals").update({ carry }).in("id", ids);
    if (saveError) return fail(denied(saveError.code, `Could not save the goals: ${saveError.message}`));
  }
  refresh();
  return ok("Saved.");
}

export async function addGoal(planId: string, input: { title: string; dueOn?: string }): Promise<ActionResult> {
  const w = await writablePlan(planId);
  if ("error" in w) return fail(w.error);
  const title = input.title.trim();
  if (!title) return fail("Write the goal.");
  if (title.length > LIMITS.title) return fail(`The goal is too long (at most ${LIMITS.title} characters).`);
  const due = dateOrNull(input.dueOn);
  if ("error" in due) return fail(due.error);
  const supabase = await createClient();
  const { error } = await supabase.from("growth_goals").insert({
    service_id: w.serviceId,
    plan_id: planId,
    title,
    status: "active",
    due_on: due.value,
    created_by: w.me.id,
  });
  if (error) return fail(denied(error.code, `Could not add the goal: ${error.message}`));
  refresh();
  return ok("Goal added.");
}

/**
 * "Add to my plan" / "Add as a goal" under an answer of the self-assessment: a draft goal made from that answer (a text
 * question marked In my plan, or a quality area rated Improving). The title is made here, from the saved answer, never
 * taken from the screen. Once per question.
 */
export async function takeIntoPlan(planId: string, questionKey: string): Promise<ActionResult> {
  const w = await writablePlan(planId);
  if ("error" in w) return fail(w.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_plans")
    .select("self_assessment, self_form")
    .eq("id", planId)
    .maybeSingle();
  if (error || !data) return fail("Could not read the self-assessment.");
  const kind = formKind("growth_self");
  if (!kind) return fail("The form does not exist.");
  const content = data.self_form
    ? readContent(kind, data.self_form)
    : (await effectiveForm("growth_self", w.serviceId)).content;
  const field = content.sections.flatMap((s) => s.fields).find((f) => f.key === questionKey);
  const answers = storedAnswers(data.self_assessment);
  const answer = field ? answers[field.key] : undefined;
  if (!field || answer === undefined) return fail("There is no answer to add yet. Save the self-assessment first.");

  let title: string;
  if (field.type === "rating") {
    if (!field.offerGoal || answer !== "improving") return fail("This area is not offered as a goal.");
    title = `Work on ${field.label.replace(/^\d+\s+/, "")}`;
  } else if (field.inPlan && (field.type === "short_text" || field.type === "long_text")) {
    title = answerText(field, answer).replace(/\s+/g, " ").trim();
  } else {
    return fail("This question can't be taken into the plan.");
  }
  const { error: insertError } = await supabase.from("growth_goals").insert({
    service_id: w.serviceId,
    plan_id: planId,
    title: title.slice(0, LIMITS.title),
    area: field.qa ?? null,
    source_key: field.key,
    status: "draft",
    created_by: w.me.id,
  });
  if (insertError?.code === "23505") return fail("It is already in the plan.");
  if (insertError) return fail(denied(insertError.code, `Could not add it: ${insertError.message}`));
  refresh();
  return ok("Added to the plan as a draft goal.");
}

export async function updateGoal(
  goalId: string,
  input: { title?: string; dueOn?: string | null; status?: GoalStatus },
): Promise<ActionResult> {
  const w = await writableGoal(goalId);
  if ("error" in w) return fail(w.error);
  const changes: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (input.title !== undefined) {
    const title = input.title.trim();
    if (!title) return fail("Write the goal.");
    if (title.length > LIMITS.title) return fail(`The goal is too long (at most ${LIMITS.title} characters).`);
    changes.title = title;
  }
  if (input.dueOn !== undefined) {
    const due = dateOrNull(input.dueOn);
    if ("error" in due) return fail(due.error);
    changes.due_on = due.value;
  }
  if (input.status !== undefined) {
    if (!GOAL_STATUS.includes(input.status)) return fail("That status does not exist.");
    changes.status = input.status;
  }
  const supabase = await createClient();
  const { error } = await supabase.from("growth_goals").update(changes).eq("id", goalId);
  if (error) return fail(denied(error.code, `Could not save the goal: ${error.message}`));
  refresh();
  return ok("Goal saved.");
}

/** A goal with no actions and no notes (a draft made by mistake). Otherwise it is dropped, not deleted: the plan keeps its history. */
/**
 * Any goal can be deleted, with its actions, unless something was written about it (notes, updates, evidence): that is the
 * record of what was said and done, and the goal is marked as Dropped instead (Irene, 08/12/2026).
 */
export async function deleteGoal(goalId: string): Promise<ActionResult> {
  const w = await writableGoal(goalId);
  if ("error" in w) return fail(w.error);
  const supabase = await createClient();
  const written = "This goal has notes or updates: mark it as Dropped instead of deleting it.";
  const actions = await supabase.from("growth_actions").select("id").eq("goal_id", goalId);
  if (actions.error) return fail(`Could not read the actions: ${actions.error.message}`);
  const ids = (actions.data ?? []).map((a) => a.id as string);
  // Checked before anything is removed, so a goal is never left without its actions.
  const [ofGoal, ofActions] = await Promise.all([
    supabase.from("growth_notes").select("id").eq("goal_id", goalId).limit(1),
    ids.length ? supabase.from("growth_notes").select("id").in("action_id", ids).limit(1) : null,
  ]);
  if (ofGoal.error || ofActions?.error) return fail("Could not check the notes of the goal.");
  if (ofGoal.data?.length || ofActions?.data?.length) return fail(written);
  if (ids.length) {
    const removed = await supabase.from("growth_actions").delete().eq("goal_id", goalId);
    if (removed.error)
      return fail(denied(removed.error.code, `Could not delete the actions: ${removed.error.message}`));
  }
  const { error } = await supabase.from("growth_goals").delete().eq("id", goalId);
  if (error?.code === "23503") return fail(written);
  if (error) return fail(denied(error.code, `Could not delete the goal: ${error.message}`));
  refresh();
  return ok("Goal deleted.");
}

/**
 * An action of a goal. If it is the educator who adds it, it is theirs (to do). If it is somebody else (the coordinator),
 * it is a suggestion the educator accepts or declines with one click (docs/base-growth-plan.md, point 1).
 */
export async function addAction(
  goalId: string,
  input: { title: string; dueOn?: string; courseId?: string },
): Promise<ActionResult> {
  const w = await writableGoal(goalId);
  if ("error" in w) return fail(w.error);
  const title = input.title.trim();
  if (!title) return fail("Write the action.");
  if (title.length > LIMITS.title) return fail(`The action is too long (at most ${LIMITS.title} characters).`);
  const due = dateOrNull(input.dueOn);
  if ("error" in due) return fail(due.error);
  const theirs = w.me.id === w.educatorId;
  // Only a course the service has can be the action.
  if (input.courseId && !(await courseInfos(w.serviceId)).some((c) => c.id === input.courseId))
    return fail("That course is not available.");
  const supabase = await createClient();
  const { error } = await supabase.from("growth_actions").insert({
    ...(input.courseId ? { course_id: input.courseId } : {}),
    service_id: w.serviceId,
    plan_id: w.planId,
    goal_id: goalId,
    title,
    status: theirs ? "todo" : "suggested",
    due_on: due.value,
    suggested_by: theirs ? null : w.me.id,
    suggested_by_name: theirs ? null : w.me.profile.fullName,
    created_by: w.me.id,
  });
  if (error) return fail(denied(error.code, `Could not add the action: ${error.message}`));
  refresh();
  return ok(theirs ? "Action added." : "Suggestion sent to the educator.");
}

/** Tick an action done, take it back, accept a suggestion (to do) or decline it. */
export async function setActionStatus(actionId: string, status: ActionStatus): Promise<ActionResult> {
  if (!UUID.test(actionId)) return fail("Action not found.");
  if (!["todo", "done", "declined"].includes(status)) return fail("That status does not exist.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_actions")
    .select("goal_id, status")
    .eq("id", actionId)
    .maybeSingle();
  if (error || !data) return fail("Action not found.");
  const w = await writableGoal(data.goal_id as string);
  if ("error" in w) return fail(w.error);
  // Only the educator answers a suggestion: it is their plan to do.
  if (data.status === "suggested" && w.me.id !== w.educatorId)
    return fail("Only the educator accepts or declines a suggestion.");
  const today = todayIn(timeZoneOf(w.me));
  const { error: updateError } = await supabase
    .from("growth_actions")
    .update({
      status,
      done_on: status === "done" ? today : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", actionId);
  if (updateError) return fail(denied(updateError.code, `Could not save the action: ${updateError.message}`));
  refresh();
  return ok(status === "done" ? "Action done." : status === "declined" ? "Suggestion declined." : "Saved.");
}

const UPDATE_STATUS: ActionStatus[] = ["todo", "done", "stuck"];
/** What the note says when only the status changed. */
const STATUS_NOTE: Partial<Record<ActionStatus, string>> = {
  todo: "Marked as going.",
  done: "Marked as done.",
  stuck: "Marked as stuck.",
};

/**
 * The update of an open action, from a check-in (checkInId) or from the action itself (docs/base-growth-plan.md, "Seguimiento
 * de acciones", Irene, 06/12/2026): where it stands (done, going = to do, stuck) and what happened. It is written once, on
 * the action; the goal shows it too, tagged with the check-in. The text becomes a note that points to the action.
 */
export async function updateAction(
  actionId: string,
  input: { status: ActionStatus; body: string; checkInId: string | null; files?: FileAnswer[] },
): Promise<ActionResult> {
  if (!UUID.test(actionId)) return fail("Action not found.");
  if (!UPDATE_STATUS.includes(input.status)) return fail("That status does not exist.");
  const text = input.body.trim();
  if (text.length > LIMITS.note) return fail(`The note is too long (at most ${LIMITS.note} characters).`);
  if (input.checkInId !== null && !UUID.test(input.checkInId)) return fail("Check-in not found.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growth_actions")
    .select("goal_id, plan_id, status")
    .eq("id", actionId)
    .maybeSingle();
  if (error || !data) return fail("Action not found.");
  const w = await writableGoal(data.goal_id as string);
  if ("error" in w) return fail(w.error);
  if (!UPDATE_STATUS.includes(data.status as ActionStatus)) return fail("Answer the suggestion first.");
  // Evidence: certificates, photos of what was done (Irene, 07/12/2026). Files alone are a valid update.
  const evidence = checkFiles(input.files ?? [], w.serviceId);
  if (typeof evidence === "string") return fail(evidence);
  const changed = data.status !== input.status;
  if (!changed && !text && evidence.length === 0)
    return fail("Change where it stands, write what happened or attach evidence.");
  if (input.checkInId !== null) {
    // Only a check-in that happened (and of this plan).
    const { data: c } = await supabase
      .from("growth_checkins")
      .select("held_on")
      .eq("id", input.checkInId)
      .eq("plan_id", w.planId)
      .maybeSingle();
    if (!c) return fail("Check-in not found.");
    if (!c.held_on) return fail("Update the actions once the check-in has happened.");
  }
  if (changed) {
    const { error: updateError } = await supabase
      .from("growth_actions")
      .update({
        status: input.status,
        done_on: input.status === "done" ? todayIn(timeZoneOf(w.me)) : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", actionId);
    if (updateError) return fail(denied(updateError.code, `Could not save the action: ${updateError.message}`));
  }
  // Every update leaves a note, also a change of status alone (Irene, 08/12/2026: an action marked done in a check-in did not
  // show in it): the note is what ties the update to the check-in.
  if (changed || text || evidence.length > 0) {
    const { error: noteError } = await supabase.from("growth_notes").insert({
      service_id: w.serviceId,
      plan_id: w.planId,
      goal_id: null,
      checkin_id: input.checkInId,
      action_id: actionId,
      files: evidence,
      author_id: w.me.id,
      author_name: w.me.profile.fullName,
      body: text || (changed ? STATUS_NOTE[input.status] : "Evidence attached."),
    });
    if (noteError)
      return fail(
        denied(
          noteError.code,
          `${changed ? "The action was saved, but the" : "The"} note could not be added: ${noteError.message}`,
        ),
      );
  }
  refresh();
  return ok("Saved.");
}

export async function deleteAction(actionId: string): Promise<ActionResult> {
  if (!UUID.test(actionId)) return fail("Action not found.");
  const supabase = await createClient();
  const { data } = await supabase.from("growth_actions").select("goal_id").eq("id", actionId).maybeSingle();
  if (!data) return fail("Action not found.");
  const w = await writableGoal(data.goal_id as string);
  if ("error" in w) return fail(w.error);
  const { error } = await supabase.from("growth_actions").delete().eq("id", actionId);
  if (error?.code === "23503") return fail("This action has updates written in it: it can't be deleted.");
  if (error) return fail(denied(error.code, `Could not delete the action: ${error.message}`));
  refresh();
  return ok("Action deleted.");
}

/**
 * A note in the thread of a goal (or of the whole plan). Both write; it says who and when and is never edited or
 * deleted: it is the record of what was said (docs/base-growth-plan.md, point 1).
 */
/** The files of a note, checked: of this service, in the bucket of the forms, not too many or too big. A text = why not. */
function checkFiles(raw: unknown, serviceId: string): FileAnswer[] | string {
  if (!Array.isArray(raw)) return [];
  if (raw.length > MAX_FILES_PER_FIELD) return `At most ${MAX_FILES_PER_FIELD} files in a note.`;
  const files: FileAnswer[] = [];
  for (const f of raw) {
    const r = typeof f === "object" && f !== null ? (f as Record<string, unknown>) : {};
    const path = typeof r.path === "string" ? r.path : "";
    if (!path.startsWith(`${serviceId}/`) || path.includes("..") || path.length > 400) return "A file is not valid.";
    const size = typeof r.size === "number" && r.size >= 0 ? r.size : 0;
    if (size > MAX_FILE_BYTES) return "A file is too big.";
    files.push({
      path,
      name: (typeof r.name === "string" ? r.name : "file").slice(0, 200),
      size,
      type: (typeof r.type === "string" ? r.type : "").slice(0, 100),
    });
  }
  return files;
}

export async function addNote(
  planId: string,
  goalId: string | null,
  body: string,
  checkInId: string | null = null,
  files: FileAnswer[] = [],
): Promise<ActionResult> {
  const w = await writablePlan(planId);
  if ("error" in w) return fail(w.error);
  const text = body.trim();
  if (!text) return fail("Write the note.");
  if (text.length > LIMITS.note) return fail(`The note is too long (at most ${LIMITS.note} characters).`);
  if (goalId !== null && !UUID.test(goalId)) return fail("Goal not found.");
  if (checkInId !== null && (goalId !== null || !UUID.test(checkInId))) return fail("Check-in not found.");
  const evidence = checkFiles(files, w.serviceId);
  if (typeof evidence === "string") return fail(evidence);
  const supabase = await createClient();
  if (checkInId !== null) {
    // Only a check-in that happened (and of this plan) gets notes.
    const { data: c } = await supabase
      .from("growth_checkins")
      .select("held_on")
      .eq("id", checkInId)
      .eq("plan_id", planId)
      .maybeSingle();
    if (!c) return fail("Check-in not found.");
    if (!c.held_on) return fail("Write notes once the check-in has happened.");
  }
  const { error } = await supabase.from("growth_notes").insert({
    service_id: w.serviceId,
    plan_id: planId,
    goal_id: goalId,
    checkin_id: checkInId,
    files: evidence,
    author_id: w.me.id,
    author_name: w.me.profile.fullName,
    body: text,
  });
  if (error) return fail(denied(error.code, `Could not add the note: ${error.message}`));
  refresh();
  return ok("Note added.");
}
