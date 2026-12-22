import Link from "next/link";
import { Clock, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** `inTodo`: her To do (every menu) already says it, so Follow-up does not repeat it. */
export type FileNotice = { tone: "bad" | "warn"; text: string; href?: string; link?: string; inTodo?: boolean };

/** What asks for something in a file, above its sections (Irene, 16/12/2026). Nothing when there is nothing. */
export function FileNotices({ notices }: { notices: FileNotice[] }) {
  if (notices.length === 0) return null;
  const red = notices.some((n) => n.tone === "bad");
  return (
    <ul
      className={cn(
        "mb-4 divide-y rounded-[14px] border text-[13px]",
        red ? "divide-nq-badbg border-nq-badbg bg-[#FFF8F8]" : "divide-nq-warnbg border-nq-warnbg bg-[#FFFBF2]",
      )}
    >
      {notices.map((n) => {
        const Icon = n.tone === "bad" ? TriangleAlert : Clock;
        return (
          <li key={n.text} className="flex items-center gap-2.5 px-4 py-2.5">
            <Icon className={cn("size-4 shrink-0", n.tone === "bad" ? "text-nq-bad" : "text-nq-warn")} strokeWidth={1.75} />
            <span className="flex-1">{n.text}</span>
            {n.href && (
              <Link href={n.href} className="text-nq-acc hover:underline">
                {n.link}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
