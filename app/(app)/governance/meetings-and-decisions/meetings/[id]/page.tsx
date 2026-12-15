import { Suspense } from "react";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { weekdayOf } from "@/lib/calendar/days";
import { BackLink, PageLoading, PageTitle, Pill } from "@/components/app-shell/page-parts";
import { MeetingButton } from "@/components/meetings/meeting-form";
import { AgendaBoard, MeetingButtons, MinutesBoard, type OpenAction } from "@/components/meetings/meeting-screen";
import { MinutesView } from "@/components/meetings/minutes-view";
import { PrintButton } from "@/components/meetings/print";
import { minutesDoc, minutesPaper } from "@/lib/meetings/minutes-doc";
import { readDecisionOptions } from "@/lib/meetings/options";
import {
  readActions,
  readAnswers,
  readAttendees,
  readDecisions,
  readItems,
  readMeeting,
  readMeetings,
  readOfficeAddress,
  readTopics,
} from "@/lib/meetings/read";
import { BASE_PATH, LAST_ACTIONS_ITEM, MEETING_KINDS, timeText } from "@/lib/meetings/types";

// One meeting: its agenda, then its minutes on top of it, then the shared copy.
type Props = { params: Promise<{ id: string }> };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

async function MeetingPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireAuth(AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS);
  const meeting = await readMeeting(id);
  if (!me.service || !meeting) notFound();

  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const write = (d: string) => formatDate(d, format, zone);
  const [items, people, decisions, actions, all, options, answers, topics, office] = await Promise.all([
    readItems(id),
    readAttendees(id),
    readDecisions(me.service.id),
    readActions({ serviceId: me.service.id }),
    readMeetings(me.service.id),
    readDecisionOptions(me),
    meeting.status === "agenda" ? readAnswers(id) : new Map<string, string>(),
    meeting.status === "agenda" ? readTopics(me.service.id) : [],
    meeting.status === "shared" ? "" : readOfficeAddress(me.service.id),
  ]);
  // Only the meetings of this service the person can see are in the list.
  if (!all.some((m) => m.id === id)) notFound();

  const when = [`${DAYS[weekdayOf(meeting.heldOn)]} ${write(meeting.heldOn)}`, timeText(meeting.start, meeting.end), meeting.place]
    .filter(Boolean)
    .join(" · ");
  const doc = minutesDoc(meeting, items, people, decisions, actions, { when, write });

  // What is still open from earlier meetings of the same type.
  const earlier = new Set(all.filter((m) => m.kind === meeting.kind && m.id !== id && m.heldOn <= meeting.heldOn).map((m) => m.id));
  const carried: OpenAction[] = actions
    .filter((a) => !a.doneAt && a.meetingId && earlier.has(a.meetingId))
    .map((a) => ({ id: a.id, text: [a.title, a.assigneeName, a.due ? write(a.due) : ""].filter(Boolean).join(" · ") }));

  const step = meeting.status === "agenda" ? 0 : meeting.status === "minutes" ? 1 : 2;
  const canDelete = meeting.status === "agenda" && !decisions.some((d) => d.meetingId === id) && !actions.some((a) => a.meetingId === id);

  return (
    <>
      <BackLink href={`${BASE_PATH}/meetings`} label="Meetings" />
      <PageTitle
        title={meeting.title}
        subtitle={`${MEETING_KINDS[meeting.kind]} · ${when}`}
        beside={meeting.confidential ? <Pill>Confidential</Pill> : undefined}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["1 · Agenda", "2 · Minutes", "3 · Shared"].map((label, i) => (
          <span
            key={label}
            className={cn(
              "rounded-[10px] border px-4 py-1.5 text-[13px]",
              i < step || step === 2
                ? "border-nq-okbg bg-nq-okbg text-nq-ok"
                : i === step
                  ? "border-nq-ink bg-white font-medium"
                  : "border-nq-line2 bg-white text-nq-ink3",
            )}
          >
            {label}
          </span>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap justify-end gap-2">
        <PrintButton doc={minutesPaper(me.service.name, doc, meeting.status === "agenda" ? "Agenda" : "Minutes")} />
        {meeting.status !== "shared" && (
          <MeetingButton
            team={options.team.filter((p) => p.id !== me.id)}
            office={office}
            initial={{
              id,
              title: meeting.title,
              kind: meeting.kind,
              heldOn: meeting.heldOn,
              start: meeting.start ?? "",
              end: meeting.end ?? "",
              place: meeting.place,
              confidential: meeting.confidential,
              guests: people.map((p) => p.id).filter((p) => p !== meeting.createdBy),
            }}
          />
        )}
        <MeetingButtons meetingId={id} status={meeting.status} sent={meeting.invitedAt !== null} canDelete={canDelete} />
      </div>

      {meeting.status === "agenda" ? (
        <AgendaBoard
          meetingId={id}
          items={doc.items}
          carriedTitle={LAST_ACTIONS_ITEM}
          carried={carried}
          invited={people.map((p) => ({ id: p.id, name: p.name, answer: p.id === meeting.createdBy ? "organiser" : (answers.get(p.id) ?? "waiting") }))}
          sent={meeting.invitedAt !== null}
          topics={topics}
        />
      ) : meeting.status === "minutes" ? (
        <MinutesBoard
          meetingId={id}
          heldOn={meeting.heldOn}
          confidential={meeting.confidential}
          items={doc.items}
          carriedTitle={LAST_ACTIONS_ITEM}
          carried={carried}
          people={people}
          options={options}
        />
      ) : (
        <MinutesView doc={doc} />
      )}
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <MeetingPage params={params} />
    </Suspense>
  );
}
