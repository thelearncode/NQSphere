import type { FormKind } from "@/lib/forms/kinds";
import type { FieldDef, PlanSettings, TableDef } from "@/lib/forms/types";
import { PARENTS_TABLE, RISKS_TABLE } from "@/lib/care-plans/frames";

// The FRAME of the Court Order plan (docs/base-court-order.md, "NQSphere"; Irene, 16/12/2026: "codifica"). One form per
// service for both kinds of order ("Kind of order"). It is a form of the engine, with the normal cycle of the other plans.
// What the child's file says (who can and who must not collect) starts the two tables; the answers marked "Quick guide"
// make the "At pick-up" box. The parent never fills a part: reads and signs.

export const COURT_ORDER_DEFAULTS: PlanSettings = {
  signers: ["parent", "educator", "service"],
  reviewMonths: 12,
  quickTitle: "At pick-up",
};

export const CAN_COLLECT_TABLE: TableDef = {
  columns: [
    { key: "name", label: "Can collect", type: "short_text", width: 4 },
    { key: "relationship", label: "Relationship", type: "short_text", width: 3 },
    { key: "phone", label: "Phone", type: "phone", width: 3 },
  ],
  startWith: "can_collect",
};

export const MUST_NOT_COLLECT_TABLE: TableDef = {
  columns: [
    { key: "name", label: "Must not collect", type: "short_text", width: 4 },
    { key: "relationship", label: "Relationship", type: "short_text", width: 3 },
    { key: "note", label: "Why", type: "short_text", width: 3 },
  ],
  startWith: "must_not_collect",
};

/** "Kind of order": its keys are the keys of the two templates (lib/care-plans/court-order-seed.ts). */
export const ORDER_TYPES = [
  { key: "court_order", label: "Court or intervention order" },
  { key: "parenting", label: "Parenting arrangement" },
];

const field = (f: FieldDef): FieldDef => f;

export const COURT_ORDER_FRAME: FormKind = {
  key: "plan_court_order",
  label: "Court Order · plan",
  describes: "The plan of a child with a court order or a parenting arrangement: who can collect them, what to do and who signs",
  sheetTitle: "Court Order Plan",
  plan: { defaults: COURT_ORDER_DEFAULTS },
  system: [
    { key: "order_type", type: "choice", label: "Kind of order", options: ORDER_TYPES, fixedOptions: true, alwaysRequired: true },
    { key: "parents", type: "table", label: "Parents and guardians", table: PARENTS_TABLE },
    { key: "can_collect", type: "table", label: "Who can collect the child", table: CAN_COLLECT_TABLE },
    { key: "must_not_collect", type: "table", label: "Who must not collect the child", table: MUST_NOT_COLLECT_TABLE },
    { key: "ends_on", type: "date", label: "The order ends on" },
    { key: "risks", type: "table", label: "Minimisation plan", table: RISKS_TABLE },
  ],
  seed: {
    v: 1,
    plan: COURT_ORDER_DEFAULTS,
    sections: [
      {
        key: "general",
        title: "General information",
        fields: [
          field({ key: "order_type", label: "Kind of order", type: "choice", options: ORDER_TYPES, required: true }),
          field({ key: "parents", label: "Parents and guardians", type: "table", table: PARENTS_TABLE }),
          field({ key: "can_collect", label: "Who can collect the child", type: "table", table: CAN_COLLECT_TABLE, quick: true, help: "Starts from the child's file (People)" }),
          field({
            key: "must_not_collect",
            label: "Who must not collect the child",
            type: "table",
            table: MUST_NOT_COLLECT_TABLE,
            quick: true,
            help: "Mark them \"Must not collect\" in the child's People first: it starts this table and keeps them out of this plan",
          }),
        ],
      },
      {
        key: "about",
        title: "About the order",
        fields: [
          field({ key: "order_date", label: "Date of the order", type: "date" }),
          field({ key: "ends_on", label: "The order ends on", type: "date", expires: {}, help: "It goes to the Calendar, and to To do 30 days before" }),
          field({ key: "what_it_says", label: "What the order says", type: "long_text", required: true }),
          field({
            key: "if_arrives",
            label: "If that person arrives",
            type: "long_text",
            quick: true,
            required: true,
            showIf: { field: "order_type", equals: "court_order" },
          }),
          field({
            key: "pickup_arrangement",
            label: "Pick-up days",
            type: "long_text",
            quick: true,
            required: true,
            help: "Who collects on each day",
            showIf: { field: "order_type", equals: "parenting" },
          }),
          field({ key: "order_copy", label: "Copies of the order", type: "files", help: "A photo or PDF" }),
          field({ key: "person_photo", label: "Photo of the person who must not collect", type: "photos", showIf: { field: "order_type", equals: "court_order" } }),
        ],
      },
      {
        key: "risk",
        title: "Minimisation plan",
        fields: [field({ key: "risks", label: "Minimisation plan", type: "table", table: RISKS_TABLE })],
      },
      {
        key: "signatures",
        title: "Signatures",
        fields: [
          field({ key: "agree_changes", label: "The parent tells the service at once if the order changes or ends, or a new order is made.", type: "info" }),
          field({ key: "agree_private", label: "The service keeps this plan confidential: only the staff who care for the child and the parent who signs it can read it.", type: "info" }),
          field({ key: "agree", label: "I have read the whole plan and I agree to it", type: "agree" }),
        ],
      },
    ],
  },
};
