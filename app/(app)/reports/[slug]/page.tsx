import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { reportData, type ReportKpi } from "@/lib/reports/data";
import { reportBySlug } from "@/lib/reports/registry";
import { readColumnChoice } from "@/lib/list/columns";
import { BackLink, NotBuilt, PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { DataList } from "@/components/list/data-list";
import { cn } from "@/lib/utils";

// One report (lib/reports/registry.ts; docs/base-reports.md): a few figures on top, then the common list with Export and
// Print. The same report for every role: what it covers is the person's (the whole service with SERVICE.ALL_DATA;
// otherwise the educators she coordinates). It opens only with REPORTS.VIEW and the report's own code.

const KPI_TONE: Record<NonNullable<ReportKpi["tone"]>, string> = {
  ok: "text-nq-ok",
  warn: "text-nq-warn",
  bad: "text-nq-bad",
  accent: "text-nq-acc",
};

async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = reportBySlug(slug);
  if (!report) notFound();
  await requireAuth(AUTH.REPORTS);
  const me = await requireAuth(report.code);
  if (!me.service) notFound();

  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const now = new Date();
  const today = formatDate(now, "yyyy-mm-dd", timeZone);
  const whole = hasAuth(me, AUTH.SERVICE_ALL_DATA);
  const listKey = `report:${slug}`;
  const [data, savedColumns] = await Promise.all([
    reportData(slug, {
      me,
      serviceId: me.service.id,
      today,
      dateFormat,
      timeZone,
      canOpenTeam: hasAuth(me, AUTH.MASTER_DATA_THE_TEAM),
    }),
    readColumnChoice(listKey),
  ]);
  const covers = whole ? "The whole service" : "Your educators only";

  return (
    <>
      <BackLink href="/reports" label="Reports" />
      <PageTitle title={report.name} subtitle={report.description} />
      {!data ? (
        <NotBuilt description="This report will show here when its data is built." />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
            {data.kpis.map((k) => (
              <Panel key={k.label} className="px-4 py-3.5">
                <p className={cn("text-2xl font-medium", k.tone && k.value > 0 && KPI_TONE[k.tone])}>{k.value}</p>
                <p className="mt-0.5 text-[13px] text-nq-ink3">{k.label}</p>
              </Panel>
            ))}
          </div>
          <p className="mb-3 text-[13px] text-nq-ink2">
            Covers: <span className="font-medium text-nq-ink">{covers}</span>
          </p>
          <DataList
            key={slug}
            id="report"
            columns={data.columns}
            rows={data.rows}
            noun={data.noun}
            empty={data.empty}
            output={{
              title: report.name,
              lines: [
                `${me.service.name} · ${covers}`,
                // When the data was read (the page), which is what the paper shows.
                `Data as of ${formatDateTime(now, dateFormat, timeZone)}${me.profile ? ` · ${me.profile.fullName}` : ""}`,
              ],
              fileName: `${slug}-${today}`,
              // Each person chooses the columns she shows and prints (Irene, 05/12/2026); Export has them all.
              columns: { listKey, saved: savedColumns },
            }}
          />
        </>
      )}
    </>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ReportPage params={params} />
    </Suspense>
  );
}
