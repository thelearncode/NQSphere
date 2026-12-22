// What goes on paper from Policies (docs/base-policies.md, "Imprimir"): one policy or the whole manual, with the same
// shape. Pure: the server fills it with the dates already written; components/policies/print-policies.tsx draws it.

import type { PolicyWithVersions } from "@/lib/policies/read";
import { amendmentsOf, standingOf, type Part, type Version } from "@/lib/policies/types";

export type PaperPolicy = {
  number: string;
  title: string;
  /** Under the title: version and day. Empty for an opening page inside the manual. */
  line: string;
  parts: Part[];
  /** What closes a policy; opening pages have none. */
  dates: { effective: string; review: string | null; amendments: string } | null;
};

export type Paper = {
  serviceName: string;
  /** The whole manual: it has a cover and its contents. */
  manual: { asAt: string } | null;
  policies: PaperPolicy[];
};

/** One published version as it goes on paper. `write` puts a date the way the person reads it. */
export function paperPolicy(
  policy: PolicyWithVersions,
  version: Version,
  parts: Part[],
  { today, manual, write }: { today: string; manual: boolean; write: (date: string) => string },
): PaperPolicy {
  const { inForce, latest } = standingOf(policy.versions, today);
  const effective = write(version.effectiveDate!);
  // A copy that is not the one to follow says so on the paper too.
  const mark = policy.archived
    ? "Archived"
    : inForce && inForce.id !== version.id && version.effectiveDate! <= today
      ? "Replaced by a newer version"
      : "";
  return {
    number: version.number,
    title: version.title,
    line:
      manual && policy.kind === "opening"
        ? ""
        : [`Version ${version.version}`, `in force from ${effective}`, mark].filter(Boolean).join(" · "),
    parts,
    dates:
      policy.kind === "policy"
        ? {
            effective,
            // The review date is the one of the policy today: an old version has none.
            review: version.id === latest?.id && policy.nextReview ? write(policy.nextReview) : null,
            amendments: amendmentsOf(version, write),
          }
        : null,
  };
}
