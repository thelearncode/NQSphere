import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth } from "@/lib/auth/current-user";
import { REPORTS } from "@/lib/reports/registry";
import { rolesWithCodes } from "@/lib/reports/who-sees";
import { MENU_ICONS } from "@/components/app-shell/icons";
import { PageLoading, PageTitle, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";

// Reports (Irene, 05/12/2026: "una lista con los reports disponibles para los que tienen autorización";
// docs/base-reports.md): the reports this person may open, each with its own code. Who sees the column "Who can see it":
// only who sees the whole service (the FDC admin); a coordinator only gets her own reports.
async function ReportsPage() {
  const me = await requireAuth(AUTH.REPORTS);
  if (!me.service) notFound();
  const whole = hasAuth(me, AUTH.SERVICE_ALL_DATA);
  const mine = REPORTS.filter((r) => hasAuth(me, r.code));
  const who = whole ? await rolesWithCodes(mine.map((r) => r.code)) : new Map<string, string[]>();

  const columns: ListColumn[] = [
    { key: "report", label: "Report" },
    { key: "area", label: "Area", className: "w-40" },
    ...(whole ? [{ key: "who", label: "Who can see it", className: "w-64" }] : []),
    { key: "open", label: "", className: "w-10" },
  ];
  const rows: ListRow[] = mine.map((r) => {
    const Icon = MENU_ICONS[r.icon];
    const roles = who.get(r.code) ?? [];
    return {
      id: r.slug,
      cells: {
        report: {
          value: r.name,
          also: r.description,
          show: (
            <Link href={`/reports/${r.slug}`} className="group flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-nq-accbg text-nq-acc">
                <Icon className="size-4" strokeWidth={1.75} />
              </span>
              <span>
                <span className="block font-medium group-hover:text-nq-acc group-hover:underline">{r.name}</span>
                <span className="block text-[13px] text-nq-ink3">{r.description}</span>
              </span>
            </Link>
          ),
        },
        area: { value: r.area, show: <Pill>{r.area}</Pill> },
        who: {
          value: roles,
          show: roles.length ? roles.join(", ") : <span className="text-nq-ink3">Only by exception</span>,
          text: roles.join(", "),
        },
        open: {
          show: (
            <Link href={`/reports/${r.slug}`} aria-label={`Open ${r.name}`} className="text-nq-ink3 hover:text-nq-ink">
              <ChevronRight className="size-4" strokeWidth={1.75} />
            </Link>
          ),
        },
      },
    };
  });

  return (
    <>
      <PageTitle
        title="Reports"
        subtitle={
          whole
            ? "Lists across the whole service, ready to filter, export and print."
            : "Lists of your educators, ready to filter, export and print."
        }
      />
      <DataList
        id="reports"
        columns={columns}
        rows={rows}
        noun={["report", "reports"]}
        empty="No report is open to you yet."
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ReportsPage />
    </Suspense>
  );
}
