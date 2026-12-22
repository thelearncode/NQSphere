import { AUTH, type AuthCode } from "@/lib/auth/codes";

// The plans of the child: ONE piece for the four menus of Care that are a plan (docs/base-care.md, point 1; Irene,
// 16/12/2026: "construye para los cuatro con kind"). A kind says its menu, its code, its frame (a form of the engine)
// and its words. Medical Conditions is the first; Support Plans, Parent Requirements and Court Order add their line here
// (and their frame in lib/forms/kinds.ts) and use the same screens (components/care-plans).

export type PlanKindKey = "medical_condition" | "support" | "parent_requirement" | "court_order";

export type PlanKind = {
  key: PlanKindKey;
  /** The title of the menu. */
  label: string;
  /** The form kind of its frame (lib/forms/kinds.ts). */
  frameKind: string;
  /** The code that opens the menu (and the table's RLS: public.care_plan_code). */
  auth: AuthCode;
  /** The page of its list; a plan is `${href}/${id}`. */
  href: string;
  /** The key of its entry in the menu (lib/menu/definition.ts). */
  entryKey: string;
  /** What a plan is called ("Medical condition plan"). */
  noun: string;
  /** What the name of the plan is ("Name of the condition"). */
  titleLabel: string;
  /** The "need" of the child that asks for this plan (child_needs.need). */
  need?: string;
  /** Templates (Allergy, Asthma...) a plan can start from. */
  templates: boolean;
  subtitle: string;
  /** The header of the name of the plan in the list. Missing = "Condition". */
  column?: string;
  /** Only the coordinator or the Service Admin starts a plan (the educator asks them). */
  coordinatorStarts?: true;
  /** Marked "Confidential": only the staff who care for the child read it. */
  confidential?: true;
  /** The family never receives, reads or signs it: only the staff (Court Order; Irene, 22/12/2026). */
  noParent?: true;
  /**
   * One sheet, signed when it is sent (Parent Requirements): no parts, no drafts and its own screens
   * (components/care-plans/requirement-*). The record, the signatures, the history, To do and Calendar are the common ones.
   */
  acknowledgement?: true;
  /** What the day it is checked again is called. Missing = "review". */
  dateWord?: string;
  /** The Quick guide is not an emergency: blue instead of red (Support Plans; Irene, 16/12/2026). */
  calmGuide?: true;
  /** What the table of the template rows is called. Missing = "Risk minimisation plan". */
  rowsTitle?: string;
  /** Taking the check off the child's file archives their open plans of this kind (Irene, 16/12/2026). */
  archivesWithNeed?: true;
};

export const PLAN_KINDS: Partial<Record<PlanKindKey, PlanKind>> = {
  medical_condition: {
    key: "medical_condition",
    label: "Medical Conditions",
    frameKind: "plan_medical_condition",
    auth: AUTH.CARE_MEDICAL_CONDITIONS,
    href: "/care/medical-conditions",
    entryKey: "medical-conditions",
    noun: "Medical condition plan",
    titleLabel: "Name of the condition",
    need: "medical_condition",
    templates: true,
    subtitle: "The children with a medical condition, and what to do for each one.",
  },
  // Support Plans (docs/base-individual-support.md; Irene, 16/12/2026): the same screens, its own frame and templates.
  support: {
    key: "support",
    label: "Support Plans",
    frameKind: "plan_support",
    auth: AUTH.CARE_SUPPORT_PLANS,
    href: "/care/support-plans",
    entryKey: "support-plans",
    noun: "Support plan",
    titleLabel: "Name of the support need",
    column: "Support need",
    need: "individual_support",
    templates: true,
    dateWord: "renewal",
    calmGuide: true,
    rowsTitle: "Strategies",
    archivesWithNeed: true,
    subtitle: "The children who need individual support, and what helps each one.",
  },
  // Parent Requirements (docs/base-parent-requirements.md, NQSphere; Irene, 16/12/2026: boceto aprobado).
  parent_requirement: {
    key: "parent_requirement",
    label: "Parent Requirements",
    frameKind: "plan_parent_requirement",
    auth: AUTH.CARE_PARENT_REQUIREMENTS,
    href: "/care/parent-requirements",
    entryKey: "parent-requirements",
    noun: "Parent requirement",
    titleLabel: "Requirement",
    need: "parent_requirements",
    templates: false,
    column: "Requirement",
    acknowledgement: true,
    dateWord: "renewal",
    // Irene (23/11/2026, as in riskcare): taking the check off the file archives it, with the reason.
    archivesWithNeed: true,
    subtitle: "What each family asks for in the care of their child, and the acknowledgement you both sign. For allergies and medical conditions, use Medical Conditions.",
  },
  // Court Order (docs/base-court-order.md, NQSphere; Irene, 16/12/2026: "codifica").
  court_order: {
    key: "court_order",
    label: "Court Order",
    frameKind: "plan_court_order",
    auth: AUTH.CARE_COURT_ORDER,
    href: "/care/court-order",
    entryKey: "court-order",
    noun: "Court order plan",
    titleLabel: "Name of the order",
    need: "court_order",
    templates: true,
    column: "Order",
    coordinatorStarts: true,
    confidential: true,
    noParent: true,
    archivesWithNeed: true,
    subtitle: "The children with a court order or a parenting arrangement: who can collect them, and what to do.",
  },
};

export function planKind(key: string): PlanKind | undefined {
  return PLAN_KINDS[key as PlanKindKey];
}

/** Every kind that is built. */
export const builtPlanKinds = (): PlanKind[] => Object.values(PLAN_KINDS).filter((k): k is PlanKind => Boolean(k));
