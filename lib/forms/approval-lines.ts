import { formatDate, type DateFormat } from "@/lib/date-format";
import { STATUS_LABEL } from "@/lib/approvals/kinds";
import type { Answers } from "@/lib/forms/types";

// The approval of a record of a list with approval (Digital Devices: docs/base-digital-devices.md), as the screens and
// the printed sheets need it. Pure: used by the list on screen and by the print of a file in The Team.

/** Where the approval of a record stands (lib/forms/records.ts reads it from the approval columns of its table). */
export type ApprovalView = {
  status: "waiting" | "approved" | "changes_requested" | "rejected" | null;
  /** The request waiting for a decision, to decide it from the list. */
  requestId: string | null;
  sentAt: string | null;
  /** The last decision (changes requested, rejected or approved): who, when and the comment. */
  decidedBy: string | null;
  decidedAt: string | null;
  comment: string | null;
  /** The last approval: who, when, its conditions of use and the answers approved (to show what changed). */
  approvedBy: string | null;
  approvedAt: string | null;
  conditions: string | null;
  approvedAnswers: Answers | null;
};

type Dates = { dateFormat: DateFormat; timeZone: string };

/**
 * What a kind with approval says around it (lib/forms/records.ts, ListShape.approval): Digital Devices approves with
 * "Conditions of use" and is reviewed with its risk assessment; Other Adults approves a person, without conditions
 * (docs/base-other-adults.md).
 */
export type ApprovalTexts = {
  /** Approving takes conditions (they show on the strip and the paper). */
  conditions: boolean;
  /** Under "Waiting for approval". */
  waitingNote?: string;
  /** A "Review" line on paper. */
  review?: string;
};

/** The lines of the approval at the top of the printed sheet: who approved it and when, and the conditions of use. */
export function approvalPrintLines(a: ApprovalView | null, d: Dates, texts: ApprovalTexts): [string, string][] {
  if (!a?.status) return [["Approval", "Not sent"]];
  const lines: [string, string][] = [];
  if (a.approvedAt) {
    const when = formatDate(a.approvedAt, d.dateFormat, d.timeZone);
    lines.push(["Approved by", [a.approvedBy, when].filter(Boolean).join(" on ")]);
    if (texts.conditions) lines.push(["Conditions of use", a.conditions?.trim() || "None"]);
  }
  if (a.status !== "approved") lines.push(["Approval", STATUS_LABEL[a.status].label]);
  // Digital Devices: reviewed once a year with its risk assessment; it does not expire (Decidido, 05/12/2026).
  if (texts.review) lines.push(["Review", texts.review]);
  return lines;
}
