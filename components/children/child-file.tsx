import Link from "next/link";
import { Ban, DoorOpen } from "lucide-react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import type { ChildFile } from "@/lib/children/read";
import { ageOf, daysText, openRows, STATUS_LABEL } from "@/lib/children/types";
import { BackLink, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { FormSheet } from "@/components/forms/form-sheet";
import { sheetProps } from "@/components/forms/record-sheet";
import { ChildButtons } from "@/components/children/child-buttons";
import { CarePanel } from "@/components/children/care-panel";
import { PeoplePanel } from "@/components/children/people-panel";
import { NeedsPanel } from "@/components/children/needs-panel";
import { ChildHistory } from "@/components/children/child-history";
import { EntryTodo } from "@/components/todo/entry-todo";
import { DeleteChildButton, LeavingButton } from "@/components/children/child-actions";
import { Initials } from "@/components/children/children-screen";
import { ArchiveButton } from "@/components/children/archive-button";
import { PlanAlerts } from "@/components/care-plans/child-alerts";

/**
 * The file of a child, a hub (docs/base-ninos-padres.md, point 4): what you need to know, the Child Registration Form,
 * the people and, on the right, Cared for by, brothers and sisters, and started and left. Under the name, the buttons
 * of the child. The same file for everybody: each one sees and changes what the database lets them.
 */
export function ChildFileView({ child, me }: { child: ChildFile; me: CurrentUser }) {
  const name = `${child.firstName} ${child.lastName}`.trim();
  const dates = { dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me), today: child.today };
  const f = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const edit = child.access === "edit";
  const care = child.access === "care";
  const status = STATUS_LABEL[child.status];
  const open = openRows(child.care, child.today);
  const withWhom = open
    .map((r) => `with ${r.educatorName} on ${daysText(r.days)}`)
    .join("; ");
  const statusText =
    child.status === "leaving" && child.statusDay
      ? `Leaving ${f(child.statusDay)}`
      : child.status === "starting" && child.statusDay
        ? `Starts ${f(child.statusDay)}`
        : status.label;
  // Who changes it: the coordinators of her educators or the Service Admin (the educator asks them).
  const askNote = child.access === "view" ? "Changes: ask your coordinator" : undefined;
  const leaving = child.leaving;

  return (
    <>
      <BackLink href="/master-data/children" label="Children" />
      <div className="mb-4 flex items-center gap-4 pr-28">
        <Initials name={name} size="lg" />
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-medium">
            {name}
            <Pill tone={status.tone}>{statusText}</Pill>
            {child.archived && <Pill>Archived</Pill>}
          </h1>
          <p className="mt-0.5 text-nq-ink2">
            {[ageOf(child.dateOfBirth, child.today), child.dateOfBirth ? `born ${f(child.dateOfBirth)}` : null, withWhom]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="ml-auto flex items-start gap-2">
          {child.canSayLeaving && !child.archived && (
            <LeavingButton childId={child.id} firstName={child.firstName} applies={edit} today={child.today} />
          )}
          {edit && <ArchiveButton kind="child" id={child.id} name={name} archived={child.archived} />}
        </div>
      </div>
      <ChildButtons childId={child.id} firstName={child.firstName} access={child.access} current="file" />
      {(edit || child.access === "view") && (
        <EntryTodo entryKey="children" only={(r) => r.id.endsWith(`:${child.id}`)} title={`To do for ${child.firstName}`} />
      )}

      {leaving.status === "waiting" && leaving.lastDay && (
        <p className="mb-4 rounded-lg bg-nq-warnbg px-3.5 py-2.5 text-sm text-nq-warn">
          Leaving on {f(leaving.lastDay)}: waiting for approval. {leaving.reason}
        </p>
      )}
      {(leaving.status === "changes_requested" || leaving.status === "rejected") && leaving.lastDay && (
        <p className="mb-4 rounded-lg bg-nq-page px-3.5 py-2.5 text-sm text-nq-ink2">
          The last day {f(leaving.lastDay)} was {leaving.status === "rejected" ? "not approved" : "sent back"}
          {leaving.comment ? `: ${leaving.comment}` : "."}
        </p>
      )}

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <SectionLabel label="What you need to know" />
          <NeedToKnow child={child} me={me} />

          <SectionLabel label="Documents it needs" note={askNote} className="mt-7" />
          <NeedsPanel childId={child.id} firstName={child.firstName} needs={child.needs} canEdit={edit} dates={dates} />

          {!care && child.form && (
            <>
              <SectionLabel label="Child Registration Form" note={askNote} className="mt-7" />
              <FormSheet {...sheetProps("child", child.id, child.form, me, ["Child", name])} />
            </>
          )}

          <SectionLabel
            label={care ? `Who to call and who can collect ${child.firstName}` : "People"}
            note={askNote ?? (edit ? `Who to call, who can collect ${child.firstName}, who can say yes` : undefined)}
            className="mt-7"
          />
          <PeoplePanel
            childId={child.id}
            childName={child.firstName}
            people={child.people}
            canEdit={edit}
            showApp={!care}
            linkToPeople={hasAuth(me, AUTH.MASTER_DATA_PARENTS) && !care}
            siblings={child.siblings}
          />

          {(edit || child.access === "view") && (
            <>
              <SectionLabel label="History" note="Who did what and when" className="mt-7" />
              <ChildHistory history={child.history} createdAt={child.createdAt} dateFormat={dates.dateFormat} timeZone={dates.timeZone} />
            </>
          )}
        </div>

        <div className="min-w-0">
          <CarePanel childId={child.id} rows={child.care} educators={child.educators} canEdit={edit} dates={dates} />

          {!care && (
            <>
              <SectionLabel label="Brothers and sisters" className="mt-7" />
              <Panel className="space-y-2 py-3">
                {child.siblings.length === 0 && <p className="text-sm text-nq-ink3">None (children who share a parent).</p>}
                {child.siblings.map((s) => {
                  const n = `${s.firstName} ${s.lastName}`.trim();
                  return (
                    <div key={s.id} className="flex items-center gap-2.5 text-sm">
                      <Initials name={n} size="sm" />
                      <Link href={`/master-data/children/${s.id}`} className="text-nq-acc hover:underline">
                        {n}
                      </Link>
                      <span className="text-xs text-nq-ink3">{ageOf(s.dateOfBirth, child.today, true)}</span>
                    </div>
                  );
                })}
              </Panel>

              <SectionLabel label="Started and left" className="mt-7" />
              <Panel className="space-y-1.5 text-sm">
                <Row label="First day" value={child.care.length ? f([...child.care].sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0].startsOn) : "—"} />
                <Row
                  label="Last day"
                  value={child.status === "leaving" || child.status === "left" ? (child.statusDay ? f(child.statusDay) : "—") : "—"}
                />
                {(child.status === "leaving" || child.status === "left") && leaving.reason && leaving.status === "approved" && (
                  <Row label="Why" value={leaving.reason} />
                )}
                <Row label="Added" value={f(child.createdAt)} />
                {child.canDelete && (
                  <div className="pt-2">
                    <DeleteChildButton childId={child.id} name={name} />
                  </div>
                )}
              </Panel>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className="w-20 shrink-0 text-nq-ink3">{label}</span>
      <span className="min-w-0">{value}</span>
    </div>
  );
}

/**
 * "What you need to know": what matters in an emergency, written by the menus themselves (Medical Conditions, Court
 * Order... when they are built: lib/children/buttons.ts). Nothing ticked by hand. Who must not collect shows here too,
 * because it may be the person at the door.
 */
function NeedToKnow({ child, me }: { child: ChildFile; me: CurrentUser }) {
  const mustNot = child.people.filter((p) => p.link.mustNotCollect);
  const items: { key: string; tone: "bad" | "warn"; icon: React.ReactNode; text: React.ReactNode }[] = [
    ...mustNot.map((p) => ({
      key: `mnc-${p.contactId}`,
      tone: "bad" as const,
      icon: <Ban className="size-4 shrink-0 text-nq-bad" strokeWidth={1.75} />,
      text: (
        <>
          <b className="font-medium">{`${p.firstName} ${p.lastName}`.trim()} must not collect {child.firstName}.</b>
          {p.link.mustNotCollectNote ? ` ${p.link.mustNotCollectNote}` : ""}
        </>
      ),
    })),
  ];
  const door = (key: string, label: string, text: string) => {
    if (!text) return;
    items.push({
      key,
      tone: "bad",
      icon: <DoorOpen className="size-4 shrink-0 text-nq-bad" strokeWidth={1.75} />,
      text: (
        <span className="whitespace-pre-line">
          <b className="font-medium">{label}:</b> {text}
        </span>
      ),
    });
  };
  door("arrives", "If that person arrives", child.pickup?.ifArrives ?? "");
  door("days", "Pick-up days", child.pickup?.arrangement ?? "");
  if (child.pickup?.photos.length) {
    items.push({
      key: "photo",
      tone: "bad",
      icon: <DoorOpen className="size-4 shrink-0 text-nq-bad" strokeWidth={1.75} />,
      text: (
        <span className="flex flex-wrap items-center gap-2">
          <b className="font-medium">Photo of the person who must not collect:</b>
          {child.pickup.photos.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket
            <img key={url} src={url} alt="The person who must not collect" className="h-24 rounded-md border border-nq-line object-cover" />
          ))}
        </span>
      ),
    });
  }
  // Under the warnings of the people: the quick guide of the child's plans (or "Nothing yet" if there is nothing at all).
  if (items.length === 0) return <PlanAlerts childId={child.id} me={me} empty />;
  return (
    <div className="space-y-2">
      <PlanAlerts childId={child.id} me={me} empty={false} />
      {items.map((i) => (
        <div
          key={i.key}
          className={`flex items-start gap-2.5 rounded-[14px] border px-4 py-3 text-sm ${
            i.tone === "bad" ? "border-nq-badbg bg-nq-badbg/60" : "border-nq-warnbg bg-nq-warnbg/60"
          }`}
        >
          {i.icon}
          <div>{i.text}</div>
        </div>
      ))}
    </div>
  );
}
