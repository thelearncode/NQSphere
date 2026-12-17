import Link from "next/link";
import { CircleAlert } from "lucide-react";
import type { FoodNeed } from "@/lib/weekly-menu/food";

export function FoodNeeds({ needs }: { needs: FoodNeed[] | null }) {
  if (needs && needs.length === 0) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[14px] border border-nq-line bg-white px-4 py-2.5 text-[13px]">
      <CircleAlert className="size-4 text-nq-bad" strokeWidth={1.75} />
      {needs === null ? (
        <span className="text-nq-ink2">The food needs of your children could not be read: check their plans.</span>
      ) : (
        <>
          <span className="text-nq-ink2">Food needs of your children:</span>
          {needs.map((n) => (
            <Link key={n.id} href={n.href} className="rounded-full bg-nq-page px-2.5 py-1 hover:bg-nq-hover">
              {n.child} · {n.text}
            </Link>
          ))}
          <span className="ml-auto text-xs text-nq-ink3">From Medical Conditions and Parent Requirements</span>
        </>
      )}
    </div>
  );
}
