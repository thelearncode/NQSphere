import { Suspense } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { getCurrentUser, initialsOf } from "@/lib/auth/current-user";
import { getMyTodos } from "@/lib/todo/engine";
import { totalOf } from "@/lib/todo/types";
import { AvatarMenu } from "@/components/app-shell/avatar-menu";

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

/**
 * Top right of every page: the bell (the total of To do; it opens the /todo page) and the photo with the account menu.
 * There is no messages icon: Chats is in the communication bar (docs/base-menu-basico.md).
 */
export async function HeaderActions() {
  const user = await getCurrentUser();
  if (!user) return null;
  const name = user.profile?.fullName ?? user.email ?? "Unknown user";

  return (
    <div className="flex items-center gap-[18px] text-nq-ink2">
      <Link href="/todo" className="relative rounded-md p-0.5 hover:text-nq-ink" aria-label="To do" title="To do">
        <Bell className="size-[22px]" strokeWidth={1.75} />
        <Suspense fallback={null}>
          <BellCount />
        </Suspense>
      </Link>
      <AvatarMenu initials={initialsOf(name)} name={name} email={user.email} roles={user.roles} />
    </div>
  );
}
