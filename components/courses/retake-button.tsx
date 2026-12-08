"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAction } from "@/components/app-shell/use-action";
import { retakeCourse } from "@/lib/courses/actions";

export function RetakeButton({ courseId }: { courseId: string }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  return (
    <>
      <Button size="sm" disabled={pending} onClick={() => run(() => retakeCourse(courseId), () => router.push(`/people/courses/${courseId}`))}>
        Take it again
      </Button>
      {error && <p className="w-full text-[13px] text-nq-bad">{error}</p>}
    </>
  );
}
