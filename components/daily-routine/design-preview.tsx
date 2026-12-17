"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Answers, FormContent } from "@/lib/forms/types";
import { Panel } from "@/components/app-shell/page-parts";
import { tones } from "@/components/daily-routine/icons";
import { SectionBadge, SectionFields } from "@/components/daily-routine/parts";
import { boardSections, checkSectionOf, isSleep, routineSections } from "@/lib/daily-routine/model";

// "Preview the board" of a Daily Routine design (docs/base-daily-routine.md, NQSphere 10/12/2026; mockup #design): the
// buttons the educators get and what each entry asks. Nothing is saved.

export function BoardPreview({ content }: { content: FormContent }) {
  const sections = routineSections(content);
  const buttons = boardSections(sections);
  const check = checkSectionOf(sections);
  const [key, setKey] = useState(buttons[0]?.key ?? "");
  const [answers, setAnswers] = useState<Record<string, Answers>>({});
  const open = buttons.find((s) => s.key === key);
  const ask = (k: string) => ({
    answers: answers[k] ?? {},
    onChange: (a: Answers) => setAnswers((all) => ({ ...all, [k]: a })),
  });
  return (
    <div>
      <p className="mb-3 text-[13px] text-nq-ink2">Preview of the educator&apos;s board: try the buttons and the answers. Nothing is saved.</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {buttons.map((s) => {
          const on = key === s.key;
          const t = tones(s.colour);
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={on}
              onClick={() => setKey(s.key)}
              className={cn("inline-flex items-center gap-2 rounded-[10px] border bg-white px-3 py-2 text-[13px] hover:bg-nq-page")}
              style={on ? { borderColor: t.fg, background: t.bg, color: t.fg } : undefined}
            >
              <SectionBadge section={s} size="sm" />
              {s.short}
            </button>
          );
        })}
      </div>
      {open ? (
        <Panel className="space-y-4">
          <div className="flex items-center gap-2.5">
            <SectionBadge section={open} />
            <p className="font-medium">{open.title}</p>
          </div>
          <SectionFields section={open} {...ask(open.key)} />
          {isSleep(open) && check && (
            <div className="space-y-3 border-t border-nq-line pt-3">
              <p className="text-[13px] text-nq-ink2">
                {check.title}, every {open.every} minutes:
              </p>
              <SectionFields section={check} {...ask(check.key)} />
            </div>
          )}
        </Panel>
      ) : (
        <Panel>
          <p className="text-[13px] text-nq-ink3">No section is in use.</p>
        </Panel>
      )}
    </div>
  );
}
