import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PersonFile } from "@/components/people/person-file";

// The file of a person of The Team: the same file as Platform -> Users, in "team" mode (only people of the service,
// team roles, no exceptions). components/people/person-file.tsx.
async function TeamPersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.MASTER_DATA_THE_TEAM);
  return <PersonFile id={id} me={me} mode="team" />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TeamPersonPage params={params} />
    </Suspense>
  );
}
