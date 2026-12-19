// What each row of the Forms list applies to (Irene, 19/12/2026: a column "Applies to" says which object a form or a
// template is about). Pure: used by the lists of Master Data -> Forms and Platform -> Forms.

/** The plans of the child: the key is the key of the plan (lib/care-plans/kinds.ts); the frame form is `plan_<key>`. */
const PLANS: Record<string, string> = {
  medical_condition: "Medical Condition plan",
  support: "Support Plan",
  court_order: "Court Order",
  parent_requirement: "Parent Requirement",
};

const FORMS: Record<string, string> = {
  team_member: "The Team",
  home: "My Home",
  animals: "Animals",
  digital_devices: "Digital Devices",
  other_adults: "Other Adults",
  vehicles: "Vehicles",
  car_seats: "Car seats",
  child: "Children",
  contact: "Parents",
  growth_self: "Growth Plan",
  growth_closing: "Growth Plan",
  growth_family: "Growth Plan",
  weekly_menu: "Weekly Menu",
  daily_routine: "Daily Routine",
  medication: "Medication",
};

/** The plan a plan key stands for ("medical_condition" -> "Medical Condition plan"). */
export const planApplies = (planKey: string): string => PLANS[planKey] ?? planKey;

/** What a form (a kind of record) applies to; the frame of a plan applies to that plan. */
export function formApplies(kindKey: string): string {
  if (kindKey.startsWith("plan_")) return planApplies(kindKey.slice(5));
  return FORMS[kindKey] ?? kindKey;
}

/** A form that the app needs always cannot be archived: why (the frame of a plan has its templates to archive). */
export function archiveBlock(kindKey: string): string {
  return kindKey.startsWith("plan_") ? "The frame of a plan is always needed. Archive its templates instead." : "The app always needs this form.";
}
