"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { addLinks, removeLink } from "@/lib/team/actions";
import { isCurrent, KIND_LABEL, type LinkKind, type PersonOption, type TeamLink } from "@/lib/team/types";

const TEAM_PATH = "/master-data/the-team";

type Dates = { dateFormat: DateFormat; timeZone: string; today: string };

/**
 * Who works with whom (team_links), seen from either side, and changed from either side by who manages the team (Irene,
 * 05/12/2026: "desde la coordinadora debo poder también"):
 *   - "Her team", in the file of an educator: her coordinators, her assistants and who relieves her. In the file of an
 *     assistant: her coordinators (Irene, 05/12/2026: a coordinator also coordinates assistants).
 *   - "Works with", in the file of a coordinator, an assistant or an educator who relieves: her educators (and, for a
 *     coordinator, her assistants).
 * Many at once: "Who works with whom" on The Team.
 */
export function TeamLinks({
  side,
  personId,
  kinds,
  links,
  options,
  canManage,
  dates,
}: {
  /** educator: the file is of the educator; member: of who works with educators. */
  side: "educator" | "member";
  personId: string;
  kinds: LinkKind[];
  links: TeamLink[];
  /** Who can be added, per kind: people with the role (side educator) or educators (side member). */
  options: Record<LinkKind, PersonOption[]>;
  canManage: boolean;
  dates: Dates;
}) {
  return (
    <Panel className="divide-y divide-nq-line px-0 py-0">
      {kinds.map((kind) => (
        <KindRow
          key={kind}
          side={side}
          kind={kind}
          personId={personId}
          links={links.filter((l) => l.kind === kind)}
          options={options[kind].filter((o) => o.value !== personId)}
          canManage={canManage}
          dates={dates}
        />
      ))}
    </Panel>
  );
}

const MEMBER_LABEL: Record<LinkKind, string> = { coordinator: "Coordinates", assistant: "Assists", relief: "Relieves" };

function KindRow({
  side,
  kind,
  personId,
  links,
  options,
  canManage,
  dates,
}: {
  side: "educator" | "member";
  kind: LinkKind;
  personId: string;
  links: TeamLink[];
  options: PersonOption[];
  canManage: boolean;
  dates: Dates;
}) {
  const [adding, setAdding] = useState(false);
  const { pending, error, run } = useAction();
  const educatorSide = side === "educator";
  // The other person of each link: who works with her, or the educator.
  const other = (l: TeamLink) =>
    educatorSide ? { id: l.memberId, name: l.memberName } : { id: l.educatorId, name: l.educatorName };
  const free = options.filter((o) => !links.some((l) => other(l).id === o.value));
  const label = educatorSide ? KIND_LABEL[kind].many : MEMBER_LABEL[kind];
  // A coordinator coordinates educators and assistants; the other kinds, only educators.
  const whom = !educatorSide && kind === "coordinator" ? "educator or assistant" : "educator";
  const pick = educatorSide ? KIND_LABEL[kind].one : whom === "educator" ? "Educator" : "Educator or assistant";

  return (
    <div className="flex gap-4 px-5 py-3.5">
      <p className="w-36 shrink-0 pt-1 text-[13px] text-nq-ink2">{label}</p>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {links.length === 0 &&
            !adding &&
            (educatorSide && kind === "coordinator" ? (
              <Pill tone="warn">No coordinator yet</Pill>
            ) : (
              <span className="pt-1 text-sm text-nq-ink3">{educatorSide ? "None" : whom === "educator" ? "No educators yet" : "Nobody yet"}</span>
            ))}
          {links.map((l) => {
            const o = other(l);
            return (
              <span
                key={l.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-nq-line bg-white py-0.5 pl-3 pr-1.5 text-sm"
              >
                <Link href={`${TEAM_PATH}/${o.id}`} className="hover:underline">
                  {o.name}
                </Link>
                {kind === "relief" && <ReliefDates link={l} dates={dates} />}
                {canManage && (
                  <button
                    type="button"
                    aria-label={`Remove ${o.name}`}
                    disabled={pending}
                    onClick={() => run(() => removeLink(l.id))}
                    className="rounded-full p-0.5 text-nq-ink3 hover:bg-nq-hover hover:text-nq-ink2"
                  >
                    <X className="size-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </span>
            );
          })}
          {canManage && !adding && free.length > 0 && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] text-nq-acc hover:bg-nq-accbg"
            >
              <Plus className="size-3.5" strokeWidth={1.75} /> Add
            </button>
          )}
          {canManage && !adding && free.length === 0 && (
            <span className="text-xs text-nq-ink3">
              {links.length > 0
                ? educatorSide
                  ? `Every ${KIND_LABEL[kind].one.toLowerCase()} of the team is already here.`
                  : `Every ${whom} of the team is already here.`
                : educatorSide
                  ? kind === "relief"
                    ? "Nobody in the team is a relief educator. It is ticked in their professional details."
                    : `Nobody in the team has the role ${KIND_LABEL[kind].one}.`
                  : whom === "educator" ? "There are no educators to add." : "There is nobody to add."}
            </span>
          )}
        </div>
        {adding && (
          <AddForm
            label={pick}
            relief={kind === "relief"}
            free={free}
            today={dates.today}
            pending={pending}
            onCancel={() => setAdding(false)}
            onAdd={(otherId, startsOn, endsOn) =>
              run(
                () =>
                  addLinks({
                    kind,
                    memberIds: [educatorSide ? otherId : personId],
                    educatorIds: [educatorSide ? personId : otherId],
                    startsOn,
                    endsOn,
                  }),
                () => setAdding(false),
              )
            }
          />
        )}
        <FormError message={error} />
      </div>
    </div>
  );
}

function ReliefDates({ link, dates }: { link: TeamLink; dates: Dates }) {
  const f = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const text = `${link.startsOn ? `from ${f(link.startsOn)}` : "always"}${link.endsOn ? ` to ${f(link.endsOn)}` : ", no end"}`;
  const state = isCurrent(link, dates.today)
    ? null
    : link.startsOn && link.startsOn > dates.today
      ? "Not started"
      : "Ended";
  return (
    <span className="text-xs text-nq-ink3">
      · {text}
      {state && (
        <span className="ml-1.5">
          <Pill>{state}</Pill>
        </span>
      )}
    </span>
  );
}

function AddForm({
  label,
  relief,
  free,
  today,
  pending,
  onCancel,
  onAdd,
}: {
  label: string;
  relief: boolean;
  free: PersonOption[];
  today: string;
  pending: boolean;
  onCancel: () => void;
  onAdd: (otherId: string, startsOn: string | null, endsOn: string | null) => void;
}) {
  const [otherId, setOtherId] = useState("");
  const [startsOn, setStartsOn] = useState(today);
  const [endsOn, setEndsOn] = useState("");

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="space-y-1">
        <span className="block text-xs text-nq-ink3">{label}</span>
        <select value={otherId} onChange={(e) => setOtherId(e.target.value)} className={`${selectClass} w-56`}>
          <option value="">Choose...</option>
          {free.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {relief && (
        <>
          <label className="space-y-1">
            <span className="block text-xs text-nq-ink3">From</span>
            <Input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} className="h-9 w-40 bg-white" />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-nq-ink3">To (optional)</span>
            <Input type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} className="h-9 w-40 bg-white" />
          </label>
        </>
      )}
      <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
        Cancel
      </Button>
      <Button
        type="button"
        disabled={!otherId || (relief && !startsOn) || pending}
        onClick={() => onAdd(otherId, relief ? startsOn : null, relief && endsOn ? endsOn : null)}
      >
        {pending ? "Saving..." : "Add"}
      </Button>
    </div>
  );
}

