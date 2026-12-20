"use client";

import { Suspense, use, useEffect, useState } from "react";
import { Settings2, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODE_LABEL, MODE_NOTE_COOKIE, MODE_ROLES, modeHref, type ModeRole } from "@/lib/auth/modes";

const ICONS = { COORDINATOR: UsersRound, SERVICE_ADMIN: Settings2 } as const;

/** The red number on the mode that is not active: what waits for the person there (mockup nqsphere-modes.html). */
function Waiting({ count }: { count: Promise<number> }) {
  const n = use(count);
  if (n === 0) return null;
  return (
    <span className="flex h-4 min-w-4 items-center justify-center rounded-lg bg-nq-badfill px-1 text-[10px] font-medium text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

/**
 * The switch under the logo, for a person who is both Coordinator and Service Admin: always in the same place, one
 * click. Plain links to /mode (a full request: the page is drawn again in the new mode and Home opens).
 * `otherCount`: what is waiting in the mode that is not active (not awaited: the menu shows first).
 */
export function ModeSwitch({ active, otherCount }: { active: ModeRole; otherCount: Promise<number> }) {
  return (
    <div className="px-3.5 pb-1.5">
      <div role="group" aria-label="Working as" className="grid grid-cols-2 gap-0.5 rounded-[10px] border border-nq-line bg-nq-hover p-[3px]">
        {MODE_ROLES.map((m) => {
          const Icon = ICONS[m];
          const on = m === active;
          return (
            <a
              key={m}
              href={on ? undefined : modeHref(m)}
              aria-current={on ? "true" : undefined}
              title={on ? `You are working as ${MODE_LABEL[m]}` : `Switch to ${MODE_LABEL[m]} mode`}
              className={cn(
                "flex items-center justify-center gap-[5px] whitespace-nowrap rounded-lg px-1 py-1.5 text-[13px]",
                on ? "bg-white font-medium text-nq-acc shadow-sm" : "text-nq-ink2 hover:text-nq-ink",
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} />
              {MODE_LABEL[m]}
              {!on && (
                <Suspense fallback={null}>
                  <Waiting count={otherCount} />
                </Suspense>
              )}
            </a>
          );
        })}
      </div>
    </div>
  );
}

/**
 * When the app changed the mode by itself (a link of the other mode), a few seconds with what happened and the way back.
 * The server reads the note cookie and tells which mode the person was in; here the cookie is cleared and the note hides.
 */
export function ModeNote({ to, backHref, backLabel }: { to: ModeRole; backHref: string; backLabel: string }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    document.cookie = `${MODE_NOTE_COOKIE}=; path=/; max-age=0`;
    const t = setTimeout(() => setShown(false), 8000);
    return () => clearTimeout(t);
  }, []);
  if (!shown) return null;
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-nq-ink py-2.5 pl-4 pr-3.5 text-[13.5px] text-white shadow-lg max-md:bottom-20"
    >
      <span>
        Switched to <b className="font-medium">{MODE_LABEL[to]} mode</b> to open this.
      </span>
      <a href={backHref} className="text-[#CFC3EE] underline underline-offset-2">
        {backLabel}
      </a>
    </div>
  );
}
