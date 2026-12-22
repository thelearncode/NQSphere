import { Construction } from "lucide-react";
import { cn } from "@/lib/utils";

/** The small link above the title of a detail page, back to its list (as it was left). */
export { BackLink } from "@/components/app-shell/back-link";

// Small pieces every screen of the new design uses (the look of the mockups, docs/mockups).

/** The title of a page, with a line under it. Leaves room on the right for the bell and the photo. */
export function PageTitle({
  title,
  subtitle,
  beside,
}: {
  title: string;
  subtitle?: string;
  /** Next to the title: the wheel of the settings of a screen (components/app-shell/settings-gear.tsx). */
  beside?: React.ReactNode;
}) {
  return (
    <div className="mb-[26px] pr-28">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-medium">{title}</h1>
        {beside}
      </div>
      {subtitle && <p className="mt-1 text-nq-ink2">{subtitle}</p>}
    </div>
  );
}

/** A white card, with a hint of shadow. */
export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-[14px] border border-nq-line bg-white px-5 py-[18px] shadow-[0_1px_2px_rgba(16,24,40,0.05),0_2px_6px_rgba(16,24,40,0.04)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The small grey label above a card, with an optional note on the right. */
export function SectionLabel({ label, note, className }: { label: string; note?: React.ReactNode; className?: string }) {
  return (
    <p className={cn("mb-3 flex justify-between text-[13px] text-nq-ink2", className)}>
      <span>{label}</span>
      {note !== undefined && <span className="text-nq-ink3">{note}</span>}
    </p>
  );
}

const PILL_TONES = {
  neutral: "bg-nq-page text-nq-ink2",
  accent: "bg-nq-accbg text-nq-acc",
  ok: "bg-nq-okbg text-nq-ok",
  warn: "bg-nq-warnbg text-nq-warn",
  bad: "bg-nq-badbg text-nq-bad",
} as const;

/** A small coloured label: a status, a role. */
export function Pill({ tone = "neutral", children }: { tone?: keyof typeof PILL_TONES; children: React.ReactNode }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs", PILL_TONES[tone])}>
      {children}
    </span>
  );
}

/** The page of a menu entry whose screen is not built yet. */
export function NotBuilt({ description }: { description?: string }) {
  return (
    <Panel className="flex items-start gap-3">
      <Construction className="mt-0.5 size-5 shrink-0 text-nq-ink3" strokeWidth={1.75} />
      <div>
        <p className="font-medium">This screen is not built yet.</p>
        <p className="mt-1 text-[13px] text-nq-ink3">{description ?? "It will appear here when its menu is built."}</p>
      </div>
    </Panel>
  );
}

/** What a page shows while it reads its data. */
export function PageLoading() {
  return <p className="text-[13px] text-nq-ink3">Loading...</p>;
}
