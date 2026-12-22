// What a coordinator is responsible for (Irene, 21/12/2026, docs/base-the-team.md, "Tipos de trabajo de la coordinadora"):
// the notices of "this has to be done" of these kinds reach only the coordinators who are responsible for them. Every
// coordinator is responsible for all of them until the Service Admin says No. The key of a care plan is the key of its
// kind (lib/care-plans/kinds.ts).

export const DUTIES = [
  { key: "medical_condition", label: "Medical Conditions", what: "Medical condition plans of the children of her educators", built: true },
  { key: "support", label: "Support Plans", what: "Individual support plans", built: true },
  { key: "court_order", label: "Court Order", what: "Court orders", built: true },
  { key: "parent_requirement", label: "Parent Requirements", what: "Parent requirements", built: true },
  // Safety has no To do yet: it is saved now and applies when the menu is connected.
  { key: "risk_assessment", label: "Risk Assessments", what: "Risk assessments", built: false },
] as const;

export type DutyKey = (typeof DUTIES)[number]["key"];

export const DUTY_KEYS: string[] = DUTIES.map((d) => d.key);
