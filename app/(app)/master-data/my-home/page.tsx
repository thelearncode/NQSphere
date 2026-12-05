import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { readAnswersOf } from "@/lib/forms/records";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { RecordSheet } from "@/components/forms/record-sheet";

// Master Data -> My Home: the educator's own home (Irene, 04/12/2026: a master of its own, like Animals). The questions
// are the form "home" of the service (lib/forms); Emergency and the other screens read the answers from here.
async function MyHomePage() {
  const me = await requireAuth(AUTH.MASTER_DATA_MY_HOME);
  const profile = (await readAnswersOf("team_member", [me.id])).get(me.id) ?? {};
  return (
    <>
      <PageTitle title="My Home" subtitle="Where you care for the children: the address, the emergency things, the floor plan." />
      {profile.relief_only === "yes" && (
        <p className="mb-4 rounded-lg bg-nq-warnbg px-3.5 py-2.5 text-[13px] text-nq-warn">
          Your professional details say you are a relief educator, without a home of your own for care. If that has
          changed, tell your coordinator.
        </p>
      )}
      <RecordSheet kindKey="home" recordId={me.id} me={me} about={["Educator", me.profile?.fullName ?? ""]} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyHomePage />
    </Suspense>
  );
}
