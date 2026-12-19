import { getMyTodos } from "@/lib/todo/engine";
import type { TodoRow } from "@/lib/todo/types";
import { Panel } from "@/components/app-shell/page-parts";
import { TodoRows } from "@/components/todo/todo-rows";

/**
 * The To do of ONE menu, at the top of its own screen (Irene, 19/12/2026: "me confunde el 2 en la bola… entro y no veo
 * nada"). The small number in the menu counts these rows; this shows them where the number points. The same rows as
 * Home, the bell and /todo (getMyTodos, once per request). `only`: a smaller part (the rows of one child). Nothing if
 * there is nothing to do.
 */
export async function EntryTodo({
  entryKey,
  only,
  title = "To do here",
}: {
  entryKey: string;
  only?: (row: TodoRow) => boolean;
  title?: string;
}) {
  const { rows } = await getMyTodos();
  const mine = rows.filter((r) => r.entryKey === entryKey && (!only || only(r)));
  if (mine.length === 0) return null;
  return (
    <Panel className="mb-5 max-w-3xl">
      <p className="mb-1 text-sm font-medium">{title}</p>
      <TodoRows rows={mine} />
    </Panel>
  );
}
