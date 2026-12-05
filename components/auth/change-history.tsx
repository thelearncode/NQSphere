import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/time-zones";
import { SectionLabel } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";

// The history of the authorizations (table authorization_log, written by triggers on role_authorizations, user_roles
// and user_authorization_exceptions): who changed what and when. Shown on the page of a role and on the file of a person.

type LogRow = {
  id: number;
  changed_at: string;
  changed_by: string | null;
  table_name: string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  old_row: Record<string, unknown> | null;
  new_row: Record<string, unknown> | null;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

function describe(r: LogRow, roleNames: Map<string, string>): string {
  const row = r.new_row ?? r.old_row ?? {};
  const code = str(row.authorization_code);
  switch (r.table_name) {
    case "role_authorizations":
      return r.operation === "DELETE" ? `Removed ${code}` : `Added ${code}`;
    case "user_roles": {
      const role = roleNames.get(str(row.role_code)) ?? str(row.role_code);
      return r.operation === "DELETE" ? `Role removed: ${role}` : `Role given: ${role}`;
    }
    case "user_authorization_exceptions": {
      if (r.operation === "DELETE") return `Exception removed: ${code}`;
      const what = str(row.effect) === "revoke" ? "Taken away" : "Given";
      return `${r.operation === "UPDATE" ? "Exception changed" : "Exception"}: ${what} ${code}`;
    }
    default:
      return `${r.operation} ${r.table_name}`;
  }
}

/** The last changes of a role (`roleCode`) or of a person (`userId`). */
export async function ChangeHistory({
  roleCode,
  userId,
  timeZone,
}: {
  roleCode?: string;
  userId?: string;
  timeZone: string;
}) {
  const supabase = await createClient();
  const tables = roleCode ? ["role_authorizations"] : ["user_roles", "user_authorization_exceptions"];
  const { data, error } = await supabase
    .from("authorization_log")
    .select("id, changed_at, changed_by, table_name, operation, old_row, new_row")
    .in("table_name", tables)
    .order("changed_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Could not read the history: ${error.message}`);

  const rows = (data as LogRow[])
    .filter((r) => {
      const row = r.new_row ?? r.old_row ?? {};
      return roleCode ? row.role_code === roleCode : row.user_id === userId;
    })
    .slice(0, 30);

  const people = [...new Set(rows.map((r) => r.changed_by).filter((id): id is string => Boolean(id)))];
  const [names, roles] = await Promise.all([
    people.length > 0
      ? supabase.from("app_users").select("id, full_name").in("id", people)
      : Promise.resolve({ data: [] as { id: string; full_name: string }[] }),
    supabase.from("roles").select("code, name"),
  ]);
  const nameOf = new Map((names.data ?? []).map((p) => [p.id, p.full_name]));
  const roleNames = new Map((roles.data ?? []).map((r) => [r.code, r.name]));
  const when = new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeStyle: "short", timeZone });

  return (
    <>
      <SectionLabel label="History" note={rows.length === 30 ? "Last 30 changes" : undefined} className="mt-7" />
      <DataList
        id="history"
        noun={["change", "changes"]}
        empty="No changes yet."
        columns={[
          { key: "when", label: "When", type: "date", className: "w-48" },
          { key: "what", label: "Change" },
          { key: "by", label: "By" },
        ]}
        rows={rows.map((r) => {
          const at = when.format(new Date(r.changed_at));
          const by = r.changed_by ? (nameOf.get(r.changed_by) ?? "Someone") : "System";
          return {
            id: String(r.id),
            cells: {
              when: { value: todayIn(timeZone, new Date(r.changed_at)), also: at, show: <span className="whitespace-nowrap text-nq-ink3">{at}</span> },
              what: { value: describe(r, roleNames) },
              by: { value: by, show: <span className="text-nq-ink2">{by}</span> },
            },
          };
        })}
      />
    </>
  );
}
