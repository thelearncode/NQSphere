// The forms engine (Irene, 04/12/2026: "no quiero nada fijo"; docs/base-formularios.md, "NQSphere: un solo motor de
// campos por servicio"). ONE engine for every master: a design (sections and questions) per kind of record and per
// service, one sheet that draws it, one check of the answers on the server. The answers live in the table of each
// master (`answers`, a JSON object by question key), so each master keeps its own security and module.
// Pure data: used by the server, the designer and the sheet.

export const FIELD_TYPES = [
  "short_text",
  "long_text",
  "number",
  "date",
  "yes_no",
  "choice",
  "choices",
  "phone",
  "email",
  "address",
  "files",
  "photos",
  "agree",
  "rating",
  // The hours of the day it is given (Medication; Irene, 16/12/2026): one or more clock times, "08:00".
  "times",
  // Rows with typed columns (the plans of the child; Irene, 16/12/2026; docs/base-medical-condition.md): FieldDef.table.
  "table",
  "info",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

/** How each type is called in the designer, and its icon (components/forms/field-icons.ts). */
export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  short_text: "Short text",
  long_text: "Long text",
  number: "Number",
  date: "Date",
  yes_no: "Yes / No",
  choice: "One choice",
  choices: "Several choices",
  phone: "Phone",
  email: "Email",
  address: "Address",
  files: "Files (PDF or image)",
  photos: "Photos",
  // A sentence to tick (a declaration). Required = it must be ticked to save (Irene, 05/12/2026; docs/base-digital-devices.md).
  agree: "Tick to agree",
  // Improving / Satisfactory / Outstanding: the self-assessment of the Growth Plan (Irene, 06/12/2026; docs/base-growth-plan.md).
  rating: "Rating (Improving / Satisfactory / Outstanding)",
  times: "Times of the day",
  table: "Table",
  info: "Text to read",
};

/** Types whose answer is a list of files in the bucket (FileAnswer[]). Photos: only images, shown as pictures
 *  (Irene, 05/12/2026: "con fotos"; docs/base-animals.md). */
export const isFileType = (t: FieldType) => t === "files" || t === "photos";

/** Types with a list of options. */
export const hasOptions = (t: FieldType) => t === "choice" || t === "choices";
/** Types a "Show only if" can look at. A date: by the age it gives ("18 or older"; Irene, 05/12/2026,
 *  docs/base-other-adults.md). */
export const canBeCondition = (t: FieldType) => t === "yes_no" || t === "choice" || t === "date";

/** `icon`: only in kinds with a board (Daily Routine: FormKind.board), a key of its list of icons. */
export type FieldOption = { key: string; label: string; icon?: string };

/**
 * How a section looks and works on a board (only kinds with FormKind.board: Daily Routine; docs/base-daily-routine.md,
 * NQSphere 10/12/2026). `icon` and `colour` are keys of the kind's lists; `how` is one of its ways of adding; `every`:
 * the minutes between sleep checks; `off`: the service does not use it (nothing written is deleted, it stops showing);
 * `short`: the short name on the board and in the parents' tags.
 */
export type SectionLook = { icon: string; colour: string; how: string; short?: string; every?: number; off?: true };

/** The three answers of a "rating" question: fixed, the same in every service (the old Growth Plan used them for the 7 NQS areas). */
export const RATING_OPTIONS: FieldOption[] = [
  { key: "improving", label: "Improving" },
  { key: "satisfactory", label: "Satisfactory" },
  { key: "outstanding", label: "Outstanding" },
];

/** The 7 quality areas of the NQS: a question can be tagged with one (FieldDef.qa). */
export const QUALITY_AREAS: FieldOption[] = [
  { key: "QA1", label: "1 Educational program and practice" },
  { key: "QA2", label: "2 Children's health and safety" },
  { key: "QA3", label: "3 Physical environment" },
  { key: "QA4", label: "4 Staffing arrangements" },
  { key: "QA5", label: "5 Relationships with children" },
  { key: "QA6", label: "6 Collaborative partnerships with families and communities" },
  { key: "QA7", label: "7 Governance and leadership" },
];

/** Show a question only when another question has one answer ("yes"/"no" for Yes / No, an option key for a choice,
 *  an age for a date: lib/forms/dates.ts, AGE_CONDITIONS). */
export type ShowIf = { field: string; equals: string };

/**
 * A date question that expires ("Does it expire?", docs/base-transport.md point 4; Irene, 05/12/2026, in
 * docs/base-other-adults.md): no `after` = it expires on the date answered (a WWC, a registration); `after` = a time
 * after the date answered (last service + 12 months). The list, the sheet, the paper and To do show it.
 */
export type Expiry = { after?: { n: number; unit: "months" | "years" } };

/**
 * A column of a "table" question. `risk` = the ACECQA matrix: the answer is "consequence.likelihood" and the level is
 * calculated (lib/forms/risk-matrix.ts). `radio` = only one row can have it (the parent who gets the plan). `check` = a
 * box any row can tick (the adults who count for the ratio of an excursion).
 */
export type TableColumn = {
  key: string;
  label: string;
  type: "short_text" | "long_text" | "choice" | "date" | "phone" | "email" | "risk" | "radio" | "check";
  options?: FieldOption[];
  /** Share of the width, 1 to 10 (the sheet and the paper). */
  width?: number;
};

/** A row of a table: its own id (never changes) and one text per column. */
export type TableRow = { _id: string } & Record<string, string>;

/** The design of a "table" question. `rows`: the starting rows (a template, or fixed ones); {child}, {condition} and {service} are replaced. */
export type TableDef = {
  columns: TableColumn[];
  rows?: Record<string, string>[];
  /** Rows can be added and removed (default yes). */
  edit?: boolean;
  /** The column where the educator can suggest a change (Medical Conditions: Strategy). */
  suggest?: string;
  /** Starts with data of the child's file; after that the rows are the plan's. */
  startWith?: "parents" | "emergency_contacts" | "can_collect" | "must_not_collect";
};

export type FieldDef = {
  /** Never changes, also when the question is renamed: the answers are saved under it. */
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  required?: boolean;
  /** A column of the list of records of this kind. */
  inList?: boolean;
  options?: FieldOption[];
  showIf?: ShowIf;
  /** Only dates: it expires (lib/forms/dates.ts). */
  expires?: Expiry;
  /**
   * A date that belongs to a files or photos question (the key of that question): both are asked in one box, and the date
   * is needed once there is a file (Irene, 23/12/2026: "no tiene sentido subir el fichero por un lado y la fecha por otro").
   */
  withFile?: string;
  /** That file may have no date: it is not asked for just because the file is there. */
  withFileOptional?: true;
  /** Only a rating: the quality area it is about (QA1 to QA7). */
  qa?: string;
  /** Only a rating: an "Improving" answer is offered as a goal of the plan (docs/base-growth-plan.md, point 2). */
  offerGoal?: boolean;
  /** Only a text question: the person can take the answer into the plan as a goal ("In my plan"). */
  inPlan?: boolean;
  /** Only a "table" question. */
  table?: TableDef;
  /** "Quick guide": the answer goes in the red box on top of the plan, the cards, the child's file and the home page. */
  quick?: true;
};

export type SectionDef = {
  key: string;
  title: string;
  /** Only plans of the child: who fills this part (Who does what). Missing = the staff. */
  who?: "staff" | "parent";
  /** Only for people with one of these role codes (kinds about a person of the team). Empty or missing = everybody. */
  roles?: string[];
  /** Only kinds with a board (Daily Routine). */
  look?: SectionLook;
  /** Only kinds asked in several moments (Medication: the form, on receiving, at each dose). */
  moment?: string;
  fields: FieldDef[];
};

/** The signers of a plan of the child, in order. */
export type PlanSigner = "parent" | "educator" | "service";

/** Who does what in a plan of the child (only forms of a kind with FormKind.plan; locked for the Service Admin). */
export type PlanSettings = {
  /** Signatures, in this order. */
  signers: PlanSigner[];
  /** The plan is checked again every this many months. */
  reviewMonths: number;
  /** Title of the quick guide box ("In an emergency"). */
  quickTitle: string;
  /** Only kinds where the author signs first (Parent Requirements): the coordinator signs too, last. */
  serviceSigns?: boolean;
  /**
   * This plan was started by an educator in a service that wants the coordinator to approve it before it goes to the
   * signatures (Plan rules; Irene, 19/12/2026). Set when the plan is created: it is the rule of that day, kept with the plan.
   */
  approval?: boolean;
};

export type FormContent = { v: 1; sections: SectionDef[]; plan?: PlanSettings };

/** An answer to an "address" question. */
export type AddressAnswer = { line1: string; suburb: string; state: string; postcode: string; source: string; sourceId: string };

/** One file of a "files" question: where it is kept (bucket form-files) and how it was called. */
export type FileAnswer = { path: string; name: string; size: number; type: string };

export type AnswerValue = string | number | string[] | AddressAnswer | FileAnswer[] | TableRow[];
export type Answers = Record<string, AnswerValue>;

/** What decides which sections and questions show, besides the answers: the role codes of the person, and today
 *  (YYYY-MM-DD, for "18 or older"; missing = today on this computer). */
export type FormContext = { roles?: string[]; today?: string };

/** The private bucket and the size limit are the common ones of lib/files (kept here too for the forms). */
export { FILES_BUCKET, MAX_FILE_BYTES } from "@/lib/files/bucket";
export const MAX_FILES_PER_FIELD = 10;
export const FILE_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif";
/** Photos: only what every browser can show (an iPhone gives a JPEG when HEIC is not asked for). */
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
export const PHOTO_TYPES = PHOTO_ACCEPT.split(",");
