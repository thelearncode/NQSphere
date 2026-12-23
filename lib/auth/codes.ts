// The authorization codes the app checks (docs/base-usuarios-autorizaciones.md). Each one is also a row of the table
// `authorizations` in Supabase: a new code is added here AND by SQL, together with the screen or action that uses it.
// Who has each code (roles, exceptions) is data that the master admin manages, never code.
//
// Format: BLOCK.ENTRY opens a menu entry; BLOCK.ENTRY.ACTION is an action with weight inside it (approve, delete...).
// The module a code belongs to lives in the table (authorizations.module_code): a code of a module the service has not
// contracted is not given to anybody (public.user_authorizations).
export const AUTH = {
  // Platform (the master admin, people without a service)
  PLATFORM_SERVICES_MANAGE: "PLATFORM.SERVICES.MANAGE",
  PLATFORM_USERS_MANAGE: "PLATFORM.USERS.MANAGE",
  PLATFORM_AUTHORIZATIONS_MANAGE: "PLATFORM.AUTHORIZATIONS.MANAGE",
  /** The base designs of the forms and the copies for each service (Irene, 04/12/2026; docs/base-formularios.md). */
  PLATFORM_FORMS_MANAGE: "PLATFORM.FORMS.MANAGE",
  /** The NQSphere list of documents, that a service copies to start (Irene, 05/12/2026; docs/base-documentos.md). */
  PLATFORM_DOCUMENTS_MANAGE: "PLATFORM.DOCUMENTS.MANAGE",
  /** The NQSphere courses, to sell to services (docs/base-cursos.md, point 7). */
  PLATFORM_COURSES_MANAGE: "PLATFORM.COURSES.MANAGE",
  /** What NQSphere has to invoice to services, its prices and the plan of each one (Irene, 08/12/2026 and 23/12/2026; docs/base-facturacion.md). */
  PLATFORM_BILLING_MANAGE: "PLATFORM.BILLING.MANAGE",
  /** Prepare the policies of a service: its skeleton and the load of its Word manual (Irene, 08/12/2026; docs/base-policies.md). */
  PLATFORM_POLICIES_MANAGE: "PLATFORM.POLICIES.MANAGE",
  /**
   * Got a Good Idea? as the NQSphere team: status, category, response, Roadmap, merge, split, delete, the categories,
   * and who wrote each idea (Irene, 05/12/2026; docs/base-ideas.md). It also opens the screen (the master admin has no
   * service, so no COMMUNICATION.IDEAS).
   */
  PLATFORM_IDEAS_MANAGE: "PLATFORM.IDEAS.MANAGE",
  /**
   * Helpdesk as NQSphere support: answers the tickets services send to NQSphere (docs/base-helpdesk.md). It also opens the
   * screen (the master admin has no service, so no COMMUNICATION.HELPDESK).
   */
  PLATFORM_HELPDESK_SUPPORT: "PLATFORM.HELPDESK.SUPPORT",

  // The whole service
  /**
   * See the data of the whole service, not only of the people one works with (team_links). One code for the whole app,
   * given to the Service Admin (Irene, 04/12/2026; docs/base-the-team.md, "Relaciones y visibilidad").
   */
  SERVICE_ALL_DATA: "SERVICE.ALL_DATA",

  // Loose entries at the top and the bottom of the menu
  CALENDAR: "CALENDAR.VIEW",
  /** Make appointments and invite people (Irene, 06/12/2026; docs/base-calendario.md, part 2). Seeing the calendar and answering invitations only needs CALENDAR.VIEW. */
  CALENDAR_CREATE: "CALENDAR.VIEW.CREATE",
  APPROVALS: "APPROVALS.INBOX",
  /**
   * Reports (Irene, 05/12/2026; docs/base-reports.md): opens the menu entry. Each report has its own code after it
   * (REPORTS.VIEW.<REPORT>, lib/reports/registry.ts): who sees which report is decided in Roles and Authorizations.
   */
  REPORTS: "REPORTS.VIEW",
  REPORTS_TEAM_DOCUMENTS: "REPORTS.VIEW.TEAM_DOCUMENTS",
  REPORTS_TEAM_LINKS: "REPORTS.VIEW.TEAM_LINKS",
  REPORTS_DIGITAL_DEVICES: "REPORTS.VIEW.DIGITAL_DEVICES",
  REPORTS_CHILDREN: "REPORTS.VIEW.CHILDREN",
  REPORTS_PARENTS: "REPORTS.VIEW.PARENTS",
  ANALYTICS: "ANALYTICS.VIEW",
  /** Billing, for the admin of a service: its plan, what was charged and extra storage (Irene, 23/12/2026; docs/base-facturacion.md). */
  BILLING_MANAGE: "BILLING.MANAGE",

  // Child Learning
  CHILD_LEARNING_PLANNING_CYCLE: "CHILD_LEARNING.PLANNING_CYCLE",
  CHILD_LEARNING_VOICE_OF_THE_CHILD: "CHILD_LEARNING.VOICE_OF_THE_CHILD",
  CHILD_LEARNING_REPORTING: "CHILD_LEARNING.REPORTING",
  CHILD_LEARNING_RESOURCES_LIBRARY: "CHILD_LEARNING.RESOURCES_LIBRARY",

  // Care
  CARE_MEDICAL_CONDITIONS: "CARE.MEDICAL_CONDITIONS",
  CARE_SUPPORT_PLANS: "CARE.SUPPORT_PLANS",
  CARE_PARENT_REQUIREMENTS: "CARE.PARENT_REQUIREMENTS",
  CARE_COURT_ORDER: "CARE.COURT_ORDER",
  CARE_MEDICATION: "CARE.MEDICATION",
  /** Medication, the wheel next to the title: what the service decides (verbal authorisation; Irene, 16/12/2026). */
  CARE_MEDICATION_MANAGE: "CARE.MEDICATION.MANAGE",
  CARE_DAILY_ROUTINE: "CARE.DAILY_ROUTINE",
  CARE_WEEKLY_MENU: "CARE.WEEKLY_MENU",

  // Safety
  SAFETY_ROSTER: "SAFETY.ROSTER",
  SAFETY_DAILY_CHECKLIST: "SAFETY.DAILY_CHECKLIST",
  SAFETY_RISK_ASSESSMENTS: "SAFETY.RISK_ASSESSMENTS",
  SAFETY_EMERGENCY: "SAFETY.EMERGENCY",
  SAFETY_INCIDENT: "SAFETY.INCIDENT",
  SAFETY_CHILD_SAFETY_CONCERN: "SAFETY.CHILD_SAFETY_CONCERN",
  SAFETY_VISITOR_RECORDS: "SAFETY.VISITOR_RECORDS",
  SAFETY_DISPLAY: "SAFETY.DISPLAY",
  SAFETY_CHANGE_AT_THE_RESIDENCE: "SAFETY.CHANGE_AT_THE_RESIDENCE",
  SAFETY_HOME_ASSESSMENTS: "SAFETY.HOME_ASSESSMENTS",
  SAFETY_COMPLIANCE_VISITS: "SAFETY.COMPLIANCE_VISITS",
  SAFETY_NON_COMPLIANCE: "SAFETY.NON_COMPLIANCE",

  // Knowledge Base
  KNOWLEDGE_BASE_SHARED_FILES: "KNOWLEDGE_BASE.SHARED_FILES",
  /** Create folders, upload and decide who sees what (the Service Admin and who is given it; Irene, 23/12/2026; docs/base-knowledge-base.md). */
  KNOWLEDGE_BASE_SHARED_FILES_MANAGE: "KNOWLEDGE_BASE.SHARED_FILES.MANAGE",
  KNOWLEDGE_BASE_GUIDELINES: "KNOWLEDGE_BASE.GUIDELINES",
  KNOWLEDGE_BASE_FAQS: "KNOWLEDGE_BASE.FAQS",
  KNOWLEDGE_BASE_COMMUNITY: "KNOWLEDGE_BASE.COMMUNITY",

  // Master Data
  MASTER_DATA_THE_TEAM: "MASTER_DATA.THE_TEAM",
  /** Add people to the team (invitation), change their roles, archive them (docs/base-usuarios-autorizaciones.md). */
  MASTER_DATA_THE_TEAM_MANAGE: "MASTER_DATA.THE_TEAM.MANAGE",
  MASTER_DATA_CHILDREN: "MASTER_DATA.CHILDREN",
  /**
   * Add, change and delete every child of the service and their people (the Service Admin). A coordinator changes the
   * children of her educators without it, by her links (Irene, 05/12/2026; docs/base-ninos-padres.md).
   */
  MASTER_DATA_CHILDREN_MANAGE: "MASTER_DATA.CHILDREN.MANAGE",
  MASTER_DATA_PARENTS: "MASTER_DATA.PARENTS",
  /** The educator's home: address, where the emergency things are, floor plan (Irene, 04/12/2026; docs/base-the-team.md). */
  MASTER_DATA_MY_HOME: "MASTER_DATA.MY_HOME",
  MASTER_DATA_ANIMALS: "MASTER_DATA.ANIMALS",
  MASTER_DATA_TRANSPORT: "MASTER_DATA.TRANSPORT",
  MASTER_DATA_DIGITAL_DEVICES: "MASTER_DATA.DIGITAL_DEVICES",
  MASTER_DATA_OTHER_ADULTS: "MASTER_DATA.OTHER_ADULTS",
  /** The service changes and publishes its own copy of the forms (docs/base-formularios.md). */
  MASTER_DATA_FORMS: "MASTER_DATA.FORMS",
  /** Plan rules: who can start each plan of the child and who signs it (Irene, 19/12/2026; docs/base-reglas-planes.md). */
  MASTER_DATA_PLAN_RULES: "MASTER_DATA.PLAN_RULES",
  // Documents (Irene, 04-05/12/2026; docs/base-documentos.md): module Basic. They were PEOPLE.MY_DOCUMENTS and
  // PEOPLE.DOCUMENTS.
  /** My Documents: what the service asks me for; I upload my own. */
  MASTER_DATA_MY_DOCUMENTS: "MASTER_DATA.MY_DOCUMENTS",
  /** Documents: check what the people I work with upload (the whole team with SERVICE.ALL_DATA). */
  MASTER_DATA_DOCUMENTS: "MASTER_DATA.DOCUMENTS",
  /** Change "What we ask for", the list of the service. Its own code: each service decides who (Irene, 05/12/2026). */
  MASTER_DATA_DOCUMENTS_MANAGE: "MASTER_DATA.DOCUMENTS.MANAGE",
  /**
   * Educator log (Irene, 20/12/2026; docs/base-notas-educadora.md): notes, contacts and to dos about the educators I work
   * with (the whole team with SERVICE.ALL_DATA). The Log button and Follow-up in her file. Module Basic. Not a menu entry.
   */
  MASTER_DATA_EDUCATOR_LOG: "MASTER_DATA.EDUCATOR_LOG",

  // Governance
  GOVERNANCE_POLICIES: "GOVERNANCE.POLICIES",
  // Policies (docs/base-policies.md). Reading is the entry code; these two are actions.
  /** Create, change, publish and archive policies; see drafts, every note and who has read. */
  GOVERNANCE_POLICIES_MANAGE: "GOVERNANCE.POLICIES.MANAGE",
  /** Leave a note for the next review. It also marks the team: who is asked to confirm "I have read it". */
  GOVERNANCE_POLICIES_SUGGEST: "GOVERNANCE.POLICIES.SUGGEST",
  GOVERNANCE_PROCEDURES: "GOVERNANCE.PROCEDURES",
  /**
   * Write, change and publish procedures, choose who sees each one, and see them all (Irene, 09/12/2026: who has the
   * code, not a fixed role; docs/base-procedimientos.md). Reading is the entry code.
   */
  GOVERNANCE_PROCEDURES_MANAGE: "GOVERNANCE.PROCEDURES.MANAGE",
  // Meetings and Decisions (docs/base-reuniones.md): the entry opens it and records.
  GOVERNANCE_MEETINGS_AND_DECISIONS: "GOVERNANCE.MEETINGS_AND_DECISIONS",
  /** See the decisions and meetings marked Confidential (who made one, decided it or was there sees it anyway). */
  GOVERNANCE_MEETINGS_AND_DECISIONS_CONFIDENTIAL: "GOVERNANCE.MEETINGS_AND_DECISIONS.CONFIDENTIAL",
  GOVERNANCE_COMPLAINTS: "GOVERNANCE.COMPLAINTS",
  GOVERNANCE_ROLES_AND_RESPONSIBILITIES: "GOVERNANCE.ROLES_AND_RESPONSIBILITIES",
  GOVERNANCE_REFLECTIVE_PRACTICE: "GOVERNANCE.REFLECTIVE_PRACTICE",
  GOVERNANCE_WORKER_REGISTER: "GOVERNANCE.WORKER_REGISTER",
  GOVERNANCE_CARE_EXCEPTIONS: "GOVERNANCE.CARE_EXCEPTIONS",

  // Quality
  QUALITY_VISION: "QUALITY.VISION",
  QUALITY_SELF_ASSESSMENT: "QUALITY.SELF_ASSESSMENT",
  QUALITY_QIP: "QUALITY.QIP",
  QUALITY_ACTIONS: "QUALITY.ACTIONS",

  // Reconciliation
  RECONCILIATION_VISION: "RECONCILIATION.VISION",
  RECONCILIATION_SELF_ASSESSMENT: "RECONCILIATION.SELF_ASSESSMENT",
  RECONCILIATION_RAP: "RECONCILIATION.RAP",
  RECONCILIATION_ACTIONS: "RECONCILIATION.ACTIONS",

  // People
  PEOPLE_MY_TEAM: "PEOPLE.MY_TEAM",
  PEOPLE_ONBOARDING: "PEOPLE.ONBOARDING",
  PEOPLE_STAFFING_ARRANGEMENTS: "PEOPLE.STAFFING_ARRANGEMENTS",
  PEOPLE_GROWTH_PLAN: "PEOPLE.GROWTH_PLAN",
  PEOPLE_GROWTH_PLANS: "PEOPLE.GROWTH_PLANS",
  /**
   * Growth Plans, the wheel next to the title: what the service itself decides, how often a check-in is due and its message
   * to the parents (Irene, 08/12/2026; docs/base-growth-plan.md).
   */
  PEOPLE_GROWTH_PLANS_MANAGE: "PEOPLE.GROWTH_PLANS.MANAGE",
  PEOPLE_MY_TRAINING: "PEOPLE.MY_TRAINING",
  PEOPLE_TRAINING: "PEOPLE.TRAINING",
  PEOPLE_TRAINING_MANAGE: "PEOPLE.TRAINING.MANAGE",
  PEOPLE_COURSES: "PEOPLE.COURSES",
  /** Make, change and publish the courses of the service (docs/base-cursos.md, point 9). */
  PEOPLE_COURSES_MANAGE: "PEOPLE.COURSES.MANAGE",
  /** Give courses to people and see who has done them (the database narrows it to the people you see). */
  PEOPLE_COURSES_ASSIGN: "PEOPLE.COURSES.ASSIGN",
  /** See the course store and buy for the service: only its admin (Irene, 08/12/2026). */
  PEOPLE_COURSES_BUY: "PEOPLE.COURSES.BUY",
  PEOPLE_COLLABORATION: "PEOPLE.COLLABORATION",
  PEOPLE_STRENGTHS: "PEOPLE.STRENGTHS",

  // Communication (the bar at the bottom of the menu)
  COMMUNICATION_NOTICEBOARD: "COMMUNICATION.NOTICEBOARD",
  // Who writes on the Noticeboard (docs/base-updates.md, "Plan técnico" point 10; Irene, 05/12/2026): given in Roles until
  // each service can switch codes on for its roles (the general piece of the GENERAL thread).
  /** Write updates that wait for approval. */
  COMMUNICATION_NOTICEBOARD_POST: "COMMUNICATION.NOTICEBOARD.POST",
  /** Write updates that are published at once. */
  COMMUNICATION_NOTICEBOARD_POST_DIRECT: "COMMUNICATION.NOTICEBOARD.POST_DIRECT",
  /** Sign as the service; change any update signed by the service; remove comments on it. */
  COMMUNICATION_NOTICEBOARD_AS_SERVICE: "COMMUNICATION.NOTICEBOARD.AS_SERVICE",
  /** Approve updates (in Approvals). */
  COMMUNICATION_NOTICEBOARD_APPROVE: "COMMUNICATION.NOTICEBOARD.APPROVE",
  COMMUNICATION_CHATS: "COMMUNICATION.CHATS",
  /**
   * Be in the parent chats of the children one cares for; coordinators and the Service Admin read them all and join by
   * writing (docs/base-chat.md). Educator, Coordinator and Service Admin; not the Assistant, who gets it as a personal
   * exception (Irene, 06/12/2026).
   */
  COMMUNICATION_CHATS_PARENTS: "COMMUNICATION.CHATS.PARENTS",
  COMMUNICATION_HELPDESK: "COMMUNICATION.HELPDESK",
  /** Helpdesk: every ticket of the service, the ones for the service office and the ticket types (docs/base-helpdesk.md). */
  COMMUNICATION_HELPDESK_ALL: "COMMUNICATION.HELPDESK.ALL",
  COMMUNICATION_IDEAS: "COMMUNICATION.IDEAS",
} as const;

export type AuthCode = (typeof AUTH)[keyof typeof AUTH];
