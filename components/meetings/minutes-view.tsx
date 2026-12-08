import { CheckSquare, Gavel } from "lucide-react";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { actionLine } from "@/lib/meetings/minutes-doc";
import type { MinutesDoc } from "@/lib/meetings/types";

// Reading the minutes once shared: the same for who manages and for who was invited (from their Calendar).

export function DecisionChip({ title, why }: { title: string; why: string }) {
  return (
    <div className="flex gap-2.5 rounded-[10px] bg-nq-okbg px-3 py-2 text-[13px]">
      <Gavel className="mt-0.5 size-4 shrink-0 text-nq-ok" strokeWidth={1.75} />
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-nq-ink3">Why: {why}</p>
      </div>
    </div>
  );
}

export function ActionChip({ text }: { text: string }) {
  return (
    <div className="flex gap-2.5 rounded-[10px] bg-nq-accbg px-3 py-2 text-[13px]">
      <CheckSquare className="mt-0.5 size-4 shrink-0 text-nq-acc" strokeWidth={1.75} />
      <p>{text}</p>
    </div>
  );
}

export function MinutesView({ doc }: { doc: MinutesDoc }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        {doc.items.map((item, n) => (
          <Panel key={item.id}>
            <p className="text-sm font-medium">
              {n + 1}. {item.title}
            </p>
            {item.detail && <p className="text-xs text-nq-ink3">{item.detail}</p>}
            {item.notes && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{item.notes}</p>}
            <div className="mt-2 space-y-2">
              {item.decisions.map((d) => (
                <DecisionChip key={d.id} title={d.title} why={d.why} />
              ))}
              {item.actions.map((a) => (
                <ActionChip key={a.id} text={actionLine(a)} />
              ))}
            </div>
          </Panel>
        ))}
        {doc.additions.length > 0 && (
          <Panel>
            <p className="mb-2 text-sm font-medium">Added later</p>
            {doc.additions.map((a, i) => (
              <p key={i} className="mb-1.5 whitespace-pre-line text-sm">
                {a.text}
                <span className="block text-xs text-nq-ink3">
                  {a.by} · {a.at}
                </span>
              </p>
            ))}
          </Panel>
        )}
      </div>
      <Panel>
        <p className="mb-2 text-sm font-medium">Who came</p>
        {doc.people.map((p) => (
          <p key={p.id} className="flex items-center justify-between gap-2 py-1 text-[13px]">
            {p.name}
            {p.attendance === "present" ? <Pill tone="ok">Present</Pill> : p.attendance === "apologies" ? <Pill tone="warn">Apologies</Pill> : null}
          </p>
        ))}
        {doc.shared && <p className="mt-3 text-xs text-nq-ink3">{doc.shared}</p>}
      </Panel>
    </div>
  );
}
