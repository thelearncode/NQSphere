import { AUTH, type AuthCode } from "@/lib/auth/codes";
import type { MenuIconName } from "@/components/app-shell/icons";

// THE menu of NQSphere, for every role, in one place (Irene, 04/12/2026: "si está controlado en un punto y es fácil de
// mantener"; docs/base-usuarios-autorizaciones.md). Nobody gets a menu of their own: each person sees the entries whose
// code they have (their roles + exceptions, and only modules their service has contracted). A block with no visible
// entry is not shown.
// To rename an entry or change the order: change it here. To add one: add it here, add its code to lib/auth/codes.ts
// and to the table `authorizations` (SQL), and give the code to the roles that need it.
// An entry whose screen is not built yet opens the "not built yet" page (app/(app)/[...path]/page.tsx); when the screen
// is built at the same address it replaces that page by itself.
// Built from the mockups of 04/12/2026 (educator: koolanga-educator-home-full.html; coordinator:
// koolanga-coordinator-home.html). One order for everybody; the text is English (visible in the app).

export type MenuEntry = {
  key: string;
  label: string;
  /** Short label, only for the communication bar. */
  shortLabel?: string;
  href: string;
  icon: MenuIconName;
  /** The code that shows the entry. null = any person set up in the app (only Home). */
  auth: AuthCode | null;
  /** Another code that also shows the entry: a platform code for a screen the master admin shares with services. */
  alsoAuth?: AuthCode;
};

export type MenuBlock = {
  key: string;
  label: string;
  /** Open the first time, before the person opens or closes blocks. */
  defaultOpen?: boolean;
  entries: MenuEntry[];
};

/** A thin line between groups of blocks. */
export type MenuDivider = { divider: true; key: string };

export type Menu = {
  /** Loose entries above the blocks. */
  top: MenuEntry[];
  blocks: (MenuBlock | MenuDivider)[];
  /** Loose entries under the blocks, after a line. */
  bottom: MenuEntry[];
  /** The bar always visible at the bottom of the sidebar. */
  communication: MenuEntry[];
};

export const isDivider = (item: MenuBlock | MenuDivider): item is MenuDivider => "divider" in item;

const entry = (key: string, label: string, href: string, icon: MenuIconName, auth: AuthCode | null): MenuEntry => ({
  key,
  label,
  href,
  icon,
  auth,
});

export const MENU: Menu = {
  top: [
    entry("home", "Home", "/", "home", null),
    entry("calendar", "Calendar", "/calendar", "calendar", AUTH.CALENDAR),
    // The single approval inbox (Claude's proposal in the coordinator mockup; docs/base-menu-basico.md).
    entry("approvals", "Approvals", "/approvals", "inbox", AUTH.APPROVALS),
  ],
  blocks: [
    {
      key: "platform",
      label: "Platform",
      defaultOpen: true,
      entries: [
        entry("services", "Services", "/platform/services", "building", AUTH.PLATFORM_SERVICES_MANAGE),
        entry("users", "Users", "/platform/users", "users", AUTH.PLATFORM_USERS_MANAGE),
        entry("roles", "Roles and Authorizations", "/platform/roles", "key", AUTH.PLATFORM_AUTHORIZATIONS_MANAGE),
        entry("platform-forms", "Forms", "/platform/forms", "clipboard-list", AUTH.PLATFORM_FORMS_MANAGE),
        // The NQSphere list of documents, that each service copies to start (Irene, 05/12/2026).
        entry("platform-documents", "Documents", "/platform/documents", "file-badge", AUTH.PLATFORM_DOCUMENTS_MANAGE),
        // The courses NQSphere makes (docs/base-cursos.md; same list and editor as a service's).
        entry("platform-courses", "Courses", "/platform/courses", "book-open", AUTH.PLATFORM_COURSES_MANAGE),
        // What there is to invoice to services, and the plan of each one (Irene, 23/12/2026; docs/base-facturacion.md).
        entry("platform-invoices", "Invoices", "/platform/invoices", "file-text", AUTH.PLATFORM_BILLING_MANAGE),
        // What the AI was charged to people and what it cost NQSphere (Irene, 09/12/2026).
        entry("platform-ai-usage", "AI usage", "/platform/ai-usage", "sparkles", AUTH.PLATFORM_BILLING_MANAGE),
      ],
    },
    // My Workspace (the shortcuts each person pins, docs/base-menu-basico.md) comes when the shortcuts are built.
    {
      key: "child-learning",
      label: "Child Learning",
      entries: [
        entry("planning-cycle", "Planning Cycle", "/child-learning/planning-cycle", "refresh", AUTH.CHILD_LEARNING_PLANNING_CYCLE),
        entry("voice-of-the-child", "The Voice of the Child", "/child-learning/voice-of-the-child", "message-circle", AUTH.CHILD_LEARNING_VOICE_OF_THE_CHILD),
        entry("reporting", "Reporting", "/child-learning/reporting", "chart", AUTH.CHILD_LEARNING_REPORTING),
        entry("resources-library", "Resources Library", "/child-learning/resources-library", "bookmark", AUTH.CHILD_LEARNING_RESOURCES_LIBRARY),
      ],
    },
    {
      key: "care",
      label: "Care",
      entries: [
        entry("medical-conditions", "Medical Conditions", "/care/medical-conditions", "heart-pulse", AUTH.CARE_MEDICAL_CONDITIONS),
        entry("support-plans", "Support Plans", "/care/support-plans", "heart-handshake", AUTH.CARE_SUPPORT_PLANS),
        entry("parent-requirements", "Parent Requirements", "/care/parent-requirements", "clipboard-list", AUTH.CARE_PARENT_REQUIREMENTS),
        entry("court-order", "Court Order", "/care/court-order", "gavel", AUTH.CARE_COURT_ORDER),
        entry("medication", "Medication", "/care/medication", "pill", AUTH.CARE_MEDICATION),
        entry("daily-routine", "Daily Routine", "/care/daily-routine", "sun", AUTH.CARE_DAILY_ROUTINE),
        entry("weekly-menu", "Weekly Menu", "/care/weekly-menu", "utensils", AUTH.CARE_WEEKLY_MENU),
      ],
    },
    {
      key: "safety",
      label: "Safety",
      entries: [
        entry("roster", "Roster", "/safety/roster", "calendar-clock", AUTH.SAFETY_ROSTER),
        entry("daily-checklist", "Daily Checklist", "/safety/daily-checklist", "list-checks", AUTH.SAFETY_DAILY_CHECKLIST),
        entry("risk-assessments", "Risk Assessments", "/safety/risk-assessments", "shield-check", AUTH.SAFETY_RISK_ASSESSMENTS),
        entry("emergency", "Emergency", "/safety/emergency", "route", AUTH.SAFETY_EMERGENCY),
        entry("incident", "Incident", "/safety/incident", "triangle-alert", AUTH.SAFETY_INCIDENT),
        entry("child-safety-concern", "Child Safety Concern", "/safety/child-safety-concern", "shield-alert", AUTH.SAFETY_CHILD_SAFETY_CONCERN),
        entry("visitor-records", "Visitor Records", "/safety/visitor-records", "id-card", AUTH.SAFETY_VISITOR_RECORDS),
        entry("display", "Display", "/safety/display", "layout-dashboard", AUTH.SAFETY_DISPLAY),
        entry("change-at-the-residence", "Change at the Residence", "/safety/change-at-the-residence", "house-plus", AUTH.SAFETY_CHANGE_AT_THE_RESIDENCE),
        entry("home-assessments", "Home Assessments", "/safety/home-assessments", "home", AUTH.SAFETY_HOME_ASSESSMENTS),
        entry("compliance-visits", "Compliance Visits", "/safety/compliance-visits", "eye", AUTH.SAFETY_COMPLIANCE_VISITS),
        entry("non-compliance", "Non-compliance", "/safety/non-compliance", "file-warning", AUTH.SAFETY_NON_COMPLIANCE),
      ],
    },
    {
      key: "knowledge-base",
      label: "Knowledge Base",
      entries: [
        entry("shared-files", "Shared Files", "/knowledge-base/shared-files", "folder", AUTH.KNOWLEDGE_BASE_SHARED_FILES),
        entry("guidelines", "Guidelines", "/knowledge-base/guidelines", "book", AUTH.KNOWLEDGE_BASE_GUIDELINES),
        entry("faqs", "FAQs", "/knowledge-base/faqs", "circle-help", AUTH.KNOWLEDGE_BASE_FAQS),
        entry("community", "Community", "/knowledge-base/community", "users-round", AUTH.KNOWLEDGE_BASE_COMMUNITY),
      ],
    },
    {
      key: "master-data",
      label: "Master Data",
      entries: [
        entry("the-team", "The Team", "/master-data/the-team", "users", AUTH.MASTER_DATA_THE_TEAM),
        entry("children", "Children", "/master-data/children", "baby", AUTH.MASTER_DATA_CHILDREN),
        entry("parents", "Parents", "/master-data/parents", "users-round", AUTH.MASTER_DATA_PARENTS),
        // The masters of the educator herself: who manages the team sees them from her file, so they do not show for them.
        // Irene, 04/12/2026: the home as a master of its own, like Animals. "My Home", not "Home": Home is the start page.
        entry("my-home", "My Home", "/master-data/my-home", "home", AUTH.MASTER_DATA_MY_HOME),
        entry("animals", "Animals", "/master-data/animals", "paw", AUTH.MASTER_DATA_ANIMALS),
        entry("transport", "Transport", "/master-data/transport", "car", AUTH.MASTER_DATA_TRANSPORT),
        entry("digital-devices", "Digital Devices", "/master-data/digital-devices", "smartphone", AUTH.MASTER_DATA_DIGITAL_DEVICES),
        entry("other-adults", "Other Adults", "/master-data/other-adults", "user-plus", AUTH.MASTER_DATA_OTHER_ADULTS),
        // Irene, 19/12/2026: the order for who manages the team is The Team, Children, Parents, Documents, Forms and My
        // Documents. The documents of the team: To check, By person, What we ask for (docs/base-documentos.md).
        entry("documents", "Documents", "/master-data/documents", "file-badge", AUTH.MASTER_DATA_DOCUMENTS),
        entry("forms", "Forms", "/master-data/forms", "clipboard-list", AUTH.MASTER_DATA_FORMS),
        // Irene, 19/12/2026: who can start each plan of the child and who signs it, decided by the service.
        entry("plan-rules", "Plan rules", "/master-data/plan-rules", "list-checks", AUTH.MASTER_DATA_PLAN_RULES),
        // Irene, 04/12/2026: My Documents moves from People to Master Data (documents are Basic).
        entry("my-documents", "My Documents", "/master-data/my-documents", "file-text", AUTH.MASTER_DATA_MY_DOCUMENTS),
      ],
    },
    { divider: true, key: "divider-service" },
    {
      key: "governance",
      label: "Governance",
      entries: [
        entry("policies", "Policies", "/governance/policies", "file-text", AUTH.GOVERNANCE_POLICIES),
        entry("procedures", "Procedures", "/governance/procedures", "list-ordered", AUTH.GOVERNANCE_PROCEDURES),
        entry("meetings-and-decisions", "Meetings and Decisions", "/governance/meetings-and-decisions", "users", AUTH.GOVERNANCE_MEETINGS_AND_DECISIONS),
        entry("complaints", "Complaints", "/governance/complaints", "message-warning", AUTH.GOVERNANCE_COMPLAINTS),
        entry("roles-and-responsibilities", "Roles and Responsibilities", "/governance/roles-and-responsibilities", "user-cog", AUTH.GOVERNANCE_ROLES_AND_RESPONSIBILITIES),
        entry("reflective-practice", "Reflective Practice", "/governance/reflective-practice", "telescope", AUTH.GOVERNANCE_REFLECTIVE_PRACTICE),
        entry("worker-register", "Worker Register", "/governance/worker-register", "id-card", AUTH.GOVERNANCE_WORKER_REGISTER),
        entry("care-exceptions", "Care Exceptions", "/governance/care-exceptions", "clipboard-x", AUTH.GOVERNANCE_CARE_EXCEPTIONS),
      ],
    },
    {
      key: "quality",
      label: "Quality",
      entries: [
        entry("quality-vision", "Vision", "/quality/vision", "lightbulb", AUTH.QUALITY_VISION),
        entry("quality-self-assessment", "Self-Assessment", "/quality/self-assessment", "clipboard-check", AUTH.QUALITY_SELF_ASSESSMENT),
        entry("qip", "QIP", "/quality/qip", "list-todo", AUTH.QUALITY_QIP),
        entry("quality-actions", "Actions", "/quality/actions", "list-checks", AUTH.QUALITY_ACTIONS),
      ],
    },
    {
      key: "reconciliation",
      label: "Reconciliation",
      entries: [
        entry("reconciliation-vision", "Vision", "/reconciliation/vision", "lightbulb", AUTH.RECONCILIATION_VISION),
        entry("reconciliation-self-assessment", "Self-Assessment", "/reconciliation/self-assessment", "clipboard-check", AUTH.RECONCILIATION_SELF_ASSESSMENT),
        entry("rap", "RAP", "/reconciliation/rap", "list-todo", AUTH.RECONCILIATION_RAP),
        entry("reconciliation-actions", "Actions", "/reconciliation/actions", "list-checks", AUTH.RECONCILIATION_ACTIONS),
      ],
    },
    {
      key: "people",
      label: "People",
      entries: [
        entry("my-team", "My Team", "/people/my-team", "handshake", AUTH.PEOPLE_MY_TEAM),
        entry("onboarding", "Onboarding", "/people/onboarding", "user-plus", AUTH.PEOPLE_ONBOARDING),
        entry("staffing-arrangements", "Staffing Arrangements", "/people/staffing-arrangements", "repeat", AUTH.PEOPLE_STAFFING_ARRANGEMENTS),
        entry("growth-plan", "Growth Plan", "/people/growth-plan", "target", AUTH.PEOPLE_GROWTH_PLAN),
        entry("growth-plans", "Growth Plans", "/people/growth-plans", "target", AUTH.PEOPLE_GROWTH_PLANS),
        entry("my-training", "My Training", "/people/my-training", "graduation-cap", AUTH.PEOPLE_MY_TRAINING),
        entry("training", "Training", "/people/training", "graduation-cap", AUTH.PEOPLE_TRAINING),
        entry("courses", "Courses", "/people/courses", "book-open", AUTH.PEOPLE_COURSES),
        entry("collaboration", "Collaboration", "/people/collaboration", "arrow-left-right", AUTH.PEOPLE_COLLABORATION),
        entry("strengths", "Strengths", "/people/strengths", "star", AUTH.PEOPLE_STRENGTHS),
      ],
    },
  ],
  bottom: [
    // Reports: lists of the service that cross people or blocks, to look at, export and print (Irene, 05/12/2026: "me
    // gusta que este antes de analytics"; docs/base-reports.md).
    entry("reports", "Reports", "/reports", "file-chart", AUTH.REPORTS),
    // Called Readiness, like the page it opens (Irene, 23/12/2026: "cambia el menu analytics for Readiness"). The route and
    // the permission keep their names.
    entry("analytics", "Readiness", "/analytics", "chart", AUTH.ANALYTICS),
    // What the service pays NQSphere and its storage: only its admin (Irene, 23/12/2026; docs/base-facturacion.md).
    entry("billing", "Billing", "/billing", "receipt", AUTH.BILLING_MANAGE),
  ],
  communication: [
    { ...entry("noticeboard", "Noticeboard", "/noticeboard", "newspaper", AUTH.COMMUNICATION_NOTICEBOARD), shortLabel: "News" },
    { ...entry("chats", "Chats", "/chats", "messages", AUTH.COMMUNICATION_CHATS), shortLabel: "Chats" },
    // The master admin (no service) opens it as NQSphere support (docs/base-helpdesk.md).
    {
      ...entry("helpdesk", "Helpdesk", "/helpdesk", "headset", AUTH.COMMUNICATION_HELPDESK),
      shortLabel: "Help",
      alsoAuth: AUTH.PLATFORM_HELPDESK_SUPPORT,
    },
    // One board for the whole platform; the master admin (no service) opens it as the NQSphere team (docs/base-ideas.md).
    {
      ...entry("ideas", "Got a Good Idea?", "/ideas", "lightbulb", AUTH.COMMUNICATION_IDEAS),
      shortLabel: "Ideas",
      alsoAuth: AUTH.PLATFORM_IDEAS_MANAGE,
    },
  ],
};

/** Every entry of the menu, wherever it is. */
export function allEntries(menu: Menu = MENU): MenuEntry[] {
  return [
    ...menu.top,
    ...menu.blocks.flatMap((b) => (isDivider(b) ? [] : b.entries)),
    ...menu.bottom,
    ...menu.communication,
  ];
}

/** The entry of an address, if the address is a menu entry. */
export function entryByHref(href: string): MenuEntry | undefined {
  return allEntries().find((e) => e.href === href);
}

/** Care and Safety: what is pending there goes above everything else (Irene, 22/12/2026). */
export function isCareOrSafety(entryKey: string): boolean {
  return MENU.blocks.some((b) => !isDivider(b) && (b.key === "care" || b.key === "safety") && b.entries.some((e) => e.key === entryKey));
}

/** The entry with this key. */
export function entryByKey(key: string): MenuEntry | undefined {
  return allEntries().find((e) => e.key === key);
}
