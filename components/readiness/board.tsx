import Link from "next/link";
import { ArrowRight, CircleCheck, Flag, TriangleAlert } from "lucide-react";
import type { Readiness } from "@/lib/readiness/engine";
import { AREAS, attentionOf, percentOf, STANDING_LABEL, sumOf, tally, validOf, type AreaKey, type Standing } from "@/lib/readiness/types";
import { Panel } from "@/components/app-shell/page-parts";
import { AttentionPanel } from "@/components/readiness/attention";
import { Legend, Ring, STANDING_COLOR, Tile } from "@/components/readiness/parts";

// The Readiness board (docs/base-readiness.md; docs/mockups/nqsphere-readiness.html): the whole picture on top, the
// critical gaps apart, one block of tiles per area, and what needs attention on the right.

const AREA_COLOR: Record<AreaKey, string> = { people: "#7C5CBF", children: "#C94F7C", safety: "#E07B2E", service: "#2F7DB5" };

function Kpi({ standing, value }: { standing: Standing; value: number }) {
  return (
    <div className="min-w-[120px] flex-1 rounded-xl border border-nq-line px-3.5 py-2.5">
      <span className="flex items-center gap-1.5 text-xs text-nq-ink3">
        <span className="inline-block size-[9px] rounded-full" style={{ background: STANDING_COLOR[standing] }} />
        {standing === "soon" ? "Expiring in 30 days" : STANDING_LABEL[standing]}
      </span>
      <b className="block text-[22px] font-medium">{value}</b>
    </div>
  );
}

export function ReadinessBoard({ data }: { data: Readiness }) {
  const { checks } = data;
  if (checks.length === 0) {
    return (
      <Panel>
        <p className="font-medium">Nothing to count yet.</p>
        <p className="mt-1 text-[13px] text-nq-ink3">
          Readiness counts what the service asks for (documents and training by role) and the plans of the children. It
          fills in as soon as the people, the children and What we ask for are set up.
        </p>
      </Panel>
    );
  }
  const all = tally(checks.flatMap((c) => c.facts));
  const criticals = checks.filter((c) => c.critical).flatMap((c) => c.facts.filter((f) => f.standing === "gap").map((f) => ({ c, f })));
  const attention = attentionOf(checks);
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-7 rounded-2xl border border-nq-line bg-white px-6 py-[18px]">
        <div className="flex items-center gap-4">
          <Ring t={all} size={132} stroke={14} fontSize={30} />
          <div>
            <b className="block text-[15px] font-medium">Valid today</b>
            <span className="text-[12.5px] text-nq-ink3">
              {validOf(all)} of {sumOf(all)} checks
            </span>
          </div>
        </div>
        <div className="flex min-w-[480px] flex-1 gap-2.5">
          <Kpi standing="valid" value={all.valid} />
          <Kpi standing="soon" value={all.soon} />
          <Kpi standing="progress" value={all.progress} />
          <Kpi standing="gap" value={all.gap} />
        </div>
      </div>
      <Legend />

      {criticals.length > 0 ? (
        <div className="mb-[18px] rounded-[14px] border border-[#F1C9C6] bg-[#FFF8F7] px-[18px] py-3">
          <h2 className="flex items-center gap-2 text-sm font-medium text-nq-bad">
            <Flag className="size-4" strokeWidth={1.75} />
            Critical gaps · {criticals.length}
          </h2>
          <p className="mb-1.5 mt-1 text-xs text-nq-ink2">
            Gaps in checks marked with a flag are shown here whatever the percentage says: one overdue check can matter more than ninety valid ones.
          </p>
          {criticals.slice(0, 8).map(({ c, f }) => (
            <div key={f.id} className="flex items-center gap-3 border-t border-[#F4DAD7] py-2">
              <TriangleAlert className="size-[18px] shrink-0 text-nq-bad" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {f.subject}: {c.title} · {f.state}
                </p>
                {c.consequence && <p className="text-[12.5px] text-nq-ink2">{c.consequence}</p>}
              </div>
              <Link href={f.href} className="whitespace-nowrap rounded-lg border border-nq-line2 bg-white px-3 py-1.5 text-[13px] hover:bg-nq-hover">
                Open
              </Link>
            </div>
          ))}
          {criticals.length > 8 && <p className="border-t border-[#F4DAD7] pt-2 text-xs text-nq-ink3">{criticals.length - 8} more in their tiles.</p>}
        </div>
      ) : (
        checks.some((c) => c.critical) && (
          <p className="mb-[18px] flex items-center gap-2 rounded-[14px] border border-nq-line bg-white px-[18px] py-3 text-[13px] text-nq-ink2">
            <CircleCheck className="size-[18px] text-nq-ok" strokeWidth={1.75} />
            No critical gaps.
          </p>
        )
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-[22px] max-xl:grid-cols-1">
        <div>
          {AREAS.map((a) => {
            const inArea = checks.filter((c) => c.area === a.key);
            if (inArea.length === 0) return null;
            const t = tally(inArea.flatMap((c) => c.facts));
            const subjects = new Set(inArea.flatMap((c) => c.facts.map((f) => f.subjectId))).size;
            return (
              <section key={a.key} className="mb-[22px]">
                <div className="mb-2.5 flex items-center gap-2.5">
                  <h2 className="flex items-center gap-2 text-[15px] font-medium">
                    <span className="inline-block size-[9px] rounded-[3px]" style={{ background: AREA_COLOR[a.key] }} />
                    {a.label}
                  </h2>
                  <span className="text-xs text-nq-ink3">
                    {a.key === "service" ? a.many : `${subjects} ${subjects === 1 ? a.one : a.many}`}
                  </span>
                  <span className="rounded-full bg-nq-page px-2.5 py-0.5 text-xs text-nq-ink2">{percentOf(t)}% valid</span>
                  {a.key === "people" && (
                    <Link href="/analytics/people" className="ml-auto inline-flex items-center gap-1 text-[12.5px] text-nq-acc hover:underline">
                      By person <ArrowRight className="size-3.5" strokeWidth={1.75} />
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-3">
                  {inArea.map((c) => (
                    <Tile key={c.key} check={c} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <aside>
          <AttentionPanel attention={attention} />
        </aside>
      </div>
    </>
  );
}
