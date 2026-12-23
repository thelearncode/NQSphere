import Link from "next/link";
import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import { percentOf, STANDING_LABEL, STANDINGS, sumOf, tally, validOf, worstOfTally, type Check, type Standing, type Tally } from "@/lib/readiness/types";

// The small pieces of Readiness (docs/base-readiness.md; docs/mockups/nqsphere-readiness.html).

/** The four colours of a standing: all good green, renewal soon amber, in progress blue, action needed red. */
export const STANDING_COLOR: Record<Standing, string> = {
  valid: "#4E8F2B",
  soon: "#E3A82B",
  progress: "#6AA5DB",
  gap: "#CD4B4B",
};

/** A ring with one arc per standing and the percentage valid today in the middle. */
export function Ring({ t, size, stroke, fontSize }: { t: Tally; size: number; stroke: number; fontSize: number }) {
  const total = sumOf(t) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const m = size / 2;
  // Where each arc starts: the sum of the ones before it.
  const starts = STANDINGS.map((_, i) => STANDINGS.slice(0, i).reduce((sum, s) => sum + (t[s] / total) * c, 0));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${percentOf(t)}% valid today`}>
      <circle cx={m} cy={m} r={r} fill="none" stroke="#EEEDE8" strokeWidth={stroke} />
      {STANDINGS.map((s, i) => {
        const len = (t[s] / total) * c;
        return len > 0 ? (
          <circle
            key={s}
            cx={m}
            cy={m}
            r={r}
            fill="none"
            stroke={STANDING_COLOR[s]}
            strokeWidth={stroke}
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-starts[i]}
            transform={`rotate(-90 ${m} ${m})`}
          />
        ) : null;
      })}
      <text x="50%" y="52%" textAnchor="middle" dominantBaseline="central" fontSize={fontSize} fontWeight={500} fill="#1F1F1D">
        {percentOf(t)}%
      </text>
    </svg>
  );
}

const dot = (s: Standing) => <span className="inline-block size-[9px] shrink-0 rounded-full" style={{ background: STANDING_COLOR[s] }} />;

/** One tile: what is counted, its ring, and how many renew soon, are in progress or need action. It opens its list. */
export function Tile({ check }: { check: Check }) {
  const t = tally(check.facts);
  return (
    <Link
      href={`/analytics/${check.key}`}
      className="relative flex min-h-[176px] flex-col items-center rounded-xl border border-nq-line border-t-[3px] bg-white px-3 pb-2.5 pt-3 text-center hover:bg-nq-hover/40"
      style={{ borderTopColor: STANDING_COLOR[worstOfTally(t)] }}
    >
      {check.critical && <Flag className="absolute right-2 top-2 size-[15px] text-nq-bad" strokeWidth={1.75} aria-label="Critical" />}
      <span className="flex min-h-[33px] items-center text-[12.5px] font-medium leading-snug">{check.title}</span>
      <span
        className={cn(
          "my-1.5 rounded-[5px] px-1.5 py-px text-[9.5px] tracking-wide",
          check.level === "required" ? "bg-nq-okbg text-nq-ok" : "bg-nq-accbg text-nq-acc",
        )}
      >
        {check.level === "required" ? "REQUIRED" : "RECOMMENDED"}
      </span>
      <Ring t={t} size={66} stroke={7} fontSize={15} />
      <span className="mt-1.5 text-[11.5px] text-nq-ink2">
        {validOf(t)} of {sumOf(t)} valid
      </span>
      <span className="mt-0.5 flex min-h-[15px] flex-wrap justify-center gap-x-2 text-[11px]">
        {t.soon > 0 && (
          <span className="inline-flex items-center gap-1 text-nq-warn">
            {dot("soon")}
            {t.soon} {t.soon === 1 ? "renewal" : "renewals"} soon
          </span>
        )}
        {t.progress > 0 && (
          <span className="inline-flex items-center gap-1 text-nq-acc">
            {dot("progress")}
            {t.progress} in progress
          </span>
        )}
        {t.gap > 0 && (
          <span className="inline-flex items-center gap-1 text-nq-bad">
            {dot("gap")}
            {t.gap} {t.gap === 1 ? "needs" : "need"} action
          </span>
        )}
      </span>
    </Link>
  );
}

/** The four standings explained: the legend under the top card. */
export function Legend() {
  return (
    <p className="mb-4 text-xs leading-relaxed text-nq-ink2">
      <span className="mr-1">{dot("valid")}</span>
      <b className="font-medium text-nq-ink">{STANDING_LABEL.valid}</b> = done, signed and in date. <span className="mr-1">{dot("soon")}</span>
      <b className="font-medium text-nq-ink">{STANDING_LABEL.soon}</b> = still valid today, ends in the next 30 days (counts as valid).{" "}
      <span className="mr-1">{dot("progress")}</span>
      <b className="font-medium text-nq-ink">{STANDING_LABEL.progress}</b> = someone is working on it (draft, with the coordinator, waiting for a parent): not complete yet.{" "}
      <span className="mr-1">{dot("gap")}</span>
      <b className="font-medium text-nq-ink">{STANDING_LABEL.gap}</b> = missing or overdue, or a new child with no plan yet.
    </p>
  );
}
