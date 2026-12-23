import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { Explorer } from "@/components/shared-files/explorer";
import { Reader } from "@/components/shared-files/reader";
import { readPeople, readRoles, readSpace, readTree } from "@/lib/shared-files/read";

// Shared Files (docs/base-knowledge-base.md, "NQSphere: Shared Files"). Who manages it gets the explorer; everybody
// else gets the simple view. The database decides what each one sees.
async function SharedFiles() {
  const me = await requireAuth(AUTH.KNOWLEDGE_BASE_SHARED_FILES);
  const manage = hasAuth(me, AUTH.KNOWLEDGE_BASE_SHARED_FILES_MANAGE);
  const items = await readTree();
  const [people, roles, space] = manage && items ? await Promise.all([readPeople(), readRoles(), readSpace()]) : [[], [], null];

  return (
    <>
      <PageTitle
        title="Shared Files"
        subtitle={manage ? "Documents, photos, videos and links your service shares." : `Documents, photos and videos from ${me.service?.name ?? "your service"}.`}
      />
      {!items ? (
        <Panel>
          <p className="text-sm text-nq-ink2">Shared Files is not ready yet: run its SQL in Supabase.</p>
        </Panel>
      ) : manage ? (
        <Explorer
          items={items}
          people={people}
          roles={roles}
          space={space}
          canBill={hasAuth(me, AUTH.BILLING_MANAGE)}
          dateFormat={me.profile?.dateFormat ?? "dd/mm/yyyy"}
          zone={timeZoneOf(me)}
        />
      ) : (
        <Reader items={items} />
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SharedFiles />
    </Suspense>
  );
}
