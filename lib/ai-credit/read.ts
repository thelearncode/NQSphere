import "server-only";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AiCreditMovement = {
  id: string;
  /** YYYY-MM-DD on the calendar of who is looking: what the list sorts and filters by. */
  day: string;
  /** Date and time as who is looking wants to see them. */
  when: string;
  movement: "Credit added" | "Credit removed" | "AI use" | "AI use in progress";
  details: string;
  cents: number;
};

export type AiCredit = { balanceCents: number; movements: AiCreditMovement[] };

/**
 * The AI credit of a person, as `me` sees it. One's own is read through RLS; someone else's only from a page that has
 * already checked that `me` may see it (the file of a person, with PLATFORM.BILLING.MANAGE).
 * null: it could not be read (the tables are not there yet); the page still opens.
 */
export async function readAiCredit(userId: string, me: CurrentUser): Promise<AiCredit | null> {
  const db = userId === me.id ? await createClient() : createAdminClient();
  const [balance, movements] = await Promise.all([
    db.from("ai_credit_balances").select("balance_cents").eq("user_id", userId).maybeSingle(),
    db
      .from("ai_credit_movements")
      .select("id, kind, amount_cents, pending, description, created_at")
      .eq("user_id", userId)
      .order("id", { ascending: false })
      .limit(500),
  ]);
  const error = balance.error ?? movements.error;
  if (error) {
    console.error(`[ai-credit] Could not read: ${error.message}`);
    return null;
  }

  const timeZone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return {
    balanceCents: Number(balance.data?.balance_cents ?? 0),
    movements: (movements.data ?? [])
      // A use that was not charged (the AI did not answer) is not a movement for the person.
      .filter((m) => m.pending || Number(m.amount_cents) !== 0)
      .map((m) => ({
        id: String(m.id),
        day: formatDate(m.created_at, "yyyy-mm-dd", timeZone),
        when: formatDateTime(m.created_at, format, timeZone),
        movement:
          m.kind === "use"
            ? m.pending
              ? "AI use in progress"
              : "AI use"
            : Number(m.amount_cents) < 0
              ? "Credit removed"
              : "Credit added",
        details: m.description ?? "",
        cents: Number(m.amount_cents),
      })),
  };
}
