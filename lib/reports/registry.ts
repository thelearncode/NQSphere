import { AUTH, type AuthCode } from "@/lib/auth/codes";
import type { MenuIconName } from "@/components/app-shell/icons";

// THE list of reports (Irene, 05/12/2026; docs/base-reports.md). A report is a list of the service, only to look at,
// cross, export and print: what needs work (approve, change) stays on its own screen.
//   - Each report has its own code (REPORTS.VIEW.<REPORT>, also in the table `authorizations`, tied to the module of
//     its data): who sees it (coordinators, FDC admin...) is decided in Roles and Authorizations, never here. A report of
//     a module the service has not contracted is not given to anybody.
//   - One report for every role: what it covers comes from the person, as everywhere (the whole service with
//     SERVICE.ALL_DATA; otherwise the educators she works with).
//   - Every report gives ALL its data: what the list does not show goes as columns marked exportOnly. Export to Excel
//     takes them all, and each person shows the ones she wants with Columns (saved in her user), which is also what
//     prints (Irene, 05/12/2026: "la idea es que cada report ofrezca esto").
// To add one: add it here, its code to lib/auth/codes.ts and by SQL, and its data in lib/reports/data.tsx.

export type ReportDef = {
  /** Its address: /reports/<slug>. */
  slug: string;
  code: AuthCode;
  name: string;
  /** One line: what it lists. */
  description: string;
  /** The block of the menu its data belongs to. */
  area: string;
  icon: MenuIconName;
};

export const REPORTS: ReportDef[] = [
  {
    slug: "team-documents",
    code: AUTH.REPORTS_TEAM_DOCUMENTS,
    name: "Team documents",
    description: "Every document asked of each person of the team, where it stands and when it expires.",
    area: "Master Data",
    icon: "file-badge",
  },
  {
    slug: "who-works-with-whom",
    code: AUTH.REPORTS_TEAM_LINKS,
    name: "Who works with whom",
    description: "Each educator with her coordinators, assistants and relief educators, with their dates.",
    area: "Master Data",
    icon: "users",
  },
  {
    slug: "digital-devices",
    code: AUTH.REPORTS_DIGITAL_DEVICES,
    name: "Digital devices",
    description: "Every device registered for photos and videos of the children, where its approval stands and when it was approved.",
    area: "Master Data",
    icon: "smartphone",
  },
  // Children and Parents (docs/base-ninos-padres.md; Irene, 05/12/2026).
  {
    slug: "children",
    code: AUTH.REPORTS_CHILDREN,
    name: "Children",
    description: "Every child with their educators, days, parents, emergency contacts and their Child Registration Form.",
    area: "Master Data",
    icon: "baby",
  },
  {
    slug: "parents",
    code: AUTH.REPORTS_PARENTS,
    name: "Parents and contacts",
    description: "Each adult of each child with what they can do for the child, whether they are in the app and their Parent Registration Form.",
    area: "Master Data",
    icon: "users-round",
  },
];

export const reportBySlug = (slug: string) => REPORTS.find((r) => r.slug === slug);
