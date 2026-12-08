import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageLoading } from "@/components/app-shell/page-parts";
import { EditorPage } from "../../editor-page";

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  return <EditorPage id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Edit params={params} />
    </Suspense>
  );
}
