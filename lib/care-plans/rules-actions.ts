"use server";

import { refresh } from "next/cache";
import { AUTH } from "@/lib/auth/codes";
import { getCurrentUser, hasAuth } from "@/lib/auth/current-user";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { builtPlanKinds, planKind } from "@/lib/care-plans/kinds";
import { frameFor, isMissing, NOT_SET_UP } from "@/lib/care-plans/read";
import { defaultRules, sameRules, signaturesFixed, type PlanRules } from "@/lib/care-plans/rules";

// Plan rules (docs/base-reglas-planes.md; Irene, 19/12/2026): the Service Admin saves, per kind, who can start the plan and
// who signs it. A kind whose rules are the defaults has no row: it keeps following the design and the code.

export type RulesInput = {
  kind: string;
  educatorStarts: boolean;
  needsApproval: boolean;
  sign: { parent: boolean; educator: boolean; service: boolean };
};

export async function savePlanRules(rows: RulesInput[]): Promise<ActionResult> {
  const me = await getCurrentUser();
  if (!me?.service || !hasAuth(me, AUTH.MASTER_DATA_PLAN_RULES)) return fail("You can't do this.");
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > builtPlanKinds().length) return fail("Nothing to save.");
  const admin = createAdminClient();
  const service = me.service.id;

  for (const r of rows) {
    const kind = planKind(r?.kind);
    if (!kind) return fail("This document does not exist.");
    if (typeof r.educatorStarts !== "boolean" || typeof r.needsApproval !== "boolean" || !r.sign || [r.sign.parent, r.sign.educator, r.sign.service].some((v) => typeof v !== "boolean")) {
      return fail("Something is wrong in the rules of " + kind.label + ".");
    }
    const frame = await frameFor(kind, service);
    const standard = defaultRules(kind, frame);
    // Parent Requirements: the one who writes it signs when sending it, so Parent and Educator are not a choice there.
    const sign = signaturesFixed(kind) ? { parent: true, educator: true, service: r.sign.service } : { ...r.sign, parent: r.sign.parent && !kind.noParent };
    if (!sign.parent && !sign.educator && !sign.service) return fail(`${kind.label}: somebody has to sign it.`);
    // Approval is only for what the educator writes, and not in Parent Requirements (its own sheet: the one who writes it signs).
    const needsApproval = r.needsApproval && r.educatorStarts && !kind.acknowledgement;
    const next: PlanRules = { educatorStarts: r.educatorStarts, needsApproval, sign };

    if (sameRules(next, standard)) {
      const { error } = await admin.from("care_plan_rules").delete().eq("service_id", service).eq("kind", kind.key);
      if (error) return fail(isMissing(error) ? NOT_SET_UP : `Could not save: ${error.message}`);
      continue;
    }
    const { error } = await admin.from("care_plan_rules").upsert(
      {
        service_id: service,
        kind: kind.key,
        educator_starts: next.educatorStarts,
        needs_approval: next.needsApproval,
        sign_parent: sign.parent,
        sign_educator: sign.educator,
        sign_service: sign.service,
        updated_by: me.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "service_id,kind" },
    );
    if (error) return fail(isMissing(error) ? NOT_SET_UP : `Could not save: ${error.message}`);
  }
  refresh();
  return ok("Saved. New plans and new versions use these rules; plans in progress keep theirs.");
}
