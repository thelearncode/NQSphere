import { Suspense } from "react";
import Link from "next/link";
import { HeartPulse, Plus } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { createClient } from "@/lib/supabase/server";
import type { ChildAccess } from "@/lib/children/types";
import { archivedWhy, periodText, statusOf } from "@/lib/medication/model";
import { NOT_SET_UP, readForms, readWritableChildren, type MedicationForm } from "@/lib/medication/read";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { ChildButtons } from "@/components/children/child-buttons";
import { activeColumns, activeRows, formHref } from "@/components/medication/list";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";

// Care -> Medication (docs/base-medication.md, NQSphere; mockup nqsphere-care-medication.html; Irene, 13/12/2026:
// "monta medicacion"). ONE list for every role, one row per form, with the next thing to do on the right. No boxes on
// top: what has to be done is in To do, which opens this list filtered. ?child=<id> comes from the buttons of a child;
// ?view=archived, the forms that ended.

type Search = { child?: string; view?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The buttons of the child on top, and what to know: the medicines only if needed. */
async function ChildTop({ childId, forms, me, today }: { childId: string; forms: MedicationForm[]; me: CurrentUser; today: string }) {
  const supabase = await createClient();
  const [access, child] = await Promise.all([
    supabase.rpc("child_access", { p_child: childId }),
    supabase.from("children").select("first_name, last_name").eq("id", childId).maybeSingle(),
  ]);
  if (!access.data || !child.data) return null;
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const ready = forms.filter((f) => f.schedule.how === "if_needed" && statusOf(f, today) !== "archived");
  return (
    <>
      <p className="mb-2 text-[13px] text-nq-ink2">
        {child.data.first_name} {child.data.last_name}
      </p>
      <ChildButtons childId={childId} firstName={child.data.first_name as string} access={access.data as ChildAccess} current="medication" />
      {ready.length > 0 && (
        <Panel className="mb-4 space-y-1 border-nq-bad/30">
          <p className="text-[13px] font-medium">What you need to know</p>
          {ready.map((f) => (
            <p key={f.id} className="flex items-center gap-1.5 text-[13px]">
              <HeartPulse className="size-4 shrink-0 text-nq-bad" strokeWidth={1.75} />
              <span>
                <Link href={formHref(f.id)} className="font-medium text-nq-acc">
                  {f.schedule.medicine}
                </Link>
                {f.schedule.instructions ? `: ${f.schedule.instructions}` : ""}
                {f.boxExpiry ? ` · expires ${formatDate(f.boxExpiry, fmt, timeZoneOf(me))}` : " · not received"}
              </span>
            </p>
          ))}
        </Panel>
      )}
    </>
  );
}

async function MedicationPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireAuth(AUTH.CARE_MEDICATION);
  const params = await searchParams;
  const childId = params.child && UUID.test(params.child) ? params.child : undefined;
  const archived = params.view === "archived";
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const today = todayIn(timeZone);
  const day = (d: string) => formatDate(d, fmt, timeZone);
  let data;
  try {
    data = await Promise.all([readForms(me, { childId }), readWritableChildren(me)]);
  } catch (error) {
    if (!(error instanceof Error) || error.message !== NOT_SET_UP) throw error;
    return (
      <>
        <PageTitle title="Medication" />
        <Panel>
          <p className="text-[13px] text-nq-ink2">{NOT_SET_UP}</p>
        </Panel>
      </>
    );
  }
  const [forms, writable] = data;

  const shown = forms.filter((f) => (statusOf(f, today) === "archived") === archived);
  const archivedCount = forms.length - forms.filter((f) => statusOf(f, today) !== "archived").length;
  const parentOnly = forms.length > 0 ? forms.every((f) => f.role === "parent") : writable.every((c) => c.role === "parent");
  const showEducator = forms.some((f) => f.role !== "carer" && f.role !== "parent");

  const columns: ListColumn[] = archived
    ? [
        { key: "child", label: "Child" },
        { key: "medicine", label: "Medicine" },
        { key: "period", label: "Period", type: "date" },
        { key: "doses", label: "Doses given", type: "number" },
        { key: "why", label: "Why archived" },
        { key: "closed", label: "Signed", exportOnly: true },
      ]
    : activeColumns(parentOnly, showEducator);

  const rows: ListRow[] = archived
    ? shown.map((f) => ({
        id: f.id,
        cells: {
          child: {
            value: f.childName,
            show: (
              <Link href={formHref(f.id)} className="font-medium">
                {f.childName}
              </Link>
            ),
          },
          medicine: { value: f.schedule.medicine },
          period: { value: f.schedule.start, text: periodText(f.schedule, day), show: periodText(f.schedule, day) },
          doses: { value: f.doses.filter((d) => d.outcome === "given").length },
          why: { value: archivedWhy(f) },
          closed: { value: f.signedAt ? formatDateTime(f.signedAt, fmt, timeZone) : null },
        },
      }))
    : activeRows(me, shown, today);

  const base = childId ? `?child=${childId}` : "";
  const toggle = (on: boolean) =>
    on
      ? "rounded-full bg-nq-ink px-3 py-1 text-[13px] text-white"
      : "rounded-full border border-nq-line bg-white px-3 py-1 text-[13px] hover:bg-nq-page";

  return (
    <>
      <PageTitle
        title="Medication"
        subtitle={parentOnly ? "The medication forms of your children." : "The medication forms: signed once, then each dose."}
      />
      {childId && <ChildTop childId={childId} forms={forms} me={me} today={today} />}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <Link href={`/care/medication${base}`} className={toggle(!archived)}>
          Active
        </Link>
        <Link href={`/care/medication${base ? `${base}&` : "?"}view=archived`} className={toggle(archived)}>
          Archived ({archivedCount})
        </Link>
        {writable.length > 0 && (
          <Button asChild size="sm" className="ml-auto">
            <Link href={`/care/medication/new${base}`}>
              <Plus className="size-4" strokeWidth={1.75} /> New medication form
            </Link>
          </Button>
        )}
      </div>
      <DataList
        id={archived ? "medication-archived" : "medication"}
        noun={["form", "forms"]}
        empty={archived ? "Nothing archived." : "No medication forms."}
        columns={columns}
        rows={rows}
      />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MedicationPage searchParams={searchParams} />
    </Suspense>
  );
}
