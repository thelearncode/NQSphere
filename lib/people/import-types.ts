// What goes between the server and the screen of the bulk upload of the team (docs/base-the-team.md). Plain data.

/** One person of the file, already read and checked as far as the cells go. */
export type ImportRow = {
  /** The line of the Excel sheet, to say where a problem is. */
  line: number;
  firstName: string;
  surname: string;
  email: string;
  phone: string;
  /** The answers of the professional details form (checked against the service's design). */
  answers: Record<string, unknown>;
  /** The two address lines as written, for an educator with a home. */
  address: { line1: string; line2: string } | null;
  /** Emails of the coordinators and (assistants) of the educators they work with. */
  coordinators: string[];
  assistantOf: string[];
  /** The WWC from the sheet: it becomes a document without its file (the person uploads the card later). */
  wwc: { number: string; expiresOn: string | null } | null;
};

export type PreviewRow = {
  row: ImportRow;
  /** The row is not imported while there is any. */
  errors: string[];
  /** The row is imported, but something is left out or to check. */
  warnings: string[];
};

export type Preview = {
  rows: PreviewRow[];
  /** The documents the service asks for, to say which one is the WWC; only when the file has WWC data. */
  wwcTypes: { value: string; label: string; guess: boolean }[] | null;
  /** Headers of the file that mean nothing here (left out). */
  ignored: string[];
  /** Said once, about the whole file (for example the WWC columns). */
  notes: string[];
};

export type GuideColumn = { header: string; required: boolean; how: string; example: string };

export type BatchResult = { line: number; name: string; email: string; ok: boolean; messages: string[] };

/** How many rows go to the server at once: each creates a login, and an educator's address asks Geoscape. */
export const IMPORT_BATCH = 10;
/** The most people in one file, and the biggest file. */
export const IMPORT_MAX_ROWS = 1000;
export const IMPORT_MAX_BYTES = 900_000;
