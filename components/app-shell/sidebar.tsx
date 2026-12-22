import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth/current-user";
import { visibleMenu } from "@/lib/menu/visible";
import { OPEN_BLOCKS_COOKIE, parseOpenBlocks } from "@/lib/menu/open-blocks";
import { Brand } from "@/components/app-shell/brand";
import { SidebarNav } from "@/components/app-shell/sidebar-nav";
import { ModeSwitch } from "@/components/app-shell/mode-switch";
import { readLogo } from "@/lib/services/logo";
import { getMyTodos, getOtherModeWaiting } from "@/lib/todo/engine";
import { countByEntry, type TodoCounts } from "@/lib/todo/types";
import { getCommCounts, type CommCounts } from "@/lib/menu/comm-counts";

/** The sidebar of a person: the logo or name of their service (NQSphere for the platform) and their menu. */
export async function Sidebar() {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  const codes = user?.authorizations ?? new Set<string>();
  const logo = user?.service ? (await readLogo(user.service.id)).logo : null;
  const menu = visibleMenu(codes, Boolean(user?.profile));
  const openBlocks = parseOpenBlocks(cookieStore.get(OPEN_BLOCKS_COOKIE)?.value);
  // The numbers of To do next to each entry: not awaited here, so the menu shows at once and the numbers arrive after.
  const todoCounts: Promise<TodoCounts> = getMyTodos()
    .then((list) => countByEntry([...list.rows, ...(list.doubles ?? [])]))
    .catch(() => ({}));
  // The numbers of the communication bar (what is new: unread updates...), also not awaited.
  const commCounts: Promise<CommCounts> = getCommCounts().catch(() => ({}));
  // What waits in the other mode (only for who is Coordinator and Service Admin), also not awaited.
  const otherCount: Promise<number> = getOtherModeWaiting()
    .then((r) => r.count)
    .catch(() => 0);

  return (
    <>
      <Brand name={user?.service?.name ?? "NQSphere"} logo={logo} />
      {user?.modes && <ModeSwitch active={user.modes.active} otherCount={otherCount} />}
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
