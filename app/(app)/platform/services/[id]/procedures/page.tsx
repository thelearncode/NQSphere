import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ProcedureListScreen } from "@/components/procedures/list-screen";
import { procedureScope } from "@/lib/procedures/scope";

// Platform -> Services -> the service -> Procedures: NQSphere publishes the procedures of each service and reads what
// the service did with them (docs/base-procedimientos.md; Irene, 13/12/2026).
type Props = { params: Promise<{ id: string }> };

async function ServiceProcedures({ params }: Props) {
  const { id } = await params;
  return <ProcedureListScreen scope={await procedureScope(id)} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServiceProcedures params={params} />
    </Suspense>
  );
}
