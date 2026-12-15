import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { EditorScreen } from "@/components/procedures/editor-screen";
import { procedureScope } from "@/lib/procedures/scope";

type Props = { params: Promise<{ id: string; ref: string }> };

async function ServiceProcedureEditor({ params }: Props) {
  const { id, ref } = await params;
  return <EditorScreen scope={await procedureScope(id)} procedureRef={ref} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServiceProcedureEditor params={params} />
    </Suspense>
  );
}
