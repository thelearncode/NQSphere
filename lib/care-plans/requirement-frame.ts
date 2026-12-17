import type { FormKind } from "@/lib/forms/kinds";
import type { PlanSettings } from "@/lib/forms/types";

// The FRAME of a Parent Requirement (docs/base-parent-requirements.md, "NQSphere"; Irene, 16/12/2026: boceto aprobado).
// The lightest plan of the child: one sheet with what the family asks and the text that is signed. No parts to fill in,
// no templates and no risk table. It is a form of the engine, with the normal cycle of the other plans (one per service).
// Who signs first is not a setting: whoever writes it signs when sending it, then the other one. The only setting is
// whether the coordinator signs too (last).

export const REQUIREMENT_DEFAULTS: PlanSettings = {
  signers: ["parent", "educator"],
  reviewMonths: 12,
  quickTitle: "Parent requirement",
  serviceSigns: false,
};

export const REQUIREMENT_TYPES = [
  { key: "food", label: "Food" },
  { key: "sleep", label: "Sleep" },
  { key: "toileting", label: "Toileting" },
  { key: "other", label: "Other" },
];

export const PARENT_REQUIREMENT_FRAME: FormKind = {
  key: "plan_parent_requirement",
  label: "Parent Requirements · acknowledgement",
  describes: "What a family asks for in the care of their child, and the acknowledgement the parent and the educator sign",
  sheetTitle: "Parent Requirement Acknowledgement",
  plan: { defaults: REQUIREMENT_DEFAULTS, byAuthor: true },
  system: [
    // Its answer is the name of the record in the lists, To do and the calendar.
    { key: "requirement", type: "short_text", label: "Requirement", alwaysRequired: true },
    // There must be something to sign: the text can change, the question can't be removed.
    {
      key: "acknowledgement",
      type: "info",
      label:
        "This form acknowledges that the family has informed the Family Day Care service and the educator about their requirements for the child listed above. The service and educator will take reasonable steps to accommodate these preferences in the day-to-day care of the child.",
    },
  ],
  seed: {
    v: 1,
    plan: REQUIREMENT_DEFAULTS,
    sections: [
      {
        key: "requirement",
        title: "The requirement",
        fields: [
          { key: "requirement", label: "Requirement", type: "short_text", required: true, inList: true, help: "For example: No screen time" },
          { key: "requirement_type", label: "Type", type: "choice", options: REQUIREMENT_TYPES },
          {
            key: "additional",
            label: "Additional information",
            type: "long_text",
            help: "Further instructions, food substitutions, or notes relevant to your child's needs.",
          },
        ],
      },
      {
        key: "signatures",
        title: "Acknowledgement and signatures",
        fields: [
          {
            key: "acknowledgement",
            type: "info",
            label:
              "This form acknowledges that the family has informed the Family Day Care service and the educator about their requirements for the child listed above. The service and educator will take reasonable steps to accommodate these preferences in the day-to-day care of the child.",
          },
          { key: "ack_copies", type: "info", label: "Copies of this acknowledgement are provided to both the family and the educator." },
          {
            key: "ack_note",
            type: "info",
            label:
              "Note: this is an acknowledgement only. For allergies or medical conditions requiring risk minimisation, please ask for a Medical Condition Plan instead.",
          },
        ],
      },
    ],
  },
};
