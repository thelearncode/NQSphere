import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { PageLoading } from "@/components/app-shell/page-parts";
import { PersonFile } from "@/components/people/person-file";

// The file of a person on the platform: their data, roles, exceptions, what they can open today and the history.
// Opened from Users, from a role and from a service. The same file as The Team (components/people/person-file.tsx).
async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.PLATFORM_USERS_MANAGE);
  return <PersonFile id={id} me={me} mode="platform" />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PersonPage params={params} />
    </Suspense>
  );
}
