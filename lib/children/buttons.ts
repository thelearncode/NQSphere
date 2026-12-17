import type { ChildAccess } from "@/lib/children/types";

// THE buttons of a child, in one place (Irene, 05/12/2026: "todos los botones que el niño tenía en su maestro"; the
// order of the menu, as in riskcare, Irene 30/11/2026). They go under the child's name, on every page of the child.
// Each one opens its menu filtered by the child, with the same buttons on top.
//
// A menu that is not built has no `href`: its button shows with a dashed border and "Not built yet". When a menu is
// built, it fills its line here: `href` (its page for one child), and, if it wants, `count` and `alert` (a server
// function: how many it has and what goes in "What you need to know"). The file of the child does not change.

export type ChildButton = {
  key: string;
  label: string;
  /** The name of a lucide icon (components/children/child-buttons.tsx draws it). */
  icon: "id-card" | "smile" | "heart-pulse" | "puzzle" | "clipboard-list" | "gavel" | "pill" | "clock" | "shield-check" | "flame" | "first-aid";
  /** An assistant or a relief sees it (Irene, 05/12/2026: the file, Medical Conditions and Medication). */
  forCare: boolean;
  /** Its page for one child. Missing = not built yet. */
  href?: (childId: string) => string;
};

export const CHILD_BUTTONS: ChildButton[] = [
  { key: "file", label: "File", icon: "id-card", forCare: true, href: (id) => `/master-data/children/${id}` },
  { key: "all-about-me", label: "All About Me", icon: "smile", forCare: false },
  { key: "medical-conditions", label: "Medical Conditions", icon: "heart-pulse", forCare: true, href: (id) => `/care/medical-conditions?child=${id}` },
  // forCare: Irene (16/12/2026): assistants and relief read the whole plan (read-only; the role needs the code CARE.SUPPORT_PLANS).
  { key: "individual-support", label: "Support Plans", icon: "puzzle", forCare: true, href: (id) => `/care/support-plans?child=${id}` },
  { key: "parent-requirements", label: "Parent Requirements", icon: "clipboard-list", forCare: false, href: (id) => `/care/parent-requirements?child=${id}` },
  // forCare false: assistants and relief never open the plan; "At pick-up" is in the child's file (Irene, 05/12/2026).
  { key: "court-order", label: "Court Order", icon: "gavel", forCare: false, href: (id) => `/care/court-order?child=${id}` },
  { key: "medication", label: "Medication", icon: "pill", forCare: true, href: (id) => `/care/medication?child=${id}` },
  { key: "daily-routine", label: "Daily Routine", icon: "clock", forCare: false, href: (id) => `/care/daily-routine?child=${id}` },
  { key: "risk-assessments", label: "Risk Assessments", icon: "shield-check", forCare: false },
  { key: "emergency", label: "Emergency", icon: "flame", forCare: false },
  { key: "incidents", label: "Incidents", icon: "first-aid", forCare: false },
];

/** The buttons a person sees for a child. */
export const buttonsFor = (access: ChildAccess) =>
  CHILD_BUTTONS.filter((b) => access === "edit" || access === "view" || (access === "care" && b.forCare));
