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
import { readList } from "@/lib/helpdesk/read";
import type { TicketRow } from "@/lib/helpdesk/types";
import { readTodosOfPerson, type PersonTodos } from "@/lib/todo/person";

/** Who sees Follow-up in a file: the Service Admin and the coordinators of the educator (RLS decides what comes back). */
export const canSeeFollowUp = (me: CurrentUser) => canUseEducatorLog(me);

/** Everything about one educator, read once for the file: the section and the top of the file share it. */
export async function readFollowUp(educator: { id: string; name: string }, me: CurrentUser, notices: AutoNotice[]) {
  const educatorId = educator.id;
  // Her own To do, from every menu (Irene, 21/12/2026), the same providers as her To do: lib/todo/person.ts. A menu that
  // fails does not hide the rest.
  const [entries, tasks, tickets, engine] = await Promise.all([
    readEntries(educatorId),
    readTasks(educatorId),
    readHerTickets(educator.name),
    readTodosOfPerson(educator).catch((): PersonTodos => ({ items: [], notYet: [], failed: ["her To do"] })),
  ]);
  const fromMenus: AutoNotice[] = engine.items
    // "info" is grey: it is waiting for somebody else and asks nothing of her.
    .filter((i) => i.urgency !== "info")
    .map((i) => ({ text: i.title, detail: i.detail, href: i.href, link: i.action, urgency: i.urgency === "red" ? "red" : "orange", area: i.entryLabel, due: i.due }));
  const zone = timeZoneOf(me);
  const photoUrls = me.service ? await signPaths(logFolder(me.service.id), tasks.flatMap((t) => t.photos.map((p) => p.path))) : {};
  const items = followItems({
    entries,
    tasks,
    notices: [...fromMenus, ...notices],
    tickets,
    photoUrls,
    me: { id: me.id, admin: hasAuth(me, AUTH.SERVICE_ALL_DATA) },
    format: me.profile?.dateFormat ?? "dd/mm/yyyy",
    zone,
    today: todayIn(zone),
  });
  return { items, counts: followCounts(items), entries, todoNotes: { notYet: engine.notYet, failed: engine.failed } };
}

/**
 * The Helpdesk tickets she asked (Irene, 21/12/2026), as far as the person who looks may see them (public.helpdesk_list:
 * her coordinator, or the Service Admin). The list has her name, not her id: the same name twice in a service would mix
 * them (Opción, to improve when helpdesk_list gives the id).
 */
async function readHerTickets(name: string): Promise<TicketRow[]> {
  const list = await readList();
  if (!list.ok) return [];
  const who = name.trim().toLowerCase();
  return list.data.filter((t) => t.requesterName.trim().toLowerCase() === who && t.writtenByName === null);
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
    counts.toConfirm ? `${counts.toConfirm} to confirm` : "",
    counts.helpdeskOpen ? `${counts.helpdeskOpen} ${counts.helpdeskOpen === 1 ? "ticket" : "tickets"} open` : "",
    `${counts.contacts} ${counts.contacts === 1 ? "contact" : "contacts"}`,
    `${counts.todoOpen} to do open`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <FileSection id="follow-up" title="Follow-up" summary={summary}>
      <FollowUpTabs educatorId={educatorId} educatorName={educatorName} serviceId={serviceId} items={followUp.items as FollowItem[]} counts={counts} todoNotes={followUp.todoNotes} canWrite />
    </FileSection>
  );
}
