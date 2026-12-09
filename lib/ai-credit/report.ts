import "server-only";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { createAdminClient } from "@/lib/supabase/admin";
import { usdToAud } from "./fx";
import { AI_MODELS, costUsd, type AiModel } from "./price";
import { buildAiUse, type AiUse } from "./usage";

// Every use of the AI, with what was charged and what it cost NQSphere (Irene, 09/12/2026). Only for a page that has
// already checked PLATFORM.BILLING.MANAGE: it reads everybody's.

const LIMIT = 2000;

/** `costsReady` false while the table of costs is not in the database. null: the uses could not be read. */
export async function readAiUses(me: CurrentUser): Promise<{ costsReady: boolean; uses: AiUse[] } | null> {
  const db = createAdminClient();
  const [movements, costs, rate] = await Promise.all([
    db
      .from("ai_credit_movements")
      .select("id, user_id, reference, amount_cents, pending, description, shortfall_cents, model, input_tokens, output_tokens, created_at")
      .eq("kind", "use")
      .order("id", { ascending: false })
      .limit(LIMIT),
    db
      .from("ai_use_costs")
      .select("reference, cost_usd, usd_to_aud, answered_by, cut")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    usdToAud(),
  ]);
  if (movements.error) {
    console.error(`[ai-usage] Could not read: ${movements.error.message}`);
    return null;
  }
  if (costs.error) console.error(`[ai-usage] Could not read the costs: ${costs.error.message}`);

  const ids = [...new Set(movements.data.map((m) => m.user_id))];
  const people = ids.length ? await db.from("app_users").select("id, full_name, email, services(name)").in("id", ids) : null;
  const person = new Map(
    (people?.data ?? []).map((p) => {
      const service = p.services as unknown as { name?: string } | null;
      return [p.id, { name: p.full_name || p.email || "", service: service?.name ?? "" }];
    }),
  );
  const cost = new Map((costs.data ?? []).map((c) => [c.reference, c]));

  const timeZone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const now = Date.now();
  const uses = movements.data.flatMap((m) => {
    const kept = cost.get(m.reference);
    const model = m.model && m.model in AI_MODELS ? (m.model as AiModel) : null;
    const use = buildAiUse({
      chargedCents: m.pending ? -Number(m.amount_cents) : Math.abs(Number(m.amount_cents)),
      pendingMinutes: m.pending ? (now - Date.parse(m.created_at)) / 60_000 : null,
      shortfallCents: Number(m.shortfall_cents ?? 0),
      kept: kept
        ? {
            costCents: Number(kept.cost_usd) * Number(kept.usd_to_aud) * 100,
            cut: kept.cut,
            otherModel: Boolean(kept.answered_by && m.model && !kept.answered_by.startsWith(m.model)),
          }
        : null,
      // Without the cost kept, it is worked out from the tokens at today's rate (the searches are not known).
      guessCents:
        !kept && model && m.input_tokens && rate !== null ? costUsd(model, m.input_tokens, m.output_tokens ?? 0) * rate * 100 : null,
    });
    if (!use) return [];
    const who = person.get(m.user_id);
    return [
      {
        ...use,
        id: String(m.id),
        day: formatDate(m.created_at, "yyyy-mm-dd", timeZone),
        when: formatDateTime(m.created_at, format, timeZone),
        person: who?.name ?? "",
        service: who?.service ?? "",
        what: m.description ?? "",
      },
    ];
  });
  return { costsReady: !costs.error, uses };
}
