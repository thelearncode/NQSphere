import "server-only";
import { readFlowForPlatform, readFlowOf } from "@/lib/growth/flow-read";
import { courtOrderGuide } from "@/lib/care-plans/court-order-guide";
import { medicalConditionsGuide } from "@/lib/care-plans/guide";
import { dailyRoutineGuide } from "@/lib/daily-routine/guide";
import { growthGuide } from "@/lib/growth/guide";
import { meetingsGuide } from "@/lib/meetings/guide";
import { medicationGuide } from "@/lib/medication/guide";
import { parentRequirementsGuide } from "@/lib/care-plans/requirement-guide";
import { supportPlansGuide } from "@/lib/care-plans/support-guide";
import { policiesGuide } from "@/lib/policies/guide";
import { weeklyMenuGuide } from "@/lib/weekly-menu/guide";
import type { Guide } from "@/lib/procedures/types";

// EVERY procedure the app writes, in one place. A module with a procedure writes its lib/<module>/guide.ts and adds it
// here: nothing else changes (docs/base-procedimientos.md).
// `platform`: NQSphere reading another service, whose flow the person's own session can't read. Only after checking
// PLATFORM.SERVICES.MANAGE (lib/procedures/scope.ts).
export async function readGuides(serviceId: string, platform = false): Promise<Guide[]> {
  const flow = platform ? (await readFlowForPlatform(serviceId)).flow : await readFlowOf(serviceId);
  return [growthGuide(flow), policiesGuide(), meetingsGuide(), medicalConditionsGuide(), supportPlansGuide(), courtOrderGuide(), parentRequirementsGuide(), medicationGuide(), dailyRoutineGuide(), weeklyMenuGuide()];
}
