import type { SeedTemplate } from "@/lib/care-plans/template-seed";

// The two templates of Court Order (docs/base-court-order.md, "NQSphere"; Opción de Claude, rows and texts to be checked
// by Irene): one for each "Kind of order". Only the minimisation plan: a court order has no communication plan.
// {child} is replaced when a plan is created. Each risk starts with a level (Irene, 22/12/2026); the plan changes it.

export const COURT_ORDER_SEEDS: SeedTemplate[] = [
  {
    key: "court_order",
    name: "Court or intervention order",
    description: "Someone must not collect the child or have contact.",
    comm: [],
    risks: [
      { risk: "The restricted person arrives at pick-up", strategy: "Release {child} only to the people in \"At pick-up\". Ask for photo ID if you do not know the person.", who: "educator", level: "major.likely" },
      { risk: "Contact with the restricted person on an outing", strategy: "Avoid the places the family listed. Take this plan and a phone on every outing.", who: "educator", level: "major.unlikely" },
      { risk: "A relief educator or assistant does not know the order", strategy: "Show the \"At pick-up\" box to every relief educator and assistant before they start.", who: "educator", level: "major.likely" },
      { risk: "A phone call asking about {child}", strategy: "Give no information by phone. Write down the call and tell the coordinator.", who: "educator", level: "major.unlikely" },
      { risk: "{child}'s photo or location is shared", strategy: "Never post {child}'s photo or where {child} is, also on the Noticeboard.", who: "educator", level: "major.unlikely" },
    ],
  },
  {
    key: "parenting",
    name: "Parenting arrangement",
    description: "The parents take turns: who collects on which day.",
    comm: [],
    risks: [
      { risk: "A parent arrives on a day that is not theirs", strategy: "Check the pick-up days. Call the parent of the day before releasing {child}.", who: "educator", level: "major.unlikely" },
      { risk: "The parents disagree at pick-up", strategy: "Stay calm and keep the children inside. Follow the pick-up days and call the coordinator.", who: "educator", level: "moderate.possible" },
      { risk: "One parent asks to change a day", strategy: "Only with a written message from both parents.", who: "educator", level: "moderate.possible" },
      { risk: "{child} is upset at the handover", strategy: "Keep the handover short and in the usual place.", who: "educator", level: "minor.unlikely" },
    ],
  },
];
