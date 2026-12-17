import Link from "next/link";
import { EducatorButtons } from "@/components/people/educator-buttons";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { entryByKey } from "@/lib/menu/definition";
import { createClient } from "@/lib/supabase/server";

/**
 * On top of a menu opened from the file of an educator (?educator=<id>): who it is filtered by, the way back to her
 * file, the way to see all, and her buttons with the open one marked (like the buttons of a child).
 */
export async function EducatorTop({ me, educatorId, current }: { me: CurrentUser; educatorId: string; current: string }) {
  if (educatorId === me.id || !hasAuth(me, AUTH.MASTER_DATA_THE_TEAM)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("app_users").select("full_name").eq("id", educatorId).maybeSingle();
  const name = data?.full_name as string | undefined;
  if (!name) return null;
  const href = entryByKey(current)?.href;
  return (
    <>
      <p className="mb-2 flex flex-wrap items-center gap-x-3 text-[13px] text-nq-ink2">
        <span className="font-medium text-nq-ink">{name}</span>
        <Link href={`/master-data/the-team/${educatorId}`} className="text-nq-acc hover:underline">
          Her file
        </Link>
        {href && (
          <Link href={href} className="text-nq-acc hover:underline">
            All educators
          </Link>
        )}
      </p>
      <EducatorButtons me={me} educatorId={educatorId} current={current} />
    </>
  );
}
