import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { SimpleList } from "@/components/policies/simple-list";
import { readNotes, readPolicies } from "@/lib/policies/read";
import { reviewState, standingOf } from "@/lib/policies/types";
import { PoliciesHeader } from "../header";

// To review: the policies whose review date is close or past, or that somebody left a note on (docs/base-policies.md).
async function ReviewPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES_MANAGE);
  if (!me.service) notFound();
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const [openings, policies, notes] = await Promise.all([
    readPolicies(me.service.id, "opening"),
    readPolicies(me.service.id, "policy"),
    readNotes({ serviceId: me.service.id }),
  ]);
  const count = new Map<string, number>();
  for (const n of notes) count.set(n.policyId, (count.get(n.policyId) ?? 0) + 1);

  const due = [...policies, ...openings]
    .flatMap((p) => {
      const state = reviewState(p.nextReview, today);
      const own = count.get(p.id) ?? 0;
      if (p.archived || !standingOf(p.versions, today).latest || (state !== "overdue" && state !== "soon" && !own)) return [];
      return [{ p, state, own }];
    })
    .sort((a, b) => (a.p.nextReview ?? "9999").localeCompare(b.p.nextReview ?? "9999"));

  return (
    <>
      <PoliciesHeader me={me} toReview={due.filter((d) => d.p.kind === "policy").length} />
      <SimpleList
        id="policy-review"
        noun={["policy", "policies"]}
        empty="Nothing to review."
        columns={[
          { key: "number", label: "Number", className: "w-24" },
          { key: "title", label: "Title" },
          { key: "why", label: "Why" },
          { key: "date", label: "Next review", type: "date" },
          { key: "notes", label: "Notes", type: "number" },
        ]}
        rows={due.map(({ p, state, own }) => ({
          id: p.id,
          href: `/governance/policies/${p.id}`,
          cells: {
            number: { value: p.number },
            title: { value: p.title, strong: true },
            why:
              state === "overdue"
                ? { value: "Overdue", tone: "bad" }
                : state === "soon"
                  ? { value: "Due soon", tone: "warn" }
                  : { value: "Has notes", tone: "neutral" },
            date: { value: p.nextReview, text: p.nextReview ? formatDate(p.nextReview, format, zone) : "" },
            notes: { value: own },
          },
        }))}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ReviewPage />
    </Suspense>
  );
}
