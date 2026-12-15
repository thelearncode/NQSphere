import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ProcedureViewScreen } from "@/components/procedures/view-screen";
import { procedureScope } from "@/lib/procedures/scope";

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ v?: string }> };

async function ProcedurePage({ params, searchParams }: Props) {
  const [{ ref }, { v }] = await Promise.all([params, searchParams]);
  return <ProcedureViewScreen scope={await procedureScope(null)} procedureRef={ref} v={v} />;
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProcedurePage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
