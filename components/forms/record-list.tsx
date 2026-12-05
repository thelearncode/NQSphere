import { notFound } from "next/navigation";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { readList, type ListView } from "@/lib/forms/records";
import { RecordListView, type RecordListViewProps } from "@/components/forms/record-list-view";

// The list of the records of one educator for a master that is a list (her animals...): reads them with RLS and draws
// the common screen (components/forms/record-list-view.tsx). Used by her own menu entry and by her file in The Team.

/** Reads the list. Not found or not visible = the page is not found. */
export async function readListOrNotFound(kindKey: string, ownerId: string, me: CurrentUser): Promise<ListView> {
  const list = await readList(kindKey, ownerId, me);
  if (!list) notFound();
  return list;
}

export function RecordList({
  list,
  kindKey,
  ownerId,
  me,
  about,
  itemLabel,
  icon,
  openId,
  printTitle,
  counts,
}: {
  list: ListView;
  kindKey: string;
  ownerId: string;
  me: CurrentUser;
  about: [string, string];
  itemLabel: string;
  icon: RecordListViewProps["icon"];
  /** A record to open at once (?open=id: a link from Approvals or To do). */
  openId?: string;
  /** "Print the list" above the list, with this title (Other Adults). */
  printTitle?: string;
  /** A number the app counts per record, as a column (Vehicles: her car seats in it). */
  counts?: RecordListViewProps["counts"];
}) {
  return (
    <RecordListView
      kindKey={kindKey}
      ownerId={ownerId}
      sheetTitle={list.form.kind.sheetTitle}
      about={about}
      itemLabel={itemLabel}
      noun={list.shape.noun}
      icon={icon}
      nameKey={list.shape.nameKey}
      lastNameKey={list.shape.lastNameKey}
      ageKey={list.shape.ageKey}
      summaryKeys={list.summaryKeys}
      printTitle={printTitle}
      approvalTexts={list.shape.approval?.texts}
      photoKey={list.shape.photoKey}
      content={list.form.content}
      ctx={list.ctx}
      items={list.items}
      links={list.links}
      canEdit={list.canEdit}
      canAdd={list.canAdd}
      serviceId={list.serviceId}
      serviceName={me.service?.name}
      dateFormat={me.profile?.dateFormat ?? "dd/mm/yyyy"}
      timeZone={timeZoneOf(me)}
      approval={Boolean(list.shape.approval) && !list.summaryKeys}
      canApprove={list.canApprove}
      archiveReasons={list.shape.archiveReasons}
      openId={openId}
      counts={counts}
    />
  );
}
