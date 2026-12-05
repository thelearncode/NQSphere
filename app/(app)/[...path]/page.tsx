import { Suspense } from "react";
import { notFound } from "next/navigation";
import { entryByHref } from "@/lib/menu/definition";
import { requireAuth } from "@/lib/auth/current-user";
import { NotBuilt, PageLoading, PageTitle } from "@/components/app-shell/page-parts";

// Every menu entry whose screen is not built yet lands here (lib/menu/definition.ts): its title and "not built yet".
// Only for people who have the code of the entry. When a screen is built at the same address (for example
// app/(app)/care/medication/page.tsx), Next.js opens it instead of this page: nothing to change here.
async function NotBuiltPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const entry = entryByHref(`/${path.join("/")}`);
  if (!entry || entry.auth === null) notFound();
  await requireAuth(entry.auth);

  return (
    <>
      <PageTitle title={entry.label} />
      <NotBuilt />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ path: string[] }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <NotBuiltPage params={params} />
    </Suspense>
  );
}
