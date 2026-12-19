import { AUTH, type AuthCode } from "@/lib/auth/codes";
import { builtPlanKinds } from "@/lib/care-plans/kinds";

// Approvals: one table (public.approval_requests), one inbox (/approvals) and one way to decide, for every module
// (Irene, 04/12/2026; docs/base-todo-aprobaciones.md). Each module that asks for approvals adds its KIND here:
//   - label: what it is, in the inbox ("Risk assessment").
//   - entryKey: the menu entry it belongs to (its icon in the inbox).
//   - approverCode: who decides: anyone of the service with this code (e.g. SAFETY.RISK_ASSESSMENTS.APPROVE).
//   - href: where its record opens.
// The module asks with requestApproval (lib/approvals/request.ts). What happens to its record after the decision (the
// risk assessment becomes Approved, or goes back to draft) is a trigger of the module in the database, so the decision
// and the change of the record are saved together.

export type ApprovalKind = {
  label: string;
  entryKey: string;
  approverCode: AuthCode;
  href: (recordId: string) => string;
  /**
   * Its own screen shows the record and the panel to decide: Review in the inbox opens that screen at once, not the
   * small window (Irene, 05/12/2026: "se tendría que abrir directamente la pantalla [del aparato]; la otra no me sirve").
   */
  decidesOnRecord?: boolean;
};

export const APPROVAL_KINDS: Record<string, ApprovalKind> = {
  // A device of a person of the team (docs/base-digital-devices.md). Who decides: her coordinators (the request says
  // whose it is: subject_id, and public.works_with) or who manages the team (the Service Admin). The database function
  // public.submit_digital_device asks; the trigger on approval_requests changes the device.
  digital_device: {
    label: "Digital device",
    entryKey: "digital-devices",
    approverCode: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
    href: (id) => `/master-data/digital-devices/open/${id}`,
    decidesOnRecord: true,
  },
  // A person who lives at or regularly visits the home of an educator (docs/base-other-adults.md, Irene, 05/12/2026):
  // the same way as a device. public.submit_other_adult asks; the trigger on approval_requests changes the person.
  other_adult: {
    label: "Other adult",
    entryKey: "other-adults",
    approverCode: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
    href: (id) => `/master-data/other-adults/open/${id}`,
    decidesOnRecord: true,
  },
  // The agreement of a Growth Plan (docs/base-growth-plan.md, point 4; Irene, 06/12/2026: signature drawn). The record is the
  // plan. Her coordinators (subject_id = the educator, public.works_with) or the Service Admin decide, but only from the
  // plan, where the coordinator draws their signature: public.growth_decide_agreement does it in one step and a trigger on
  // approval_requests refuses any other way to decide.
  growth_agreement: {
    label: "Growth Plan agreement",
    entryKey: "growth-plans",
    approverCode: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
    href: (id) => `/people/growth-plans/${id}`,
    decidesOnRecord: true,
  },
  // "Leo is leaving" (docs/base-ninos-padres.md, Irene, 05/12/2026): her educator sends the last day and why; her
  // coordinators (subject_id = the educator, public.works_with) or the Service Admin decide. public.child_leaving asks;
  // the trigger on approval_requests puts the last day in Cared for by. The record is the child.
  child_leaving: {
    label: "Child leaving",
    entryKey: "children",
    approverCode: AUTH.MASTER_DATA_CHILDREN_MANAGE,
    href: (id) => `/master-data/children/${id}`,
  },
  // An update of the Noticeboard written by someone who publishes with approval (docs/base-updates.md, Irene,
  // 05/12/2026). Who decides: her coordinators (subject_id = who wrote it, public.works_with) or who has the code (the
  // Service Admin) (Irene, 06/12/2026). public.noticeboard_save asks; the trigger on approval_requests publishes it or
  // sends it back. Review opens the update with the panel to decide.
  noticeboard: {
    label: "Update",
    entryKey: "noticeboard",
    approverCode: AUTH.COMMUNICATION_NOTICEBOARD_APPROVE,
    href: (id) => `/noticeboard/${id}`,
    decidesOnRecord: true,
  },
};

// What the educator writes in a plan of the child, in a service that wants the coordinator to approve it first (Plan rules,
// docs/base-reglas-planes.md; Irene, 19/12/2026). One kind per plan, "plan_<kind>": its menu, its icon and its page. The
// record is the plan; the request says whose it is (subject_id = the educator) so her coordinators and the Service Admin
// decide, but only from the plan, where the coordinator approves and signs in one step (public.care_plan_decide) and a
// trigger on approval_requests refuses any other way to decide.
for (const kind of builtPlanKinds()) {
  if (kind.acknowledgement) continue;
  APPROVAL_KINDS[`plan_${kind.key}`] = {
    label: kind.noun,
    entryKey: kind.entryKey,
    approverCode: AUTH.MASTER_DATA_THE_TEAM_MANAGE,
    href: (id) => `${kind.href}/${id}`,
    decidesOnRecord: true,
  };
}

export type ApprovalStatus ="waiting" | "approved" | "changes_requested" | "rejected" | "withdrawn";
export type ApprovalDecision = Exclude<ApprovalStatus, "waiting" | "withdrawn">;

export const STATUS_LABEL: Record<ApprovalStatus, { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }> = {
  waiting: { label: "Waiting", tone: "accent" },
  approved: { label: "Approved", tone: "ok" },
  changes_requested: { label: "Changes requested", tone: "warn" },
  rejected: { label: "Rejected", tone: "bad" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};
