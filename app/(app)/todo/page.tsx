import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getMyTodos } from "@/lib/todo/engine";
import { totalOf } from "@/lib/todo/types";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { TodoFailed, TodoRows } from "@/components/todo/todo-rows";
import { OtherModeLine } from "@/components/todo/other-mode-line";

// To do, the whole list (from the bell and from "View all" on Home). The same page for everybody: each person sees
// only the To do of the menus they can open (docs/base-todo-aprobaciones.md).
async function TodoPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const { rows, failed } = await getMyTodos();
  const total = totalOf(rows);
  return (
    <>
      <PageTitle title="To do" subtitle={total === 1 ? "1 pending" : `${total} pending`} />
      <Panel className="max-w-3xl">
        <TodoRows rows={rows} />
        <TodoFailed failed={failed} />
      </Panel>
      <div className="max-w-3xl">
        <Suspense fallback={null}>
          <OtherModeLine />
        </Suspense>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TodoPage />
    </Suspense>
  );
}
