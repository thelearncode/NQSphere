"use client";

import { useEffect } from "react";
import { FoldBody, FoldToggle, useFold } from "@/components/app-shell/fold";

// One section of the plan that folds (docs/base-growth-plan.md, "Fila de pasos e índice"; Irene, 07/12/2026: the
// self-assessment takes room and is not used again during the year). The body is hidden, not removed, so what is being typed
// in it is not lost. Opens by itself when a box of the steps or the index points to it.

export function PlanSection({
  id,
  number,
  title,
  summary,
  defaultOpen,
  rememberAs,
  children,
}: {
  id: string;
  number: number;
  title: string;
  /** What shows next to the title while it is folded. */
  summary?: string;
  defaultOpen: boolean;
  /** The plan and the section, so it stays as the person left it. */
  rememberAs: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useFold(rememberAs, defaultOpen);

  useEffect(() => {
    const target = `#${id}`;
    const openIfMine = () => {
      if (window.location.hash === target) setOpen(true);
    };
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href^='#']") : null;
      if (link?.getAttribute("href") === target) setOpen(true);
    };
    openIfMine();
    window.addEventListener("hashchange", openIfMine);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", openIfMine);
      document.removeEventListener("click", onClick);
    };
  }, [id, setOpen]);

  return (
    <section id={id} className="scroll-mt-28 space-y-3">
      <h2 className="overflow-hidden rounded-xl bg-nq-area text-base font-semibold text-white">
        <FoldToggle open={open} onToggle={() => setOpen(!open)} className="w-full gap-2.5 px-4 py-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-sm text-nq-area">{number}</span>
          {title}
          {!open && summary && <span className="text-[13px] font-normal text-white/80">· {summary}</span>}
        </FoldToggle>
      </h2>
      <FoldBody open={open}>{children}</FoldBody>
    </section>
  );
}
