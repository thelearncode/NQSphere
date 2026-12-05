import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { readChild } from "@/lib/children/read";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ChildFileView } from "@/components/children/child-file";

// The file of a child (docs/base-ninos-padres.md): the same for every role; the database decides what each one sees.
async function ChildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.MASTER_DATA_CHILDREN);
  const child = await readChild(id, me);
  return <ChildFileView child={child} me={me} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ChildPage params={params} />
    </Suspense>
  );
}
