import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { readContact } from "@/lib/children/read";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ParentFileView } from "@/components/children/parent-file";

// The file of an adult of the children (docs/base-ninos-padres.md). It opens from Parents and from the people of a
// child. The database decides who sees it (public.contact_access); an assistant or a relief only sees the people in the
// child's file, not this file.
async function ParentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireAuth(AUTH.MASTER_DATA_PARENTS);
  const person = await readContact(id, me);
  if (person.access !== "edit" && person.access !== "view") notFound();
  return <ParentFileView person={person} me={me} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ParentPage params={params} />
    </Suspense>
  );
}
