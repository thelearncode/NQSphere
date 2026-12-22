import Link from "next/link";
import { Compass, Siren } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { RISK_COLOURS, type RiskLevel } from "@/lib/forms/risk-matrix";
import type { PlanKind } from "@/lib/care-plans/kinds";
import { quickItems, roleOfAccess, STATE_LABELS, STATE_TONES } from "@/lib/care-plans/model";
import type { CarePlan } from "@/lib/care-plans/read";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { PlanTasks, planTasks } from "@/components/care-plans/plan-tasks";
import type { ListColumn, ListRow } from "@/components/list/data-list";

// The list of the plans of one kind (docs/base-medical-condition.md, NQSphere; mockup nqsphere-care-medical-conditions.html):
// a DataList for the coordinator and the admin (docs/base-listas.md), cards for the educator (Irene, 16/12/2026, to be
// confirmed). The same columns for every kind of plan.

export const planHref = (kind: PlanKind, id: string) => `${kind.href}/${id}`;

export function LevelBall({ level }: { level: RiskLevel | null }) {
  if (!level) return <span className="text-nq-ink3">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <i className="inline-block size-3 rounded-full" style={{ background: RISK_COLOURS[level] }} />
      {level}
    </span>
  );
}

export function planColumns(kind: PlanKind): ListColumn[] {
  // Court Order has no risk level in the list: when the order ends matters instead.
  if (kind.confidential) {
    return [
      { key: "child", label: "Child" },
      { key: "plan", label: kind.column ?? "Order" },
      { key: "educator", label: "Educator" },
      { key: "state", label: "State" },
      { key: "with", label: "With" },
      { key: "check", label: "Next check", type: "date" },
      { key: "ends", label: "Order ends", type: "date" },
    ];
  }
  return [
    { key: "child", label: "Child" },
    { key: "plan", label: kind.column ?? "Condition" },
    { key: "level", label: "Level" },
    { key: "educator", label: "Educator" },
    { key: "state", label: "State" },
    { key: "with", label: "With" },
    { key: "created", label: "Created", type: "date" },
    { key: "check", label: "Renewal", type: "date" },
  ];
}

const pendingOf = (p: CarePlan) => (p.missing === "—" ? [] : p.missing.split(", "));

export function planRows(me: CurrentUser, kind: PlanKind, plans: CarePlan[]): ListRow[] {
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return plans.map((p) => {
    const href = planHref(kind, p.id);
    const ends = typeof p.answers.ends_on === "string" && p.status !== "archived" ? p.answers.ends_on : "";
    return {
      id: p.id,
      cells: {
        child: {
          value: p.childName,
          show: (
            <Link href={href} className="font-medium">
              {p.childName}
            </Link>
          ),
        },
        plan: {
          value: p.title,
          also: p.templateName ?? "",
          show: (
            <span>
              {p.title}
              {p.templateName && <span className="block text-xs text-nq-ink3">{p.templateName}</span>}
            </span>
          ),
        },
        level: { value: p.level ?? "—", show: <LevelBall level={p.level} /> },
        educator: { value: p.educators.length ? p.educators : ["—"], text: p.educators.join(", "), show: p.educators.join(", ") || "—" },
        // The state and, under it in red, what is still pending: a green "Signed" alone read as "all done" (Irene,
        // 22/12/2026). Each pending thing can be filtered from the header too.
        state: {
          value: [STATE_LABELS[p.state], ...pendingOf(p)],
          text: [STATE_LABELS[p.state], ...pendingOf(p)].join(", "),
          show: (
            <span className="flex flex-col items-start gap-1">
              <Pill tone={STATE_TONES[p.state]}>{STATE_LABELS[p.state]}</Pill>
              {pendingOf(p).map((x) => (
                <Pill key={x} tone="bad">
                  {x}
                </Pill>
              ))}
            </span>
          ),
        },
        with: { value: p.with },
        created: { value: p.startedOn, text: formatDate(p.startedOn, fmt, timeZone), show: formatDate(p.startedOn, fmt, timeZone) },
        ends: { value: ends || null, text: ends ? formatDate(ends, fmt, timeZone) : "", show: ends ? formatDate(ends, fmt, timeZone) : "—" },
        check: {
          value: p.status === "archived" ? null : p.reviewOn,
          text: p.reviewOn && p.status !== "archived" ? formatDate(p.reviewOn, fmt, timeZone) : "",
          show: p.reviewOn && p.status !== "archived" ? formatDate(p.reviewOn, fmt, timeZone) : "—",
        },
      },
    };
  });
}

/**
 * The cards of the educator, the assistant and the parent: what she has to do (numbered, with buttons) and what to know in an
 * emergency. A parent's cards take the whole width and leave out what is internal to the service: the risk level and
 * "Missing … with" (Irene, 22/12/2026).
 */
export function PlanCards({ me, kind, plans, parent }: { me: CurrentUser; kind: PlanKind; plans: CarePlan[]; parent?: boolean }) {
  // Both dates on the card too, like the list and the top of the plan (Irene, 22/12/2026).
  const day = (d: string) => formatDate(d, me.profile?.dateFormat ?? "dd/mm/yyyy", timeZoneOf(me));
  const GuideIcon = kind.calmGuide ? Compass : Siren;
  if (plans.length === 0) return <Panel className="text-[13px] text-nq-ink2">No plans.</Panel>;
  return (
    // The whole width of the screen: one plan fills it, more share it when each still has room (Irene, 22/12/2026).
    <div className={parent ? "grid gap-3" : "grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(560px,100%),1fr))]"}>
      {plans.map((p) => {
        const quick = quickItems(p.frame, p.answers);
        const role = roleOfAccess(p.access);
        const tasks = role && (role !== "parent" || p.isParent) ? planTasks(kind, p, role) : [];
        const medicine = parent && p.steps.some((s) => s.key === "med_received" && !s.later && s.state !== "done");
        return (
          // The whole card opens the plan (Irene, 22/12/2026): the link of the name is stretched over it.
          <Panel key={p.id} className="relative space-y-3 transition-colors hover:border-nq-acc/50">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link href={planHref(kind, p.id)} className={`after:absolute after:inset-0 after:rounded-[14px] ${parent ? "text-lg font-medium" : "font-medium"}`}>
                  {p.childName}
                </Link>
                <p className="text-[13px] text-nq-ink2">{p.title}</p>
                <p className="text-xs text-nq-ink3">
                  Created {day(p.startedOn)}
                  {p.reviewOn && p.status !== "archived" && !kind.confidential && ` · Renewal ${day(p.reviewOn)}`}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[13px]">
                {parent ? <span className="text-nq-ink3">Version {p.revision}</span> : <LevelBall level={p.level} />}
                <Pill tone={STATE_TONES[p.state]}>{STATE_LABELS[p.state]}</Pill>
                {!parent &&
                  pendingOf(p).map((x) => (
                    <Pill key={x} tone="bad">
                      {x}
                    </Pill>
                  ))}
              </div>
            </div>
            <PlanTasks tasks={tasks} />
            {quick.length > 0 && (
              <div className={`rounded-lg px-3 py-2 text-[13px] ${kind.calmGuide ? "bg-nq-accbg" : "bg-nq-badbg"}`}>
                <p className={`mb-1 flex items-center gap-1.5 font-medium ${kind.calmGuide ? "text-nq-acc" : "text-nq-bad"}`}>
                  <GuideIcon className="size-4" strokeWidth={1.75} /> {p.frame.plan?.quickTitle ?? "In an emergency"}
                </p>
                <div className="grid gap-x-6 gap-y-1 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
                  {quick.map((q) => (
                    <p key={q.key} className="whitespace-pre-line">
                      <span className="font-medium">{q.label}:</span> {q.text}
                    </p>
                  ))}
                </div>
              </div>
            )}
            {!parent && p.missing !== "—" && (
              <p className="text-[13px] font-medium text-nq-bad">
                Missing: {p.missingLine || p.missing}
              </p>
            )}
            {medicine && <p className="text-[13px] text-nq-ink3">Remember to bring the medicine to the educator.</p>}
          </Panel>
        );
      })}
    </div>
  );
}
