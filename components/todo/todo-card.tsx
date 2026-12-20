import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getMyTodos } from "@/lib/todo/engine";
import { totalOf } from "@/lib/todo/types";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { TodoFailed, TodoRows } from "@/components/todo/todo-rows";
import { OtherModeLine } from "@/components/todo/other-mode-line";

/** How many rows the card of Home shows; the rest is behind "View all". */
const ON_HOME = 5;

/** To do on the right of Home: the first 5 (red first), and "View all N" to the /todo page. */
export async function TodoCard() {
  const { rows, failed } = await getMyTodos();
  const total = totalOf(rows);
  return (
    <>
      <SectionLabel label="To do" note={`${total} pending`} />
      <Panel>
        <TodoRows rows={rows.slice(0, ON_HOME)} />
        {rows.length > ON_HOME && (
          <div className="mt-1 border-t border-nq-line pt-3">
            <Link href="/todo" className="inline-flex items-center gap-1 text-[13px] text-nq-acc hover:underline">
              View all {total} <ArrowRight className="size-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        )}
        <TodoFailed failed={failed} />
      </Panel>
      <Suspense fallback={null}>
        <OtherModeLine />
      </Suspense>
    </>
  );
}

/** While To do is read. */
export function TodoCardLoading() {
  return (
    <>
      <SectionLabel label="To do" />
      <Panel>
        <p className="py-[18px] text-center text-[13px] text-nq-ink3">Loading...</p>
      </Panel>
    </>
  );
}
