import type { ReactNode } from "react";
import { FileText, Route, type LucideIcon } from "lucide-react";
import { Panel } from "@/components/app-shell/page-parts";
import { ProcedureDiagram } from "@/components/procedures/procedure-diagram";
import { StepBody, type ShownStep } from "@/components/procedures/procedure-text";
import type { FlowLane } from "@/lib/procedures/types";

// A procedure on screen (docs/base-procedimientos.md, "Procedures por áreas"; Irene, 21/12/2026): the contents on the
// left, the text with its diagram in the middle, who and when on the right. On a narrow screen the contents go on top
// and the right column goes under the text. The paper (print) keeps ProcedureText.

export type AboutLine = { label: string; value: ReactNode };

export function ProcedurePage({
  intro,
  steps,
  flow,
  about,
  aside,
}: {
  intro: string;
  steps: ShownStep[];
  flow: FlowLane<number>[] | null;
  about: AboutLine[];
  /** More panels in the right column, under "About this procedure" (what is waiting for who manages it). */
  aside?: ReactNode;
}) {
  const contents = [
    ...(intro ? [{ id: "purpose", label: "Purpose", n: null as number | null }] : []),
    ...(steps.length > 0 ? [{ id: "diagram", label: "Diagram", n: null as number | null }] : []),
    ...steps.map((s, i) => ({ id: `step-${i + 1}`, label: s.title, n: i + 1 })),
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[13rem_minmax(0,1fr)_17rem]">
      <nav aria-label="On this page" className="lg:col-span-2 xl:sticky xl:top-5 xl:col-span-1">
        <p className="mb-2 px-2.5 text-xs text-nq-ink3">On this page</p>
        <ul className="flex flex-wrap gap-1 xl:block xl:space-y-0.5">
          {contents.map((c) => (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                className="flex gap-2 rounded-lg px-2.5 py-1.5 text-[13px] leading-snug text-nq-ink2 hover:bg-nq-page"
              >
                {c.n !== null && <span className="min-w-3.5 font-medium text-nq-ink3">{c.n}</span>}
                {c.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="min-w-0 space-y-4">
        {intro && (
          <Section id="purpose" title="Purpose" icon={FileText}>
            <p className="whitespace-pre-line text-sm leading-relaxed">{intro}</p>
          </Section>
        )}
        {steps.length > 0 && (
          <Section id="diagram" title="Diagram" icon={Route}>
            <div>
              <ProcedureDiagram steps={steps} flow={flow} id="screen" />
            </div>
          </Section>
        )}
        {steps.map((s, i) => (
          <Section key={i} id={`step-${i + 1}`} title={s.title} n={i + 1}>
            {s.changed && <p className="mb-1 text-xs text-nq-warn">This step has changed in the app.</p>}
            <StepBody step={s} />
          </Section>
        ))}
      </div>

      <aside className="space-y-4">
        <Panel>
          <h2 className="mb-1 text-sm font-medium">About this procedure</h2>
          <dl>
            {about.map((a) => (
              <div
                key={a.label}
                className="flex justify-between gap-3 border-b border-nq-line py-2 text-[13px] last:border-0"
              >
                <dt className="whitespace-nowrap text-nq-ink2">{a.label}</dt>
                <dd className="text-right">{a.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        {aside}
      </aside>
    </div>
  );
}

function Section({
  id,
  title,
  n,
  icon: Icon,
  children,
}: {
  id: string;
  title: string;
  n?: number;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-5">
      <Panel>
        <div className="mb-3 flex items-center gap-3 border-b-2 border-[#7DA862] pb-2.5">
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-nq-okbg text-sm font-medium text-nq-ok">
            {n ?? (Icon && <Icon className="size-4" strokeWidth={1.75} />)}
          </span>
          <h2 className="text-[17px] font-medium">{title}</h2>
        </div>
        {children}
      </Panel>
    </div>
  );
}
