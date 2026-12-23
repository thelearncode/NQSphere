import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, Hourglass, X } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { getReadiness } from "@/lib/readiness/engine";
import { STANDING_LABEL, type Fact, type Standing } from "@/lib/readiness/types";
import { BackLink, NotBuilt, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { cn } from "@/lib/utils";

// Readiness by person (docs/base-readiness.md): one row per person, one column per thing the service asks of the team, a
// coloured square in each. It is the same checks as the tiles of People, so a thing added to What we ask for gets its
// column by itself. Look for the red squares.

const CELL: Record<Standing, { icon: typeof Check; className: string }> = {
  valid: { icon: Check, className: "bg-nq-okbg text-nq-ok" },
  soon: { icon: Clock, className: "bg-nq-warnbg text-nq-warn" },
  progress: { icon: Hourglass, className: "bg-nq-accbg text-nq-acc" },
  gap: { icon: X, className: "bg-nq-badbg text-nq-bad" },
};

async function PeoplePage() {
  const me = await requireAuth(AUTH.ANALYTICS);
  if (!me.service) notFound();
  const { checks, whole } = await getReadiness();
  const people = checks.filter((c) => c.area === "people");
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const now = new Date();
  const covers = whole ? "The whole service" : "Your educators only";

  // One row per person: her fact in each check (none = not asked of her).
  const persons = new Map<string, { name: string; roles: string; href: string; facts: Map<string, Fact> }>();
  for (const c of people) {
    for (const f of c.facts) {
      const p = persons.get(f.subjectId) ?? { name: f.subject, roles: f.owner, href: f.href, facts: new Map() };
      p.facts.set(c.key, f);
      persons.set(f.subjectId, p);
    }
  }

  const columns: ListColumn[] = [
    { key: "person", label: "Person" },
    { key: "roles", label: "Role" },
    ...people.map((c) => ({ key: c.key, label: c.title, align: "left" as const })),
    { key: "valid", label: "Valid today", type: "number" as const, className: "w-28" },
    { key: "gaps", label: STANDING_LABEL.gap, type: "number" as const, className: "w-32" },
  ];
  const rows: ListRow[] = [...persons.entries()].map(([id, p]) => {
    const own = [...p.facts.values()];
    const valid = own.filter((f) => f.standing === "valid" || f.standing === "soon").length;
    const gaps = own.filter((f) => f.standing === "gap").length;
    const cells: ListRow["cells"] = {
      person: { value: p.name, show: <Link href={p.href} className="font-medium hover:text-nq-acc hover:underline">{p.name}</Link> },
      roles: { value: p.roles || null },
      valid: { value: own.length ? Math.round((valid / own.length) * 100) : null, text: own.length ? `${Math.round((valid / own.length) * 100)}%` : "", show: own.length ? `${Math.round((valid / own.length) * 100)}%` : "—" },
      gaps: { value: gaps },
    };
    for (const c of people) {
      const f = p.facts.get(c.key);
      if (!f) {
        cells[c.key] = { value: "Not asked", show: <span className="text-nq-ink3">—</span> };
        continue;
      }
      const { icon: Icon, className } = CELL[f.standing];
      cells[c.key] = {
        value: STANDING_LABEL[f.standing],
        also: `${f.state}${f.until ? ` ${formatDate(f.until, dateFormat, timeZone)}` : ""}`,
        text: `${STANDING_LABEL[f.standing]} (${f.state})`,
        show: (
          <span
            title={`${f.state}${f.until ? ` · until ${formatDate(f.until, dateFormat, timeZone)}` : ""}`}
            className={cn("inline-flex size-[26px] items-center justify-center rounded-lg", className)}
          >
            <Icon className="size-3.5" strokeWidth={2} />
          </span>
        ),
      };
    }
    return { id, cells };
  });

  return (
    <>
      <BackLink href="/analytics" label="Readiness" />
      <PageTitle title="Readiness by person" subtitle="One row per person, one column per thing we ask for. Look for the red squares." />
      <p className="mb-3 text-[13px] text-nq-ink2">
        Covers: <span className="font-medium text-nq-ink">{covers}</span>
      </p>
      {people.length === 0 ? (
        <NotBuilt description="Nothing is asked of the team yet: add documents and training in What we ask for." />
      ) : (
        <DataList
          id="people"
          columns={columns}
          rows={rows}
          noun={["person", "people"]}
          empty="Nobody is counted here."
          output={{
            title: "Readiness by person",
            lines: [`${me.service.name} · ${covers}`, `Data as of ${formatDateTime(now, dateFormat, timeZone)}`],
            fileName: `readiness-by-person-${formatDate(now, "yyyy-mm-dd", timeZone)}`,
          }}
        />
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PeoplePage />
    </Suspense>
  );
}
