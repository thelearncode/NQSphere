import type { FormContent, PlanSigner } from "@/lib/forms/types";
import type { PlanKind } from "@/lib/care-plans/kinds";

// The rules of the plans of the child, per service and per kind (docs/base-reglas-planes.md; Irene, 19/12/2026): who can
// start a plan (the coordinator always can) and who signs the last version. Pure: the screen and the server use the same
// ones. A service that saved nothing keeps what the kind and the design say (the defaults).

export type SignFlags = { parent: boolean; educator: boolean; service: boolean };

export type PlanRules = {
  /** The educator can start a plan too (the coordinator and the Service Admin always can). */
  educatorStarts: boolean;
  /** The coordinator approves what the educator writes before it goes to signatures (only if the educator can start it). */
  needsApproval: boolean;
  sign: SignFlags;
};

const ALL: PlanSigner[] = ["parent", "educator", "service"];

export const signFlagsOf = (signers: PlanSigner[]): SignFlags => ({
  parent: signers.includes("parent"),
  educator: signers.includes("educator"),
  service: signers.includes("service"),
});

/**
 * A plan the family never gets (Court Order; Irene, 22/12/2026): the parent is not one of its signers and nobody is marked
 * "Gets the plan", whatever a published design or a plan already started still says.
 */
export function withoutParent(kind: PlanKind, frame: FormContent): FormContent {
  if (!kind.noParent || !frame.plan) return frame;
  const signers = frame.plan.signers.filter((r) => r !== "parent");
  return {
    ...frame,
    plan: { ...frame.plan, signers: signers.length ? signers : ["educator", "service"] },
    sections: frame.sections.map((s) => ({
      ...s,
      fields: s.fields
        .filter((f) => f.key !== "agree_changes")
        .map((f) => {
          if (f.key === "agree_private") return { ...f, label: "The service keeps this plan confidential: only the staff who care for the child can read it." };
          if (!f.table) return f;
          return { ...f, table: { ...f.table, columns: f.table.columns.filter((c) => c.type !== "radio") } };
        }),
    })),
  };
}

/** What a service gets when it saved nothing: the code of the kind and the signers of the design. */
export function defaultRules(kind: PlanKind, frame: FormContent): PlanRules {
  const signers = frame.plan?.signers ?? ALL;
  const sign = signFlagsOf(signers);
  // Parent Requirements: the coordinator's signature is its own option of the design.
  if (kind.acknowledgement) sign.service = frame.plan?.serviceSigns === true || signers.includes("service");
  if (kind.noParent) sign.parent = false;
  return { educatorStarts: !kind.coordinatorStarts, needsApproval: false, sign };
}

export function sameRules(a: PlanRules, b: PlanRules): boolean {
  return (
    a.educatorStarts === b.educatorStarts &&
    a.needsApproval === b.needsApproval &&
    a.sign.parent === b.sign.parent &&
    a.sign.educator === b.sign.educator &&
    a.sign.service === b.sign.service
  );
}

/** Parent Requirements: the writer signs when sending it, so its Parent and Educator signatures are not a choice. */
export const signaturesFixed = (kind: PlanKind) => Boolean(kind.acknowledgement);

/**
 * The signers of a new plan: the order of the design, only the ones the service wants (the others at the end). With the
 * approval of the coordinator, she approves and signs in one step, so her signature goes first (Irene, 19/12/2026).
 */
export function signersByRules(design: PlanSigner[], sign: SignFlags, serviceFirst = false): PlanSigner[] {
  const wanted = ALL.filter((r) => sign[r]);
  const ordered = [...design.filter((r) => wanted.includes(r)), ...wanted.filter((r) => !design.includes(r))];
  return serviceFirst && ordered.includes("service") ? ["service", ...ordered.filter((r) => r !== "service")] : ordered;
}

/** Does a plan started by this author go to the coordinator before the signatures? Only what the educator writes. */
export const needsApprovalFor = (kind: PlanKind, rules: PlanRules, author: "educator" | "coordinator") =>
  !kind.acknowledgement && rules.educatorStarts && rules.needsApproval && author === "educator";

/**
 * The frame a new plan starts with: the signers of the rules of the service and whether the coordinator approves it
 * (not for Parent Requirements, which builds its own). `author` is who starts it: the coordinator's plans need no approval.
 */
export function frameWithRules(kind: PlanKind, frame: FormContent, rules: PlanRules, author: "educator" | "coordinator" = "coordinator"): FormContent {
  if (kind.acknowledgement) return frame;
  const design = frame.plan?.signers ?? ALL;
  if (kind.noParent) rules = { ...rules, sign: { ...rules.sign, parent: false } };
  const approval = needsApprovalFor(kind, rules, author);
  // The flag of the plan is decided again by the rules of the day (a plan that does not need it loses it).
  const plan = { ...frame.plan!, signers: signersByRules(design, rules.sign, approval) };
  if (approval) plan.approval = true;
  else delete plan.approval;
  return { ...frame, plan };
}

export type Step = { text: string; tone: "plain" | "approve" | "sign" | "done" };

const SIGN_TEXT: Record<PlanSigner, string> = { parent: "Parent signs", educator: "Educator signs", service: "Coordinator signs" };

/** What happens, step by step, for a plan started by the educator or by the coordinator (the strip of the screen of the rules). */
export function stepsOf(
  shape: { acknowledgement: boolean; design: PlanSigner[] },
  rules: PlanRules,
  author: "educator" | "coordinator",
): Step[] | null {
  if (author === "educator" && !rules.educatorStarts) return null;
  const steps: Step[] = [{ text: author === "educator" ? "Educator writes" : "Coordinator writes", tone: "plain" }];
  const approval = author === "educator" && rules.needsApproval && !shape.acknowledgement;
  let order: PlanSigner[];
  if (shape.acknowledgement) {
    // Whoever writes signs first, then the other one; the coordinator, last, only if the service wants it.
    const two: PlanSigner[] = author === "educator" ? ["educator", "parent"] : ["parent", "educator"];
    order = rules.sign.service ? [...two, "service"] : two;
  } else order = signersByRules(shape.design, rules.sign, approval);
  if (approval) {
    // She approves and signs in one step: her signature is the first one.
    const signs = order[0] === "service";
    steps.push({ text: signs ? "Coordinator approves and signs" : "Coordinator approves", tone: "approve" });
    if (signs) order = order.slice(1);
  }
  for (const r of order) steps.push({ text: SIGN_TEXT[r], tone: "sign" });
  steps.push({ text: "Active", tone: "done" });
  return steps;
}
