import "server-only";
import { readFlowOf } from "@/lib/growth/flow-read";
import { growthGuide } from "@/lib/growth/guide";
import { meetingsGuide } from "@/lib/meetings/guide";
import { policiesGuide } from "@/lib/policies/guide";
import type { Guide } from "@/lib/procedures/types";

// EVERY procedure the app writes, in one place. A module with a procedure writes its lib/<module>/guide.ts and adds it
// here: nothing else changes (docs/base-procedimientos.md).
export async function readGuides(serviceId: string): Promise<Guide[]> {
  return [growthGuide(await readFlowOf(serviceId)), policiesGuide(), meetingsGuide()];
}
