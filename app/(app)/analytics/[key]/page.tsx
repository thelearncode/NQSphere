import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { getReadiness } from "@/lib/readiness/engine";
import { percentOf, STANDING_LABEL, sumOf, tally, validOf, type Standing } from "@/lib/readiness/types";
import { BackLink, PageLoading, PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { STANDING_COLOR } from "@/components/readiness/parts";
import { entryByKey } from "@/lib/menu/definition";

// The list behind a tile (docs/base-readiness.md): one row per person or child counted, with where it stands, when it ends
// and who has the next move. It is the common list: sort, filter, search, Export and Print. Opening a row goes to the
// screen of its own menu: nothing new to maintain here.

const TONE: Record<Standing, "ok" | "warn" | "accent" | "bad"> = { valid: "ok", soon: "warn", progress: "accent", gap: "bad" };

async function CheckPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const me = await requireAuth(AUTH.ANALYTICS);
  if (!me.service) notFound();
  const { checks, whole } = await getReadiness();
  const check = checks.find((c) => c.key === key);
  if (!check) notFound();

  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const now = new Date();
  const today = formatDate(now, "yyyy-mm-dd", timeZone);
  const covers = whole ? "The whole service" : "Your educators only";
  const t = tally(check.facts);
  const child = check.subjectKind === "child";
  const entry = entryByKey(check.entryKey);

  const policy = check.subjectKind === "policy";
  const hasOwner = check.facts.some((f) => f.owner);
  const columns: ListColumn[] = [
    { key: "subject", label: child ? "Child" : policy ? "Policy" : "Person" },
    ...(hasOwner ? [{ key: "owner", label: child ? "Educator" : policy ? "Kind" : "Role" }] : []),
    { key: "standing", label: "Readiness", className: "w-36" },
    { key: "state", label: "Where it stands" },
    { key: "until", label: "Valid until", type: "date", className: "w-36" },
    { key: "with", label: "Who has it now" },
    { key: "open", label: "", className: "w-10" },
  ];
  const rows: ListRow[] = check.facts.map((f) => ({
    id: f.id,
    cells: {
      subject: { value: f.subject, show: <Link href={f.href} className="font-medium hover:text-nq-acc hover:underline">{f.subject}</Link> },
      owner: { value: f.owner || null },
      standing: { value: STANDING_LABEL[f.standing], show: <Pill tone={TONE[f.standing]}>{STANDING_LABEL[f.standing]}</Pill> },
      state: { value: f.state },
      until: {
        value: f.until,
        show: f.until ? formatDate(f.until, dateFormat, timeZone) : <span className="text-nq-ink3">—</span>,
        text: f.until ? formatDate(f.until, dateFormat, timeZone) : "",
      },
      with: { value: f.with },
      open: {
        show: (
          <Link href={f.href} aria-label={`Open ${f.subject}`} className="text-nq-ink3 hover:text-nq-ink">
            <ChevronRight className="size-4" strokeWidth={1.75} />
          </Link>
        ),
      },
    },
  }));

  const kpis: { label: string; value: number; color?: string }[] = [
    { label: "Valid today", value: validOf(t) },
    { label: STANDING_LABEL.soon, value: t.soon, color: STANDING_COLOR.soon },
    { label: STANDING_LABEL.progress, value: t.progress, color: STANDING_COLOR.progress },
    { label: STANDING_LABEL.gap, value: t.gap, color: STANDING_COLOR.gap },
  ];

  return (
    <>
      <BackLink href="/analytics" label="Readiness" />
      <PageTitle
        title={check.title}
        subtitle={`${percentOf(t)}% valid today · counts ${check.counts}: ${sumOf(t)}${entry ? ` · from ${entry.label}` : ""}`}
      />
      <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        {kpis.map((k) => (
          <Panel key={k.label} className="px-4 py-3.5">
            <p className="text-2xl font-medium" style={k.color && k.value > 0 ? { color: k.color } : undefined}>
              {k.value}
            </p>
            <p className="mt-0.5 text-[13px] text-nq-ink3">{k.label}</p>
          </Panel>
        ))}
      </div>
      {check.critical && check.consequence && (
        <p className="mb-3 text-[13px] text-nq-bad">Critical check: {check.consequence}</p>
      )}
      <p className="mb-3 text-[13px] text-nq-ink2">
        Covers: <span className="font-medium text-nq-ink">{covers}</span>
      </p>
      <DataList
        key={check.key}
        id="readiness"
        columns={columns}
        rows={rows}
        noun={child ? ["child", "children"] : policy ? ["policy", "policies"] : ["person", "people"]}
        empty="Nobody is counted here."
        output={{
          title: `Readiness: ${check.title}`,
          lines: [
            `${me.service.name} · ${covers}`,
            `Data as of ${formatDateTime(now, dateFormat, timeZone)}${me.profile ? ` · ${me.profile.fullName}` : ""}`,
          ],
          fileName: `readiness-${check.key}-${today}`,
        }}
      />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ key: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <CheckPage params={params} />
    </Suspense>
  );
}
