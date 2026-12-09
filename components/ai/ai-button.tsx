import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The one button that means "this uses AI" (Irene, 09/12/2026), for every screen. It looks different on purpose.

export const aiClass = "border border-[#CFC4EE] bg-[#F0ECFA] text-[#5B3FA8] shadow-none hover:bg-[#E8E1F8] hover:text-[#5B3FA8]";

export function AiMark({ className }: { className?: string }) {
  return <Sparkles className={cn("size-4 text-[#5B3FA8]", className)} />;
}

/** A state that has to do with the AI, in a list or beside a title. */
export function AiPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#F0ECFA] px-2 py-0.5 text-xs font-medium text-[#5B3FA8]">
      <AiMark className="size-3" />
      {children}
    </span>
  );
}

export function AiButton({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button size="sm" className={cn(aiClass, className)} {...props}>
      {/* With asChild the child is a link and brings its own mark. */}
      {props.asChild ? (
        children
      ) : (
        <>
          <Sparkles />
          {children}
        </>
      )}
    </Button>
  );
}
