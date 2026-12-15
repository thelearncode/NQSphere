import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ProcedureViewScreen } from "@/components/procedures/view-screen";
import { procedureScope } from "@/lib/procedures/scope";

type Props = { params: Promise<{ id: string; ref: string }>; searchParams: Promise<{ v?: string }> };

async function ServiceProcedure({ params, searchParams }: Props) {
  const [{ id, ref }, { v }] = await Promise.all([params, searchParams]);
  return <ProcedureViewScreen scope={await procedureScope(id)} procedureRef={ref} v={v} />;
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ServiceProcedure params={params} searchParams={searchParams} />
    </Suspense>
  );
}
