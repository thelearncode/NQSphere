import "server-only";
import type { ProcedureItem } from "@/lib/procedures/overview";
import type { ProcedureVersion, RoleOption } from "@/lib/procedures/read";
import { flowOf, wordsOf, type ProcedurePaper } from "@/lib/procedures/types";

// One procedure ready for paper, the same for its own button and for "Print / Download all" (Irene, 10/12/2026).
// The steps the service does not do ("We do not do this") are not printed.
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
