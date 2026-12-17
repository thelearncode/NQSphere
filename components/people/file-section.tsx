"use client";

import { FoldBody, FoldToggle, useFold } from "@/components/app-shell/fold";

/**
 * A section of the file of a person that folds (Irene, 16/12/2026: "las secciones se deberían poder plegar"). The header
 * says what is inside, so most of the time it does not need to be opened. It starts folded and stays as the person left
 * it: the same section is remembered for every file (id), not one file at a time.
 */
export function FileSection({
  id,
  title,
  summary,
  children,
}: {
  id: string;
  title: string;
  summary?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useFold(`person-file:${id}`, false);
  return (
    <section className="mb-2.5">
      <FoldToggle
        open={open}
        onToggle={() => setOpen(!open)}
        className="w-full flex-wrap gap-x-3 gap-y-1 rounded-[14px] border border-nq-line bg-white px-5 py-3.5 hover:bg-[#FAFAF8]"
      >
        <span className="min-w-[170px] font-medium">{title}</span>
        {summary && <span className="text-[13px] text-nq-ink2">{summary}</span>}
      </FoldToggle>
      <FoldBody open={open} className="mt-2.5">
        {children}
      </FoldBody>
    </section>
  );
}
