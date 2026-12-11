import "server-only";
import type { ProcedureItem } from "@/lib/procedures/overview";
import type { ProcedureVersion, RoleOption } from "@/lib/procedures/read";
import { wordsOf, type FlowLane, type Guide, type ProcedurePaper } from "@/lib/procedures/types";

// One procedure ready for paper, the same for its own button and for "Print / Download all" (Irene, 10/12/2026).
// The steps the service does not do ("We do not do this") are not printed. `flowOf` also draws the screen's diagram.
export function paperOf(
  procedure: ProcedureItem,
  version: ProcedureVersion,
  ctx: { serviceName: string; roleOptions: RoleOption[]; write: (date: string) => string },
): ProcedurePaper {
  const title = procedure.guide ? procedure.title : version.title || procedure.title;
  const shown = version.content.steps.filter((s) => !s.hidden);
  const facts: [string, string][] = [
    ["Version", String(version.version)],
    ["Published", `${ctx.write(version.publishedAt!)}${version.byName ? ` by ${version.byName}` : ""}`],
    ["Who can see it", ctx.roleOptions.filter((r) => procedure.roles.includes(r.code)).map((r) => r.name).join(", ") || "—"],
  ];
  if (!procedure.appKey && procedure.row?.reviewDate) facts.push(["Next review", ctx.write(procedure.row.reviewDate)]);
  return {
    serviceName: ctx.serviceName,
    title,
    line: `Procedure · ${procedure.area}`,
    running: `${ctx.serviceName} · ${title} · version ${version.version}`,
    facts,
    intro: version.content.intro,
    steps: shown.map(wordsOf),
    flow: flowOf(procedure.guide, shown.map((s) => s.app)),
  };
}

/**
 * The flow of the guide, only while the steps are still the ones of the app, in its order: a service that hid,
 * added or moved steps gets one step after the other, because the drawing of the app would no longer be true.
 * Its own words in a step are fine: the diagram takes the title and who from the printed step.
 */
export function flowOf(guide: Guide | null, keys: (string | null)[]): FlowLane<number>[] | null {
  if (!guide?.flow || keys.join("|") !== guide.steps.map((s) => s.key).join("|")) return null;
  const at = new Map(guide.steps.map((s, i) => [s.key, i]));
  return guide.flow.map((lane) => ({
    start: lane.start,
    items: lane.items.map((it) => ("step" in it ? { step: at.get(it.step)! } : it)),
  }));
}
