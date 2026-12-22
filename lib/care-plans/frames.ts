import type { FormKind } from "@/lib/forms/kinds";
import type { FieldDef, PlanSettings, TableDef } from "@/lib/forms/types";

// The FRAME of a plan of the child, one form per kind of plan and service (docs/base-medical-condition.md, "El modelo:
// tres piezas", A; Irene, 16/12/2026: "codifica todo para que pueda probarlo"). The five parts of the plan, their
// questions, who fills each part and the signers. It is a form of the engine, with the normal cycle (Irene's base ->
// Duplicate for a service -> Publish -> the Service Admin changes it). The contents that change by condition are the
// TEMPLATES (lib/care-plans/templates.ts), not the frame.

export const PLAN_DEFAULTS: PlanSettings = {
  signers: ["parent", "educator", "service"],
  reviewMonths: 12,
  quickTitle: "In an emergency",
};

const WHO_OPTIONS = [
  { key: "educator", label: "Educator" },
  { key: "parent", label: "Parent" },
  { key: "service", label: "Service" },
  { key: "educator_parent", label: "Educator / Parent" },
];

/** The risk table (Risk, Strategy, Who, Level): "Strategy" is where the educator can suggest a change. */
export const RISKS_TABLE: TableDef = {
  columns: [
    { key: "risk", label: "Risk", type: "long_text", width: 3 },
    { key: "strategy", label: "Strategy", type: "long_text", width: 6 },
    { key: "who", label: "Who", type: "choice", options: WHO_OPTIONS, width: 2 },
    { key: "level", label: "Level", type: "risk", width: 2 },
  ],
  suggest: "strategy",
};

/** The communication plan (Who, Will). */
export const COMM_TABLE: TableDef = {
  columns: [
    { key: "who", label: "Who", type: "short_text", width: 2 },
    { key: "will", label: "Will", type: "long_text", width: 8 },
  ],
};

export const PARENTS_TABLE: TableDef = {
  columns: [
    { key: "name", label: "Parents and guardians", type: "short_text", width: 4 },
    { key: "relationship", label: "Relationship", type: "short_text", width: 3 },
    { key: "phone", label: "Phone", type: "phone", width: 3 },
    { key: "gets", label: "Gets the plan", type: "radio", width: 2 },
  ],
  startWith: "parents",
};

export const EMERGENCY_TABLE: TableDef = {
  columns: [
    { key: "name", label: "Emergency contacts", type: "short_text", width: 4 },
    { key: "relationship", label: "Relationship", type: "short_text", width: 3 },
    { key: "phone", label: "Phone", type: "phone", width: 3 },
  ],
  startWith: "emergency_contacts",
};

const field = (f: FieldDef): FieldDef => f;

/**
 * Medical Conditions. System questions (the app reads them): the three tables the plan is made of, and "Takes
 * medication for this condition?" (it opens the link with Medication).
 */
export const MEDICAL_CONDITION_FRAME: FormKind = {
  key: "plan_medical_condition",
  label: "Medical Conditions · plan",
  describes: "The plan of a child for one medical condition: the five parts, who fills each one and who signs",
  sheetTitle: "Medical Condition Plan",
  plan: { defaults: PLAN_DEFAULTS },
  system: [
    { key: "parents", type: "table", label: "Parents and guardians", table: PARENTS_TABLE },
    { key: "comm", type: "table", label: "Communication plan", table: COMM_TABLE },
    { key: "risks", type: "table", label: "Risk minimisation plan", table: RISKS_TABLE },
    {
      key: "takes_medication",
      type: "yes_no",
      label: "Takes medication for this condition?",
      alwaysRequired: true,
    },
  ],
  seed: {
    v: 1,
    plan: PLAN_DEFAULTS,
    sections: [
      {
        key: "general",
        title: "General information",
        fields: [
          field({ key: "parents", label: "Parents and guardians", type: "table", table: PARENTS_TABLE }),
          field({ key: "emergency_contacts", label: "Emergency contacts", type: "table", table: EMERGENCY_TABLE }),
          field({ key: "doctor", label: "Doctor", type: "short_text", help: "Name, clinic and phone" }),
        ],
      },
      {
        key: "about",
        title: "About the condition",
        who: "parent",
        fields: [
          field({ key: "triggers", label: "Triggers", type: "long_text", quick: true, help: "What sets it off" }),
          field({ key: "signs", label: "Signs to look for", type: "long_text", quick: true }),
          field({ key: "what_to_do", label: "What to do in an emergency", type: "long_text", quick: true }),
          field({ key: "history", label: "History of the condition", type: "long_text", help: "When it started, the last episode" }),
          field({ key: "action_plan", label: "Doctor's action plan", type: "files", help: "A photo or PDF of the plan the doctor signed" }),
          field({ key: "action_plan_renew", label: "New medical plan from practitioner due on", type: "date", expires: {} }),
          field({ key: "takes_medication", label: "Takes medication for this condition?", type: "yes_no", required: true }),
          field({
            key: "medication_where",
            label: "Where is the medication kept?",
            type: "short_text",
            quick: true,
            showIf: { field: "takes_medication", equals: "yes" },
          }),
        ],
      },
      {
        key: "communication",
        title: "Communication plan",
        fields: [field({ key: "comm", label: "Communication plan", type: "table", table: COMM_TABLE })],
      },
      {
        key: "risk",
        title: "Risk minimisation plan",
        fields: [field({ key: "risks", label: "Risk minimisation plan", type: "table", table: RISKS_TABLE })],
      },
      {
        key: "signatures",
        title: "Signatures",
        fields: [
          field({
            key: "agree",
            label: "I have read the whole plan and I agree to it",
            type: "agree",
          }),
        ],
      },
    ],
  },
};
