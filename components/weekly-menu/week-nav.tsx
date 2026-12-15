import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, weekTitle } from "@/lib/calendar/days";
import { Button } from "@/components/ui/button";

// The week of the Weekly Menu with its arrows (?week=). The same for the educator and the parents. No hooks: it works in
// server and client components.

const ARROW = "rounded-lg border border-nq-line2 bg-white p-2 hover:bg-nq-hover";

export function WeekNav({ weekStart, current }: { weekStart: string; current: boolean }) {
  const href = (w: string) => `/care/weekly-menu?week=${w}`;
  return (
    <>
      <Link href={href(addDays(weekStart, -7))} aria-label="Previous week" className={ARROW}>
        <ChevronLeft className="size-4" strokeWidth={1.75} />
      </Link>
      <span className="text-center text-[15px] font-medium sm:min-w-[190px]">{weekTitle(weekStart)}</span>
      <Link href={href(addDays(weekStart, 7))} aria-label="Next week" className={ARROW}>
        <ChevronRight className="size-4" strokeWidth={1.75} />
      </Link>
      {!current && (
        <Button asChild variant="outline" size="sm" className="ml-1">
          <Link href="/care/weekly-menu">This week</Link>
        </Button>
      )}
    </>
  );
}
