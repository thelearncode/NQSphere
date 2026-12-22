import type { FormKind } from "@/lib/forms/kinds";
import type { FieldDef, PlanSettings, TableDef } from "@/lib/forms/types";
import { COMM_TABLE, EMERGENCY_TABLE, PARENTS_TABLE, RISKS_TABLE } from "@/lib/care-plans/frames";

// The FRAME of the Support Plan (docs/base-individual-support.md, "NQSphere (10/12/2026, puesto al día el 16/12/2026)";
// Irene, 16/12/2026: "sí" to the model frame + templates, "codifica"). The same five parts as every plan of the child.
// What changes by need (ADHD, Autism, Speech and language...) is in the TEMPLATES (lib/care-plans/support-seed.ts), not
// here. It is a form of the engine with the normal cycle (Irene's base -> Duplicate for a service -> Publish).
// The tables are those of the other plans (lib/care-plans/frames.ts): one piece, not copies.

export const SUPPORT_DEFAULTS: PlanSettings = {
  signers: ["parent", "educator", "service"],
  reviewMonths: 12,
  // "Quick guide" for everybody (Irene, 16/12/2026): it is not an emergency, so no "In an emergency".
  quickTitle: "Quick guide",
};

/** The professionals who support the child (the paediatrician, the speech therapist...). */
const PROFESSIONALS_TABLE: TableDef = {
  columns: [
    { key: "name", label: "Professionals who support the child", type: "short_text", width: 5 },
    { key: "role", label: "Role", type: "short_text", width: 3 },
    { key: "phone", label: "Phone", type: "phone", width: 3 },
  ],
};

/** Hard situations and how the child reacts (docs/plantillas-support-plans.md, "Marco: preguntas de partida"). */
const HARD_TABLE: TableDef = {
  columns: [
    { key: "situation", label: "Situation", type: "long_text", width: 5 },
    { key: "reaction", label: "How the child reacts", type: "long_text", width: 5 },
  ],
};

const field = (f: FieldDef): FieldDef => f;

export const SUPPORT_FRAME: FormKind = {
  key: "plan_support",
  label: "Support Plans · plan",
  describes: "The plan of a child who needs individual support: the five parts, who fills each one and who signs",
  sheetTitle: "Support Plan",
  plan: { defaults: SUPPORT_DEFAULTS },
  // The three tables the app reads (the starting rows of the template go in "comm" and "risks").
  system: [
    { key: "parents", type: "table", label: "Parents and guardians", table: PARENTS_TABLE },
    { key: "comm", type: "table", label: "Communication plan", table: COMM_TABLE },
    { key: "risks", type: "table", label: "Strategies", table: RISKS_TABLE },
  ],
  seed: {
    v: 1,
    plan: SUPPORT_DEFAULTS,
    sections: [
      {
        key: "general",
        title: "General information",
        fields: [
          field({ key: "parents", label: "Parents and guardians", type: "table", table: PARENTS_TABLE }),
          field({ key: "emergency_contacts", label: "Emergency contacts", type: "table", table: EMERGENCY_TABLE }),
          field({ key: "professionals", label: "Professionals who support the child", type: "table", table: PROFESSIONALS_TABLE }),
        ],
      },
      {
        key: "about",
        title: "About the support need",
        who: "parent",
        fields: [
          // Irene, 22/12/2026: first, say clearly which support is needed; the rest comes after.
          field({ key: "need", label: "What support does the child need?", type: "long_text", quick: true, required: true, help: "Say clearly what the child needs help with" }),
          field({ key: "strengths", label: "Strengths and interests", type: "long_text", help: "What the child loves and is good at" }),
          field({ key: "hard", label: "Hard situations and how the child reacts", type: "table", table: HARD_TABLE, quick: true, required: true }),
          field({ key: "signs", label: "How do you know the child needs support?", type: "long_text", quick: true, required: true }),
          field({ key: "helps", label: "What helps", type: "long_text", quick: true, required: true }),
          field({ key: "tools", label: "Calming and support tools", type: "long_text", quick: true }),
          field({ key: "sensory", label: "Sensory profile", type: "long_text", help: "Noise, touch, food, light, movement" }),
          // Not the system question of Medical Conditions: a support plan has no "medicine received" step. The medicine
          // itself is a Medication form (Care > Medication).
          field({ key: "on_medication", label: "Does the child take medication for this?", type: "yes_no" }),
          field({
            key: "medication_detail",
            label: "Which medication, and when?",
            type: "long_text",
            help: "The service gives medication only with a Medication form (Care > Medication)",
            showIf: { field: "on_medication", equals: "yes" },
          }),
          // Upload it, or say why there is none: one of the two is needed to send the plan (lib/care-plans/actions.ts).
          field({ key: "report", label: "Report from a professional", type: "files", help: "A photo or PDF" }),
          field({ key: "report_none", label: "If there is no report, why", type: "long_text" }),
          field({ key: "report_due", label: "New report due on", type: "date", expires: {} }),
        ],
      },
      {
        key: "communication",
        title: "Communication plan",
        fields: [field({ key: "comm", label: "Communication plan", type: "table", table: COMM_TABLE })],
      },
      {
        key: "risk",
        title: "Strategies",
        fields: [
          field({ key: "risks", label: "Strategies", type: "table", table: RISKS_TABLE }),
          // Irene, 16/12/2026: the renewal date is in the document itself (at the end, not in General information: 22/12/2026) and goes to the Calendar. The key "renew_on" is the
          // day the plan is checked again (lib/care-plans/actions.ts): it starts 12 months ahead and can be changed.
          field({ key: "renew_on", label: "Renew this plan on", type: "date", help: "The plan is checked again on this date" }),
        ],
      },
      {
        key: "signatures",
        title: "Signatures",
        fields: [
          field({ key: "agree_text", label: "The parent agrees to the arrangements of this plan: the communication plan and the strategies.", type: "info" }),
          field({ key: "agree_relief", label: "Any relief educator, assistant or volunteer who works with the child may read this plan.", type: "info" }),
          field({ key: "agree_share", label: "The service shares information with other professionals only with the parent's written consent.", type: "info" }),
          field({ key: "agree_changes", label: "The parent tells the educator about any change, and the plan is checked again every 12 months.", type: "info" }),
          field({ key: "agree", label: "I have read the whole plan and I agree to it", type: "agree" }),
        ],
      },
    ],
  },
};
