import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/date-format";
import { entryByKey } from "@/lib/menu/definition";
import { APPROVAL_KINDS, type ApprovalStatus } from "@/lib/approvals/kinds";
import { todayIn } from "@/lib/time-zones";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { ApprovalsScreen, type ApprovalRow } from "./approvals-screen";

// Approvals: the single inbox of every approval of the service (docs/base-todo-aprobaciones.md). "Waiting for you":
// the requests whose approval code you have, oldest first (not your own). "Decided": the last 100 decided or withdrawn.
// RLS only gives the requests of your service whose code you have, plus your own.

/** How many decided requests the inbox shows. */
const DECIDED_LIMIT = 100;

type DbRow = {
  id: string;
  kind: string;
  record_id: string;
  title: string;
  detail: string | null;
  requested_by_name: string;
  requested_at: string;
  status: ApprovalStatus;
  decided_by_name: string | null;
  decided_at: string | null;
  comment: string | null;
};

const COLUMNS =
  "id, kind, record_id, title, detail, requested_by_name, requested_at, status, decided_by_name, decided_at, comment";

async function ApprovalsPage() {
  const user = await requireAuth(AUTH.APPROVALS);
  const supabase = await createClient();
  const [waiting, decided] = await Promise.all([
    supabase
      .from("approval_requests")
      .select(COLUMNS)
      .eq("status", "waiting")
      .neq("requested_by", user.id)
      .order("requested_at"),
    supabase
      .from("approval_requests")
      .select(COLUMNS)
      .neq("status", "waiting")
      .neq("requested_by", user.id)
      .order("decided_at", { ascending: false })
      .limit(DECIDED_LIMIT),
  ]);
  if (waiting.error) throw new Error(`Could not read the approvals: ${waiting.error.message}`);
  if (decided.error) throw new Error(`Could not read the approvals: ${decided.error.message}`);

  const format = user.profile?.dateFormat ?? "dd/mm/yyyy";
  const timeZone = timeZoneOf(user);
  const toRow = (r: DbRow): ApprovalRow => {
    const kind = APPROVAL_KINDS[r.kind];
    const entry = kind ? entryByKey(kind.entryKey) : undefined;
    return {
      id: r.id,
      kindLabel: kind?.label ?? r.kind,
      icon: entry?.icon ?? "inbox",
      href: kind ? kind.href(r.record_id) : null,
      reviewOnRecord: Boolean(kind?.decidesOnRecord),
      title: r.title,
      detail: r.detail,
      requestedBy: r.requested_by_name,
      requestedAt: formatDateTime(r.requested_at, format, timeZone),
      requestedDay: todayIn(timeZone, new Date(r.requested_at)),
      status: r.status,
      decidedBy: r.decided_by_name,
      decidedAt: r.decided_at ? formatDateTime(r.decided_at, format, timeZone) : null,
      decidedDay: r.decided_at ? todayIn(timeZone, new Date(r.decided_at)) : null,
      comment: r.comment,
    };
  };

  return (
    <>
      <PageTitle title="Approvals" subtitle="Everything waiting for your decision, from every menu." />
      <ApprovalsScreen
        waiting={((waiting.data ?? []) as DbRow[]).map(toRow)}
        decided={((decided.data ?? []) as DbRow[]).map(toRow)}
        decidedLimit={DECIDED_LIMIT}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ApprovalsPage />
    </Suspense>
  );
}
