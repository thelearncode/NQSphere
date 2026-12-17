import Link from "next/link";
import { Baby, Grid3x3 } from "lucide-react";
import { MENU_ICONS, type MenuIconName } from "@/components/app-shell/icons";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { isDivider, MENU, type MenuEntry } from "@/lib/menu/definition";
import { cn } from "@/lib/utils";

/**
 * The buttons of an educator under her name (Irene, 16/12/2026: from the file of the educator the coordinator reaches
 * all that is hers). Three rows: "Her home" (her masters, given by her file), "Care" and "Safety". The last two are the
 * entries of those blocks of THE menu (lib/menu/definition.ts), plus Children and SAFE care: a new entry of those blocks
 * appears here by itself. Each one opens the same screen as the menu, filtered by the educator (?educator=<id>). From
 * the menu, the coordinator sees all her educators.
 *
 * On top of a filtered menu (`current`) only the row of that menu shows, so the list stays near the top (Irene,
 * 16/12/2026: "sí, solo esa fila").
 *
 * A menu that is not built shows with a dashed border, like the buttons of a child. When it is built and it filters by
 * ?educator=, add its key to FILTERS_BY_EDUCATOR.
 */
const FILTERS_BY_EDUCATOR = new Set([
  "medical-conditions",
  "support-plans",
  "court-order",
  "medication",
  "parent-requirements",
  "daily-routine",
  "weekly-menu",
]);

/** A button of "Her home": the number is how many there are; in colour, how many ask for something. */
export type HomeButton = {
  key: string;
  label: string;
  icon: MenuIconName;
  href: string;
  count?: number;
  tone?: "bad" | "warn";
};

const entriesOf = (block: string): MenuEntry[] =>
  MENU.blocks.flatMap((b) => (!isDivider(b) && b.key === block ? b.entries : []));

const PILL = "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]";
const NOT_BUILT = "border-dashed border-nq-line text-nq-ink3";
const LINK = "border-nq-line bg-white text-nq-ink2 hover:bg-nq-page";
const OPEN = "border-nq-acc bg-nq-accbg font-medium text-nq-acc";

export function EducatorButtons({
  me,
  educatorId,
  current,
  home,
  care = true,
}: {
  me: CurrentUser;
  educatorId: string;
  current?: string;
  /** Only in her file: on top of a filtered menu the way back to it is "Her file". */
  home?: HomeButton[];
  /** false for an assistant: she has no Care or Safety of her own. */
  care?: boolean;
}) {
  const menuButton = (e: MenuEntry, built: boolean) => {
    const Icon = MENU_ICONS[e.icon];
    const inner = (
      <>
        <Icon className="size-4" strokeWidth={1.75} />
        {e.label}
      </>
    );
    if (!built || (e.auth && !hasAuth(me, e.auth))) {
      return (
        <span key={e.key} title={built ? "You can't open this menu" : "Not built yet"} className={cn(PILL, NOT_BUILT)}>
          {inner}
        </span>
      );
    }
    return (
      <Link
        key={e.key}
        href={`${e.href}?educator=${educatorId}`}
        aria-current={e.key === current ? "page" : undefined}
        className={cn(PILL, e.key === current ? OPEN : LINK)}
      >
        {inner}
      </Link>
    );
  };

  const openRow = current && (entriesOf("safety").some((e) => e.key === current) ? "safety" : "care");

  return (
    <nav className="mb-6 space-y-2">
      {home && home.length > 0 && (
        <Row label="Her home">
          {home.map((b) => {
            const Icon = MENU_ICONS[b.icon];
            return (
              <Link key={b.key} href={b.href} className={cn(PILL, LINK)}>
                <Icon className="size-4" strokeWidth={1.75} />
                {b.label}
                {Boolean(b.count) && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[11px] font-medium",
                      b.tone === "bad"
                        ? "bg-nq-badbg text-nq-bad"
                        : b.tone === "warn"
                          ? "bg-nq-warnbg text-nq-warn"
                          : "bg-nq-page text-nq-ink2",
                    )}
                  >
                    {b.count}
                  </span>
                )}
              </Link>
            );
          })}
        </Row>
      )}
      {care && openRow !== "safety" && (
        <Row label="Care">
          {hasAuth(me, AUTH.MASTER_DATA_CHILDREN) && (
            <Link href={`/master-data/children?educator=${educatorId}`} className={cn(PILL, LINK)}>
              <Baby className="size-4" strokeWidth={1.75} />
              Children
            </Link>
          )}
          {/* SAFE care (docs/base-safe-care.md) is not in the menu yet. */}
          <span title="Not built yet" className={cn(PILL, NOT_BUILT)}>
            <Grid3x3 className="size-4" strokeWidth={1.75} />
            SAFE care
          </span>
          {entriesOf("care").map((e) => menuButton(e, FILTERS_BY_EDUCATOR.has(e.key)))}
        </Row>
      )}
      {care && openRow !== "care" && (
        <Row label="Safety">{entriesOf("safety").map((e) => menuButton(e, FILTERS_BY_EDUCATOR.has(e.key)))}</Row>
      )}
    </nav>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="w-16 shrink-0 text-xs font-medium text-nq-ink3">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
