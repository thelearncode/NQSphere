import Link from "next/link";
import { Compass, Siren } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { RISK_COLOURS, type RiskLevel } from "@/lib/forms/risk-matrix";
import type { PlanKind } from "@/lib/care-plans/kinds";
import { pendingFor, quickItems, roleOfAccess, STATE_LABELS, STATE_TONES } from "@/lib/care-plans/model";
import type { CarePlan } from "@/lib/care-plans/read";
import { Panel, Pill } from "@/components/app-shell/page-parts";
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
  // Court Order has no risk level in the list: who signs for the family and when the order ends matter instead.
  if (kind.confidential) {
    return [
      { key: "child", label: "Child" },
      { key: "plan", label: kind.column ?? "Order" },
      { key: "educator", label: "Educator" },
      { key: "signs", label: "Signs for the family" },
      { key: "state", label: "State" },
      { key: "with", label: "With" },
      { key: "missing", label: "Missing" },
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
    { key: "missing", label: "Missing" },
    { key: "check", label: "Next check", type: "date" },
  ];
}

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
        state: { value: STATE_LABELS[p.state], show: <Pill tone={STATE_TONES[p.state]}>{STATE_LABELS[p.state]}</Pill> },
        with: { value: p.with },
        signs: { value: p.parentName ?? "—" },
        ends: { value: ends || null, text: ends ? formatDate(ends, fmt, timeZone) : "", show: ends ? formatDate(ends, fmt, timeZone) : "—" },
        missing: { value: p.missing },
        check: {
          value: p.status === "archived" ? null : p.reviewOn,
          text: p.reviewOn && p.status !== "archived" ? formatDate(p.reviewOn, fmt, timeZone) : "",
          show: p.reviewOn && p.status !== "archived" ? formatDate(p.reviewOn, fmt, timeZone) : "—",
        },
      },
    };
  });
}

/** The educator's cards: what she needs to know in an emergency, and what is missing. */
export function PlanCards({ kind, plans }: { kind: PlanKind; plans: CarePlan[] }) {
  const GuideIcon = kind.calmGuide ? Compass : Siren;
  if (plans.length === 0) return <Panel className="text-[13px] text-nq-ink2">No plans.</Panel>;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {plans.map((p) => {
        const quick = quickItems(p.frame, p.answers);
        const role = roleOfAccess(p.access);
        const turn = role && (role !== "parent" || p.isParent) ? pendingFor(role, p) : [];
        return (
          <Panel key={p.id} className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link href={planHref(kind, p.id)} className="font-medium">
                  {p.childName}
                </Link>
                <p className="text-[13px] text-nq-ink2">{p.title}</p>
              </div>
              <div className="flex items-center gap-2 text-[13px]">
                <LevelBall level={p.level} />
                <Pill tone={STATE_TONES[p.state]}>{STATE_LABELS[p.state]}</Pill>
              </div>
            </div>
            {turn.length > 0 && (
              <div className="rounded-lg bg-nq-accbg px-3 py-2 text-[13px]">
                <p className="font-medium text-nq-acc">Needs you</p>
                {turn.map((t) => (
                  <p key={t.key}>
                    <Link href={planHref(kind, p.id)} className="text-nq-acc">
                      {t.text}
                    </Link>
                  </p>
                ))}
              </div>
            )}
            {quick.length > 0 && (
              <div className={`rounded-lg px-3 py-2 text-[13px] ${kind.calmGuide ? "bg-nq-accbg" : "bg-nq-badbg"}`}>
                <p className={`mb-1 flex items-center gap-1.5 font-medium ${kind.calmGuide ? "text-nq-acc" : "text-nq-bad"}`}>
                  <GuideIcon className="size-4" strokeWidth={1.75} /> {p.frame.plan?.quickTitle ?? "In an emergency"}
                </p>
                {quick.map((q) => (
                  <p key={q.key} className="whitespace-pre-line">
                    <span className="font-medium">{q.label}:</span> {q.text}
                  </p>
                ))}
              </div>
            )}
            {p.missing !== "—" && (
              <p className="text-[13px] text-nq-ink2">
                Missing: {p.missing} · with {p.with}
              </p>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
