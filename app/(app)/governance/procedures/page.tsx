import { Suspense } from "react";
import { PageLoading } from "@/components/app-shell/page-parts";
import { ProcedureListScreen } from "@/components/procedures/list-screen";
import { procedureScope } from "@/lib/procedures/scope";

// Governance -> Procedures (docs/base-procedimientos.md). One screen for every role: what each one sees and can do comes
// from their codes and the roles ticked on each procedure, and the database checks it.

async function ProceduresPage() {
  return <ProcedureListScreen scope={await procedureScope(null)} />;
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProceduresPage />
    </Suspense>
  );
}
