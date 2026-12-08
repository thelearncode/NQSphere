import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { PageLoading } from "@/components/app-shell/page-parts";
import { SimpleList } from "@/components/policies/simple-list";
import { readPolicies } from "@/lib/policies/read";
import { standingOf } from "@/lib/policies/types";
import { PoliciesHeader } from "../header";

// The pages that open the manual (Introduction, Vision...): written and versioned like a policy.
async function OpeningPage() {
  const me = await requireAuth(AUTH.GOVERNANCE_POLICIES);
  if (!me.service) notFound();
  const manages = hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE);
  const zone = timeZoneOf(me);
  const today = todayIn(zone);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const pages = (await readPolicies(me.service.id, "opening")).filter(
    (p) => !p.archived && (manages || standingOf(p.versions, today).inForce),
  );

  return (
    <>
      <PoliciesHeader me={me} />
      <SimpleList
        id="policy-openings"
        noun={["page", "pages"]}
        empty="No opening pages yet."
        columns={[
          { key: "title", label: "Page" },
          { key: "version", label: "Version", type: "number" },
          { key: "changed", label: "Last change", type: "date" },
        ]}
        rows={pages.map((p) => {
          const { latest } = standingOf(p.versions, today);
          const changed = latest?.publishedAt ?? null;
          return {
            id: p.id,
            href: `/governance/policies/${p.id}`,
            cells: {
              title: { value: p.title, strong: true },
              version: { value: latest?.version ?? null, text: latest ? String(latest.version) : "Not written" },
              changed: { value: changed?.slice(0, 10) ?? null, text: changed ? formatDate(changed, format, zone) : "" },
            },
          };
        })}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <OpeningPage />
    </Suspense>
  );
}
