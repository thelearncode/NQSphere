import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { readContent } from "@/lib/forms/content";
import { formKind } from "@/lib/forms/kinds";
import type { FormContent } from "@/lib/forms/types";
import { hashToken, looksLikeToken } from "@/lib/growth/feedback-token";

// What the public page of a parent reads (/feedback/<code>; docs/base-growth-plan.md, point 5). No login: the code is the key,
// and it is looked for by its hash with the service key. Only what the parent needs comes out: the form, the name of the
// educator and of the coordinator, and the service. Never the name of a child, nor the answers of anybody.

export type PublicRequest = {
  requestId: string;
  serviceId: string;
  educator: string;
  coordinator: string;
  service: string;
  /** YYYY-MM-DD. */
  closesOn: string;
  form: FormContent;
};

export type PublicLookup = { found: PublicRequest } | { problem: "invalid" | "answered" };

type Row = {
  id: string;
  service_id: string;
  answered_at: string | null;
  round: {
    status: "open" | "closed";
    closes_on: string;
    form: unknown;
    created_by_name: string;
    plan: { educator: { full_name: string } | null } | null;
  } | null;
};

export async function lookupFeedbackLink(token: string): Promise<PublicLookup> {
  if (!looksLikeToken(token)) return { problem: "invalid" };
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("growth_feedback_requests")
    .select(
      "id, service_id, answered_at, round:growth_feedback_rounds(status, closes_on, form, created_by_name, plan:growth_plans(educator:app_users!growth_plans_educator_id_fkey(full_name)))",
    )
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw new Error(`Could not read the link: ${error.message}`);
  const row = data as unknown as Row | null;
  // A closed round, a plan that no longer exists, or a code nobody has: the same answer, so nothing is revealed.
  if (!row?.round || row.round.status !== "open" || !row.round.plan?.educator) return { problem: "invalid" };
  if (row.answered_at) return { problem: "answered" };
  const service = await admin.from("services").select("name").eq("id", row.service_id).maybeSingle();
  return {
    found: {
      requestId: row.id,
      serviceId: row.service_id,
      educator: row.round.plan.educator.full_name,
      coordinator: row.round.created_by_name,
      service: (service.data?.name as string | undefined) ?? "",
      closesOn: row.round.closes_on,
      form: readContent(formKind("growth_family")!, row.round.form),
    },
  };
}
