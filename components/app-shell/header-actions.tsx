import { Suspense } from "react";
import { Settings2 } from "lucide-react";
import { canUseEducatorLog } from "@/lib/educator-log/access";
import { getCurrentUser, initialsOf, timeZoneOf } from "@/lib/auth/current-user";
import { getMyTodos } from "@/lib/todo/engine";
import { totalOf } from "@/lib/todo/types";
import { BellPanel } from "@/components/app-shell/bell-panel";
import { TodoFailed, TodoRows } from "@/components/todo/todo-rows";
import { AvatarMenu } from "@/components/app-shell/avatar-menu";
import { LogButton } from "@/components/educator-log/log-button";
import { todayIn } from "@/lib/time-zones";
import { MODE_LABEL, modeHref } from "@/lib/auth/modes";

/** The number on the bell: the total of To do. Read apart, so the photo does not wait for it. */
async function BellCount() {
  const { rows } = await getMyTodos();
  const total = totalOf(rows);
  if (total === 0) return null;
  return (
    <b className="absolute -right-[9px] -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-[9px] bg-nq-badfill px-1 text-[10px] font-medium text-white">
      {total > 99 ? "99+" : total}
    </b>
  );
}

/** The first rows of To do (the most urgent come first), for the panel of the bell; the rest is on /todo. */
const IN_PANEL = 8;

async function BellList() {
  const { rows, failed } = await getMyTodos();
  const total = totalOf(rows);
  return (
    <>
      {total > 0 && <p className="mb-2 text-[13px] text-nq-ink3">{total === 1 ? "1 pending" : `${total} pending`}</p>}
      <TodoRows rows={rows.slice(0, IN_PANEL)} />
      <TodoFailed failed={failed} />
    </>
  );
}

/**
 * Top right of every page: the bell (the total of To do; it opens them in a panel on the right) and the photo with the account menu.
 * There is no messages icon: Chats is in the communication bar (docs/base-menu-basico.md).
 */
export async function HeaderActions() {
  const user = await getCurrentUser();
  if (!user) return null;
  const name = user.profile?.fullName ?? user.email ?? "Unknown user";
  const admin = user.modes?.active === "SERVICE_ADMIN";

  return (
    <div className="flex items-center gap-[18px] text-nq-ink2">
      {/* Notes, contacts and to dos about an educator, from any page (docs/base-notas-educadora.md). */}
      {canUseEducatorLog(user) && <LogButton today={todayIn(timeZoneOf(user))} />}
      {/* Admin mode: the words and the icon say it too, not only the colour; a click goes back to the other mode. */}
      {admin && user.modes && (
        <a
          href={modeHref(user.modes.other)}
          title={`Back to ${MODE_LABEL[user.modes.other]} mode`}
          className="hidden items-center gap-[5px] rounded-full border border-nq-acc/30 bg-nq-accbg py-1 pl-2 pr-[11px] text-[12.5px] font-medium text-nq-acc sm:inline-flex"
        >
          <Settings2 className="size-3.5" strokeWidth={1.75} />
          Admin mode
        </a>
      )}
      <BellPanel
        badge={
          <Suspense fallback={null}>
            <BellCount />
          </Suspense>
        }
      >
        <Suspense fallback={<p className="text-[13px] text-nq-ink3">Loading...</p>}>
          <BellList />
        </Suspense>
      </BellPanel>
      <AvatarMenu initials={initialsOf(name)} name={name} email={user.email} roles={user.roles} adminMode={admin} />
    </div>
  );
}
