import { AUTH } from "@/lib/auth/codes";
import { canUseEducatorLog } from "@/lib/educator-log/access";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { FileSection } from "@/components/people/file-section";
import { FollowUpTabs } from "@/components/educator-log/follow-up-tabs";
import { signPaths } from "@/lib/files/sign";
import { readEntries, readTasks } from "@/lib/educator-log/read";
import { followCounts, followItems, type AutoNotice, type FollowItem } from "@/lib/educator-log/rows";
import { logFolder } from "@/lib/educator-log/types";
import { todayIn } from "@/lib/time-zones";

/** Who sees Follow-up in a file: the Service Admin and the coordinators of the educator (RLS decides what comes back). */
export const canSeeFollowUp = (me: CurrentUser) => canUseEducatorLog(me);

/** Everything about one educator, read once for the file: the section and the top of the file share it. */
export async function readFollowUp(educatorId: string, me: CurrentUser, notices: AutoNotice[]) {
  const [entries, tasks] = await Promise.all([readEntries(educatorId), readTasks(educatorId)]);
  const zone = timeZoneOf(me);
  const photoUrls = me.service ? await signPaths(logFolder(me.service.id), tasks.flatMap((t) => t.photos.map((p) => p.path))) : {};
  const items = followItems({
    entries,
    tasks,
    notices,
    photoUrls,
    me: { id: me.id, admin: hasAuth(me, AUTH.SERVICE_ALL_DATA) },
    format: me.profile?.dateFormat ?? "dd/mm/yyyy",
    zone,
    today: todayIn(zone),
  });
  return { items, counts: followCounts(items), entries };
}

export type FollowUp = Awaited<ReturnType<typeof readFollowUp>>;

/** The section of her file with the tabs (Irene, 20/12/2026). */
export function FollowUpSection({
  educatorId,
  educatorName,
  serviceId,
  followUp,
}: {
  educatorId: string;
  educatorName: string;
  serviceId: string;
  followUp: FollowUp;
}) {
  const { counts } = followUp;
  const summary = [
    counts.situations ? `${counts.situations} ${counts.situations === 1 ? "situation" : "situations"}` : "",
    `${counts.notes} ${counts.notes === 1 ? "note" : "notes"}`,
    counts.toClarify ? `${counts.toClarify} to clarify` : "",
    `${counts.contacts} ${counts.contacts === 1 ? "contact" : "contacts"}`,
    `${counts.todoOpen} to do open`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <FileSection id="follow-up" title="Follow-up" summary={summary}>
      <FollowUpTabs educatorId={educatorId} educatorName={educatorName} serviceId={serviceId} items={followUp.items as FollowItem[]} counts={counts} canWrite />
    </FileSection>
  );
}
