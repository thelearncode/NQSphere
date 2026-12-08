import Link from "next/link";
import { Plus, Settings2 } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/app-shell/page-parts";
import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import { PrintManualButton } from "@/components/policies/print-policies";

/** The title of the three views of Policies, with the buttons of who manages. */
export function PoliciesHeader({ me, toReview = 0 }: { me: CurrentUser; toReview?: number }) {
  const manages = hasAuth(me, AUTH.GOVERNANCE_POLICIES_MANAGE);
  return (
    <>
      <PageTitle
        title="Policies"
        subtitle={`${me.service?.name ?? ""} policies and procedures`}
        beside={
          <SegmentedLinks
            options={[
              { href: "/governance/policies", label: "Policies" },
              ...(manages ? [{ href: "/governance/policies/review", label: "To review", count: toReview }] : []),
              { href: "/governance/policies/opening", label: "Opening pages" },
            ]}
          />
        }
      />
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <PrintManualButton />
        {manages && (
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/governance/policies/sections">
                <Settings2 />
                Sections
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/governance/policies/new">
                <Plus />
                New policy
              </Link>
            </Button>
          </>
        )}
      </div>
    </>
  );
}
