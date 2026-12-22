// Documents (Master Data, module Basic): what a service asks each person of its team for, and what each one uploads.
// Irene, 04-05/12/2026, docs/base-documentos.md, "NQSphere: Documents y My Documents". Pure data and rules: used by the
// server, the screens and To do.
//   - document_types: the list. service_id null = the NQSphere list (Platform, Irene), copied by a service to start.
//   - team_documents: every upload, one row each (the history). The current one of a type is the last confirmed.
// The files live in the private bucket of the forms (lib/forms/types.ts, FILES_BUCKET), first folder = the service.

import type { FileAnswer } from "@/lib/forms/types";

/**
 * How a document expires (Irene, 07/11/2026; one choice of three instead of two boxes, Claude's proposal approved on
 * 05/12/2026):
 *   - none: it does not expire, or the person writes the expiry date if it has one.
 *   - written: the person always writes the expiry date ("Expiration date is compulsory").
 *   - period: it expires a fixed time after the issue date ("Set document expiration").
 */
export const EXPIRY_MODES = ["none", "written", "period"] as const;

/**
 * Documents (module Basic) and Training (module People) are the same thing with two names: what the service asks each
 * person for and what they upload (Irene, 08/12/2026; docs/base-training.md). One engine, one set of tables.
 */
export type Area = "document" | "training";
export type ExpiryMode = (typeof EXPIRY_MODES)[number];
export const PERIOD_UNITS = ["months", "years"] as const;
export type PeriodUnit = (typeof PERIOD_UNITS)[number];

export type DocumentType = {
  id: string;
  area: Area;
  /** Training: our course that covers it, if any. */
  courseId: string | null;
  /** Training with our course: does a certificate from outside count too. */
  acceptsCertificate: boolean;
  /** Training: how long before it expires it is asked again. Documents warn WARN_DAYS before. */
  askDaysBefore: number;
  /** null = the NQSphere list. */
  serviceId: string | null;
  /** The type of the NQSphere list it was copied from. */
  baseId: string | null;
  name: string;
  help: string;
  /** Role codes it is asked of. Empty = nobody by role: only the people asked one by one (exceptions). */
  roles: string[];
  /**
   * The roles of `roles` for which it is optional; for the rest it is required (Irene, 05/12/2026: "para uno es
   * obligatorio pero para otro rol es opcional"). Required or optional goes per role, as in riskcare.
   */
  optionalRoles: string[];
  /**
   * Asked (by role) only of the people who meet this condition of her professional details, e.g. "bushfire_zone" (Irene,
   * 21/12/2026). null = of everybody the roles ask it of. One asked of her one by one ignores it.
   */
  onlyIf: string | null;
  expiry: ExpiryMode;
  periodValue: number | null;
  periodUnit: PeriodUnit | null;
  askNumber: boolean;
  sortOrder: number;
  archived: boolean;
  /**
   * Archived only: something still uses it (an upload, a person asked one by one, a service's copy), so it can't be
   * deleted (Irene, 06/12/2026). Unknown = true.
   */
  inUse?: boolean;
};

/**
 * What an Excel gave for a document before its file exists (Irene, 18/12/2026: the WWC number and expiry date come from
 * the bulk upload of the team, "se crea el documento con los datos menos el fichero"). It is not an upload: it is not
 * checked, it does not count as valid, and the person still sees the document as missing, but as "Card to upload" with
 * these details already written. Uploading the file deletes it (table team_document_pending).
 */
export type PendingDoc = { personId: string; typeId: string; number: string | null; expiresOn: string | null };

export const DOCUMENT_STATUSES = ["to_check", "confirmed", "sent_back"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

/** One upload. */
export type TeamDocument = {
  id: string;
  area: Area;
  /** Training: who gave the course, if written. */
  provider: string | null;
  /** Not an upload: our course completed, which counts like a certificate (lib/training/lines.ts). */
  course?: { courseId: string; enrolmentId: string };
  personId: string;
  /** null = an "other document", not asked by the service. */
  typeId: string | null;
  /** The name of an other document (a typed one takes the name of its type). */
  name: string | null;
  number: string | null;
  /** YYYY-MM-DD */
  issuedOn: string | null;
  /** YYYY-MM-DD */
  expiresOn: string | null;
  files: FileAnswer[];
  status: DocumentStatus;
  uploadedBy: string | null;
  uploadedByName: string;
  createdAt: string;
  checkedByName: string | null;
  checkedAt: string | null;
  comment: string | null;
};

/** Days before the expiry date when To do starts warning (Claude's proposal, 04/12/2026). */
export const WARN_DAYS = 30;
/** A document waiting to be checked turns red in To do after these days (the same as Approvals). */
export const CHECK_RED_DAYS = 3;
export const NAME_MAX = 120;
export const HELP_MAX = 1000;
export const NUMBER_MAX = 60;
export const COMMENT_MAX = 1000;

/** YYYY-MM-DD plus some days. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The expiry of a "period" type: issue date + period. The last day of the month when the day does not exist. */
export function expiryFrom(issuedOn: string, value: number, unit: PeriodUnit): string {
  const [y, m, d] = issuedOn.split("-").map(Number);
  const months = unit === "years" ? value * 12 : value;
  const total = y * 12 + (m - 1) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** What the expiry rule of a type says, in a few words. */
export function expiryText(t: Pick<DocumentType, "expiry" | "periodValue" | "periodUnit">, area: Area = "document"): string {
  const training = area === "training";
  if (t.expiry === "written") return training ? "As the certificate says" : "The person writes the expiry date";
  if (t.expiry === "period" && t.periodValue && t.periodUnit) {
    const unit = t.periodValue === 1 ? t.periodUnit.slice(0, -1) : t.periodUnit;
    return training ? `${t.periodValue} ${unit}` : `${t.periodValue} ${unit} after the issue date`;
  }
  return training ? "Does not expire" : "Expiry date if it has one";
}

/**
 * An exception of one person for one document (Irene, 05/12/2026: "pedir de forma individual otros documentos a
 * usuarios concretos, o de excepciones… el fdc admin debería gestionar esas excepciones, por más o por menos"):
 *   - add: asked of her although her roles don't ask it (e.g. the floor plan, only to some).
 *   - skip: not asked of her although her roles do (e.g. the home insurance of a relief educator).
 */
export type ExceptionKind = "add" | "skip";
export type DocException = {
  typeId: string;
  personId: string;
  kind: ExceptionKind;
  /** add: asked of her as required or as optional (chosen when asking her). */
  required: boolean;
  byName: string;
  createdAt: string;
};

/** Is this type asked of a person: by her roles, unless an exception says otherwise. */
export function isAskedOf(
  t: Pick<DocumentType, "roles" | "archived"> & { onlyIf?: string | null },
  roles: string[],
  exception?: ExceptionKind,
  /** The conditions she meets (lib/documents/conditions.ts, flagsOf). */
  flags: string[] = [],
) {
  if (t.archived) return false;
  if (exception) return exception === "add";
  return t.roles.some((r) => roles.includes(r)) && (!t.onlyIf || flags.includes(t.onlyIf));
}

/**
 * Is it required of her: asked one by one, as chosen then; by her roles, required if ANY of her roles asks it as
 * required (a coordinator who is also an educator gets the stricter one).
 */
export function isRequiredOf(
  t: Pick<DocumentType, "roles" | "optionalRoles">,
  roles: string[],
  exception?: Pick<DocException, "kind" | "required">,
) {
  if (exception?.kind === "add") return exception.required;
  return t.roles.some((r) => roles.includes(r) && !t.optionalRoles.includes(r));
}

/** Required for some role of the list (what To do and By person count when nobody in particular is meant). */
export const requiredRoles = (t: Pick<DocumentType, "roles" | "optionalRoles">) =>
  t.roles.filter((r) => !t.optionalRoles.includes(r));


/**
 * Where a person stands with one document:
 *   - missing: nothing valid (required: red; optional: nothing to do).
 *   - valid, soon (expires in WARN_DAYS or less), expired.
 * Besides: a newer upload waiting to be checked, or the last one sent back (with why).
 */
export type DocState = "missing" | "valid" | "soon" | "expired";

export type DocStanding = {
  state: DocState;
  current: TeamDocument | null;
  waiting: TeamDocument | null;
  sentBack: TeamDocument | null;
  history: TeamDocument[];
};

/**
 * The standing of one document from its uploads (any order). `today` is YYYY-MM-DD in the service's time zone.
 * `longest` (training): what counts is not the last one given but the one that lasts longest, because an old
 * certificate may be uploaded after the course was done again here.
 */
export function standingOf(uploads: TeamDocument[], today: string, warnDays = WARN_DAYS, longest = false): DocStanding {
  const sorted = [...uploads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const confirmed = sorted.filter((d) => d.status === "confirmed");
  if (longest) {
    const until = (d: TeamDocument) => d.expiresOn ?? "9999";
    confirmed.sort((a, b) => until(b).localeCompare(until(a)) || (b.issuedOn ?? "").localeCompare(a.issuedOn ?? ""));
  }
  const current = confirmed[0] ?? null;
  const newer = current ? sorted.filter((d) => d.createdAt > current.createdAt) : sorted;
  const waiting = newer.find((d) => d.status === "to_check") ?? null;
  const lastNewer = newer[0] ?? null;
  const sentBack = !waiting && lastNewer?.status === "sent_back" ? lastNewer : null;
  let state: DocState = "missing";
  if (current) {
    if (current.expiresOn && current.expiresOn < today) state = "expired";
    else if (current.expiresOn && current.expiresOn <= addDays(today, warnDays)) state = "soon";
    else state = "valid";
  }
  return { state, current, waiting, sentBack, history: sorted };
}

/** Does this standing need the person to do something? red / orange / nothing. A new one waiting to be checked: no. */
export function urgencyOf(s: DocStanding, required: boolean): "red" | "orange" | null {
  if (s.waiting) return null;
  if (s.sentBack) return "red";
  if (s.state === "expired") return required ? "red" : "orange";
  if (s.state === "soon") return "orange";
  if (s.state === "missing" && required) return "red";
  return null;
}

/**
 * Is this upload a correction of the details of the one before: the same files, new number or dates (Irene,
 * 05/12/2026: "Correct details", also for the owner, who has it checked again). Only a correction reuses the files of
 * another upload, so no column is needed to tell it.
 */
export function isCorrection(doc: Pick<TeamDocument, "files">, before: Pick<TeamDocument, "files"> | null): boolean {
  if (!before || doc.files.length === 0 || doc.files.length !== before.files.length) return false;
  const paths = new Set(before.files.map((f) => f.path));
  return doc.files.every((f) => paths.has(f.path));
}

/** The days between two YYYY-MM-DD (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}
