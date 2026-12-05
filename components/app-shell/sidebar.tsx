import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth/current-user";
import { visibleMenu } from "@/lib/menu/visible";
import { OPEN_BLOCKS_COOKIE, parseOpenBlocks } from "@/lib/menu/open-blocks";
import { SidebarNav } from "@/components/app-shell/sidebar-nav";
import { getMyTodos } from "@/lib/todo/engine";
import { countByEntry, type TodoCounts } from "@/lib/todo/types";
import { getCommCounts, type CommCounts } from "@/lib/menu/comm-counts";

function Brand({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2.5 px-[22px] pb-3.5 pt-5">
      <div className="flex size-[34px] items-center justify-center rounded-[9px] bg-nq-accbg text-[15px] font-medium text-nq-acc">
        {name.trim().charAt(0).toUpperCase() || "N"}
      </div>
      <span className="truncate text-base font-medium">{name}</span>
    </div>
  );
}

/** The sidebar of a person: the name of their service (NQSphere for the platform) and their menu. */
export async function Sidebar() {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  const codes = user?.authorizations ?? new Set<string>();
  const menu = visibleMenu(codes, Boolean(user?.profile));
  const openBlocks = parseOpenBlocks(cookieStore.get(OPEN_BLOCKS_COOKIE)?.value);
  // The numbers of To do next to each entry: not awaited here, so the menu shows at once and the numbers arrive after.
  const todoCounts: Promise<TodoCounts> = getMyTodos()
    .then((list) => countByEntry(list.rows))
    .catch(() => ({}));
  // The numbers of the communication bar (what is new: unread updates...), also not awaited.
  const commCounts: Promise<CommCounts> = getCommCounts().catch(() => ({}));

  return (
    <>
      <Brand name={user?.service?.name ?? "NQSphere"} />
      <SidebarNav menu={menu} openBlocks={openBlocks} todoCounts={todoCounts} commCounts={commCounts} />
    </>
  );
}

/** What the sidebar shows while the person is read. */
export function SidebarSkeleton() {
  return (
    <>
      <Brand name="NQSphere" />
      <div className="flex-1" />
    </>
  );
}
