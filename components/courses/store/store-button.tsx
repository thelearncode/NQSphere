import Link from "next/link";
import { Button } from "@/components/ui/button";

// The way into the course store, with a ball that says how many courses the service does not have yet, to invite the
// admin to look (Irene, 08/12/2026). Blue, not red: nothing is overdue.

export function StoreButton({ toDiscover }: { toDiscover: number }) {
  return (
    <Button asChild variant="outline" size="sm" className="relative">
      <Link href="/people/courses/store">
        Course store
        {toDiscover > 0 && (
          <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-nq-acc px-1 text-[11px] font-medium text-white">
            {toDiscover > 99 ? "99+" : toDiscover}
            <span className="sr-only"> courses you don&apos;t have yet</span>
          </span>
        )}
      </Link>
    </Button>
  );
}
