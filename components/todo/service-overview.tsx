import Link from "next/link";
import { ArrowRight, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { entryByKey } from "@/lib/menu/definition";
import { getServiceOverview } from "@/lib/todo/engine";
import { overviewLines } from "@/lib/todo/types";
import { MENU_ICONS } from "@/components/app-shell/icons";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";
import { TodoFailed } from "@/components/todo/todo-rows";

// The situation of the service, for who follows it (Irene, 21/12/2026): what others have to do and the coordinator only
// controls (an educator's documents). It is not To do: she cannot close it herself, so it does not count in the bell or the
// menu. docs/base-todo-aprobaciones.md.

/** How many lines the card of Home shows; the rest is behind "View all". */
const ON_HOME = 5;

export const hrefOfEntry = (key: string) => entryByKey(key)?.href ?? "/";

/** One line per menu: a dot (red if any is red), what it is, the menu it comes from and one button. */
export function OverviewRows({ lines }: { lines: ReturnType<typeof overviewLines> }) {
  return (
    <div>
      {lines.map((l) => {
        const Icon = MENU_ICONS[l.entryIcon];
        return (
          <div key={l.entryKey} className="flex gap-3 border-t border-nq-line py-3 first:border-t-0 first:pt-1">
            <span
              className={cn("mt-[7px] size-2 shrink-0 rounded-full", l.red ? "bg-nq-badfill" : "bg-nq-warnfill")}
              aria-label={l.red ? "Urgent" : "Soon"}
            />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{l.title}</p>
              <p className="truncate text-[13px] text-nq-ink3">{l.detail}</p>
              <span className="mt-[3px] inline-flex items-center gap-[3px] text-[11px] text-nq-ink3">
                <Icon className="size-[13px]" strokeWidth={1.75} />
                {l.entryLabel}
              </span>
            </div>
            <Link
              href={l.href}
              className="self-center whitespace-nowrap rounded-lg border border-nq-line2 bg-white px-3.5 py-[7px] text-[13px] hover:bg-nq-hover"
            >
              {l.action}
            </Link>
          </div>
        );
      })}
    </div>
  );
}

/** Everything is fine. */
export function OverviewInOrder() {
  return (
    <div className="py-[18px] text-center text-nq-ink2">
      <CircleCheck className="mx-auto size-6 text-nq-ok" strokeWidth={1.75} />
      <p className="mt-1.5">Everything is in order</p>
    </div>
  );
}

/** Service overview under To do on Home. Nothing for who follows nothing (an educator). */
export async function ServiceOverviewCard() {
  const { rows, failed, watching } = await getServiceOverview();
  if (!watching && rows.length === 0) return null;
  const lines = overviewLines(rows, hrefOfEntry);
  return (
    <div className="mt-6">
      <SectionLabel label="Service overview" note={lines.length ? `${lines.length} to follow up` : undefined} />
      <Panel>
        {lines.length === 0 ? <OverviewInOrder /> : <OverviewRows lines={lines.slice(0, ON_HOME)} />}
        {lines.length > ON_HOME && (
          <div className="mt-1 border-t border-nq-line pt-3">
            <Link href="/service-overview" className="inline-flex items-center gap-1 text-[13px] text-nq-acc hover:underline">
              View all {lines.length} <ArrowRight className="size-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        )}
        {lines.length > 0 && lines.length <= ON_HOME && (
          <div className="mt-1 border-t border-nq-line pt-3">
            <Link href="/service-overview" className="inline-flex items-center gap-1 text-[13px] text-nq-acc hover:underline">
              See the detail <ArrowRight className="size-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        )}
        <TodoFailed failed={failed} />
      </Panel>
    </div>
  );
}
