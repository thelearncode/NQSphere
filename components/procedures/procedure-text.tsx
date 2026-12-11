import type { Words } from "@/lib/procedures/types";

// A procedure as it is read, on screen and on paper. No hooks: server and client.

export type ShownStep = Words & { changed?: boolean };

/** What one step says, without its name. */
export function StepBody({ step }: { step: Words }) {
  return (
    <>
      {step.why && (
        <p className="mt-1 text-sm text-nq-ink2">
          <span className="font-medium">Why:</span> {step.why}
        </p>
      )}
      {(step.who || step.where) && (
        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-nq-ink3">
          {step.who && <span className="rounded-full bg-nq-page px-2 py-0.5 text-nq-ink2">{step.who}</span>}
          {step.where && <span>{step.where}</span>}
        </p>
      )}
      {step.does.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {step.does.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
      {step.then && (
        <p className="mt-2 text-sm text-nq-ink2">
          <span className="font-medium">Then:</span> {step.then}
        </p>
      )}
    </>
  );
}

export function ProcedureText({ intro, steps }: { intro: string; steps: ShownStep[] }) {
  return (
    <div className="space-y-5">
      {intro && <p className="whitespace-pre-line text-sm">{intro}</p>}
      <ol className="space-y-5">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 break-inside-avoid">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-xs font-medium text-nq-acc">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{s.title}</p>
              {s.changed && <p className="text-xs text-nq-warn print:hidden">This step has changed in the app.</p>}
              <StepBody step={s} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
