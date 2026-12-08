import { formatDate, type DateFormat } from "@/lib/date-format";
import type { PrintInput } from "@/lib/forms/print-html";
import type { Answers, FormContent } from "@/lib/forms/types";
import type { CheckIn } from "@/lib/growth/checkins";
import { stepOf, type Flow } from "@/lib/growth/flow";
import { AGREEMENT_STATUS_LABEL, GOAL_STATUS_LABEL, type PlanView } from "@/lib/growth/types";

// The whole Growth Plan on paper (docs/base-growth-plan.md, point 1: "Print / Download PDF del plan completo, como el resto
// de hojas"): one document, one sheet for each step that has something, with the drawn signatures of the agreement and of
// the closing review. The family feedback is NOT printed: the educator never gets the raw answers on paper either.

type Form = { content: FormContent; answers: Answers };

export function planPrintInputs(args: {
  plan: PlanView;
  flow: Flow;
  serviceName?: string;
  self: Form | null;
  closing: (Form & { compare?: Answers }) | null;
  checkIns: CheckIn[];
  dateFormat: DateFormat;
  timeZone: string;
}): PrintInput[] {
  const { plan, flow, serviceName, self, closing, checkIns, dateFormat, timeZone } = args;
  const day = (d: string) => formatDate(d, dateFormat, timeZone);
  const lines: [string, string][] = [
    ["Educator", plan.educatorName],
    ["Coordinator", plan.coordinators.map((c) => c.name).join(", ") || "None yet"],
    ["Plan started", day(plan.startedOn)],
    ...(plan.closedOn ? [["Plan closed", day(plan.closedOn)] as [string, string]] : []),
    ["Printed", formatDate(new Date(), dateFormat, timeZone)],
  ];
  const base = { serviceName, lines, ctx: {}, dateFormat, timeZone, content: { v: 1, sections: [] } as FormContent, answers: {} as Answers };
  const sheets: PrintInput[] = [];
  const name = (key: Parameters<typeof stepOf>[1]) => stepOf(flow, key).name;
  // The updates of an action (written in a check-in or between them) say which action they are about.
  const actionTitle = (id: string) => plan.goals.flatMap((g) => g.actions).find((a) => a.id === id)?.title;
  const aboutAction = (n: { actionId: string | null }) => {
    const t = n.actionId ? actionTitle(n.actionId) : null;
    return t ? ` (on "${t}")` : "";
  };

  if (self) sheets.push({ ...base, title: `${name("self_assessment")} · Professional Growth Plan`, content: self.content, answers: self.answers });

  const goals = plan.goals.filter((g) => g.status !== "dropped" || g.actions.length > 0);
  sheets.push({
    ...base,
    title: `${name("goals")} · Professional Growth Plan`,
    table: {
      headers: ["Goal", "Area", "Status", "Due", "Actions"],
      rows: goals.map((g) => [
        g.title,
        g.area ?? "",
        GOAL_STATUS_LABEL[g.status].label,
        g.dueOn ? day(g.dueOn) : "",
        g.actions
          .map((a) => {
            const mark = a.status === "done" ? "[x]" : a.status === "declined" ? "[declined]" : a.status === "suggested" ? "[suggested]" : a.status === "stuck" ? "[stuck]" : "[ ]";
            return `${mark} ${a.title}${a.dueOn ? ` (due ${day(a.dueOn)})` : ""}`;
          })
          .join("\n"),
      ]),
      note: goals.length === 0 ? undefined : "[x] done · [ ] going · [stuck] stuck",
    },
  });

  const agreed = [...plan.agreements].reverse().find((a) => a.status === "agreed");
  if (plan.agreements.length > 0) {
    sheets.push({
      ...base,
      title: `${name("agreement")} · Professional Growth Plan`,
      table: {
        headers: ["Round", "Sent", "Result", "Decided by", "Comment"],
        rows: plan.agreements.map((a) => [
          String(a.number),
          day(a.sentAt),
          AGREEMENT_STATUS_LABEL[a.status].label,
          a.decidedByName ? `${a.decidedByName}${a.decidedAt ? `, ${day(a.decidedAt)}` : ""}` : "",
          a.comment ?? "",
        ]),
      },
      signatures: agreed
        ? [
            { title: "Educator", name: agreed.educatorName, when: day(agreed.sentAt), image: agreed.educatorSignature },
            { title: "Coordinator", name: agreed.decidedByName, when: agreed.decidedAt ? day(agreed.decidedAt) : null, image: agreed.coordinatorSignature },
          ]
        : undefined,
    });
  }

  if (checkIns.length > 0 || plan.notes.some((n) => n.checkInId)) {
    const byCheckIn = (id: string) => plan.notes.filter((n) => n.checkInId === id);
    sheets.push({
      ...base,
      title: `${name("check_ins")} · Professional Growth Plan`,
      table: {
        headers: ["Date", "Time", "Place", "Status", "Notes"],
        rows: checkIns.map((c) => [
          day(c.date),
          c.startTime && c.endTime ? `${c.startTime} - ${c.endTime}` : "",
          c.place,
          c.held ? "Held" : "Planned",
          byCheckIn(c.id)
            .map((n) => `${n.authorName}${aboutAction(n)}: ${n.body}`)
            .join("\n"),
        ]),
      },
    });
  }

  const planNotes = plan.notes.filter((n) => !n.checkInId);
  if (planNotes.length > 0) {
    sheets.push({
      ...base,
      title: "Notes · Professional Growth Plan",
      table: {
        headers: ["When", "Who", "About", "Note"],
        rows: planNotes.map((n) => [day(n.createdAt), n.authorName, n.goalId ? (plan.goals.find((g) => g.id === n.goalId)?.title ?? "A goal") : n.actionId ? (actionTitle(n.actionId) ?? "An action") : "The plan", n.body]),
      },
    });
  }

  if (closing) {
    sheets.push({
      ...base,
      title: `${name("closing")} · Professional Growth Plan`,
      content: closing.content,
      answers: closing.answers,
      compare: closing.compare,
      signatures: [
        { title: "Educator", name: plan.closing.educator?.name ?? null, when: plan.closing.educator ? day(plan.closing.educator.signedAt) : null, image: plan.closing.educator?.image ?? null },
        { title: "Coordinator", name: plan.closing.coordinator?.name ?? null, when: plan.closing.coordinator ? day(plan.closing.coordinator.signedAt) : null, image: plan.closing.coordinator?.image ?? null },
      ],
    });
  }
  return sheets;
}
