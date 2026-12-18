import "server-only";
import ExcelJS from "exceljs";
import { checkAnswers, visibleKeys } from "@/lib/forms/answers";
import type { AnswerValue, FieldDef, FormContent } from "@/lib/forms/types";
import { createClient } from "@/lib/supabase/server";
import { EMAIL_PATTERN } from "@/lib/people/create";
import { columnOfHeader, isWwcHeader, type ImportColumn } from "@/lib/people/import-columns";
import { IMPORT_MAX_ROWS, type ImportRow, type Preview, type PreviewRow } from "@/lib/people/import-types";

// Reading the Excel of the bulk upload and checking each row (docs/base-the-team.md). Nothing is saved here.

type Raw = string | number | boolean | Date | null;

function rawOf(value: ExcelJS.CellValue): Raw {
  if (value === null || value === undefined) return null;
  if (value instanceof Date || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "object") {
    if ("richText" in value) return value.richText.map((t) => t.text).join("");
    if ("result" in value) return rawOf(value.result as ExcelJS.CellValue);
    if ("text" in value) return String(value.text);
  }
  return null;
}

const isoOf = (d: Date) => d.toISOString().slice(0, 10);

/** The cell as text: numbers without decimals or exponent (a PRODA ID), dates as YYYY-MM-DD, spaces tidied. */
function textOf(raw: Raw): string {
  if (raw === null) return "";
  if (raw instanceof Date) return isoOf(raw);
  if (typeof raw === "boolean") return raw ? "Yes" : "No";
  if (typeof raw === "number") return Number.isInteger(raw) ? raw.toFixed(0) : String(raw);
  return raw.replace(/\s+/g, " ").trim();
}

function validDate(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return isoOf(date);
}

/** A date from an Excel date, an Excel serial number, "31/12/2026" (day first, as in Australia) or "2026-12-31". */
function dateOf(raw: Raw): string | null {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : isoOf(raw);
  if (typeof raw === "number") return raw > 20000 && raw < 80000 ? isoOf(new Date(Math.round((raw - 25569) * 86400000))) : null;
  const t = textOf(raw);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) return validDate(+iso[1], +iso[2], +iso[3]);
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(t);
  if (dmy) return validDate(dmy[3].length === 2 ? 2000 + +dmy[3] : +dmy[3], +dmy[2], +dmy[1]);
  return null;
}

type Converted = { value?: unknown; error?: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** One cell turned into what the form of the service expects for that question. */
function fieldInput(field: FieldDef, raw: Raw): Converted {
  const t = textOf(raw);
  if (raw === null || t === "") return {};
  switch (field.type) {
    case "date": {
      const d = dateOf(raw);
      return d ? { value: d } : { error: "is not a date (write it as 31/12/2026)" };
    }
    case "yes_no": {
      const v = norm(t);
      if (["yes", "y", "true", "1"].includes(v)) return { value: "yes" };
      if (["no", "n", "false", "0"].includes(v)) return { value: "no" };
      return { error: "has to be Yes or No" };
    }
    case "choice": {
      const hit = (field.options ?? []).find((o) => norm(o.label) === norm(t) || o.key === t);
      return hit ? { value: hit.key } : { error: `has to be one of: ${(field.options ?? []).map((o) => o.label).join(", ")}` };
    }
    case "choices": {
      const keys: string[] = [];
      for (const part of t.split(/[,;/]+/).map((p) => p.trim()).filter(Boolean)) {
        const hit = (field.options ?? []).find((o) => norm(o.label) === norm(part) || o.key === part.toLowerCase());
        if (!hit) return { error: `"${part}" is not one of: ${(field.options ?? []).map((o) => o.label).join(", ")}` };
        keys.push(hit.key);
      }
      return { value: keys };
    }
    case "number": {
      const n = typeof raw === "number" ? raw : Number(t.replace(",", "."));
      return Number.isFinite(n) ? { value: n } : { error: "has to be a number" };
    }
    default:
      return { value: t };
  }
}

export type Sheet = {
  /** Per recognised column: its index in the sheet. */
  used: { column: ImportColumn; index: number }[];
  /** The rows (line = line of the sheet) with the cell of each recognised column. */
  rows: { line: number; cells: Map<string, Raw> }[];
  ignored: string[];
  notes: string[];
};

/** Reads the first sheet. The header row is the first of the first 6 with at least 3 headers we know. */
export async function readSheet(file: ArrayBuffer, columns: ImportColumn[]): Promise<Sheet | { error: string }> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(Buffer.from(file) as unknown as ExcelJS.Buffer);
  } catch {
    return { error: "This file can't be read. Upload an Excel file (.xlsx)." };
  }
  const sheet = workbook.worksheets[0];
  if (!sheet) return { error: "The file has no sheets." };

  let headerLine = 0;
  let used: Sheet["used"] = [];
  let ignored: string[] = [];
  let wwc = false;
  for (let line = 1; line <= Math.min(6, sheet.rowCount) && !headerLine; line++) {
    const found: Sheet["used"] = [];
    const unknown: string[] = [];
    const seen = new Set<string>();
    let wwcHere = false;
    sheet.getRow(line).eachCell({ includeEmpty: false }, (cell, index) => {
      const header = textOf(rawOf(cell.value));
      if (!header) return;
      const column = columnOfHeader(header, columns);
      if (column && !seen.has(column.key)) {
        seen.add(column.key);
        found.push({ column, index });
      } else if (isWwcHeader(header)) wwcHere = true;
      else unknown.push(header);
    });
    if (found.length >= 3) {
      headerLine = line;
      used = found;
      ignored = unknown;
      wwc = wwcHere;
    }
  }
  if (!headerLine) {
    return { error: "The first row has to be the headers (First name, Surname, Email…). Download the empty template to see them." };
  }
  const missing = columns.filter((c) => c.required && !used.some((u) => u.column.key === c.key));
  if (missing.length) return { error: `The file has no column for: ${missing.map((c) => c.header).join(", ")}.` };

  const rows: Sheet["rows"] = [];
  for (let line = headerLine + 1; line <= sheet.rowCount; line++) {
    const row = sheet.getRow(line);
    const cells = new Map<string, Raw>();
    let any = false;
    for (const { column, index } of used) {
      const raw = rawOf(row.getCell(index).value);
      cells.set(column.key, raw);
      if (raw !== null && textOf(raw) !== "") any = true;
    }
    if (any) rows.push({ line, cells });
  }
  if (rows.length === 0) return { error: "The file has no people under the headers." };
  if (rows.length > IMPORT_MAX_ROWS) return { error: `Too many people in one file (${rows.length}). The most is ${IMPORT_MAX_ROWS}: split it.` };

  const notes: string[] = [];
  if (wwc) notes.push("Some column about the WWC was not recognised. Use \"WWC number\" and \"WWC expiry date\".");
  return { used, rows, ignored, notes };
}

/** The people of the service (not archived), to find a coordinator or an educator by email, and the emails taken. */
export type Directory = Map<string, { id: string; name: string; roles: string[] }>;

export async function directoryOf(serviceId: string): Promise<Directory> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_users")
    .select("id, email, full_name, user_roles(role_code)")
    .eq("service_id", serviceId)
    .neq("status", "archived");
  if (error) throw new Error(`Could not read the team: ${error.message}`);
  const map: Directory = new Map();
  for (const p of data as unknown as { id: string; email: string; full_name: string; user_roles: { role_code: string }[] }[]) {
    map.set(p.email.toLowerCase(), { id: p.id, name: p.full_name, roles: p.user_roles.map((r) => r.role_code) });
  }
  return map;
}

/** The same form with nothing required: a missing answer is not a reason to leave a person out (it is asked later). */
export const relaxed = (content: FormContent): FormContent => ({
  ...content,
  sections: content.sections.map((s) => ({ ...s, fields: s.fields.map((f) => ({ ...f, required: false })) })),
});

const emailsOf = (t: string) =>
  t
    .split(/[,;\n]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/** "Hocking WA 6065" -> suburb, state, postcode. */
export const ADDRESS_LINE2 = /^(.+?)[\s,]+(ACT|NSW|NT|QLD|SA|TAS|VIC|WA)[\s,]+(\d{4})$/i;

/**
 * One row of the sheet: what it says, and what is wrong or left out. `taken` = emails already in the service; `seen` =
 * emails of the rows above (a repeated email in the file).
 */
export function checkRow(
  line: number,
  cells: Map<string, Raw>,
  columns: ImportColumn[],
  roleCode: string,
  content: FormContent,
  serviceId: string,
  dir: Directory,
  seen: Set<string>,
): PreviewRow {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cell = (key: string) => cells.get(key) ?? null;
  const text = (key: string) => textOf(cell(key));

  const firstName = text("first_name");
  const surname = text("surname");
  const email = text("email").toLowerCase();
  if (!firstName) errors.push("Enter the first name.");
  if (!surname) errors.push("Enter the surname.");
  if (!email) errors.push("Enter the email.");
  else if (!EMAIL_PATTERN.test(email)) errors.push("The email is not valid.");
  else if (dir.has(email)) errors.push("There is already a person with this email.");
  else if (seen.has(email)) errors.push("This email is repeated in the file.");
  if (EMAIL_PATTERN.test(email)) seen.add(email);

  let phone = text("mobile");
  if (phone && !/^[0-9+()\-\s]{3,30}$/.test(phone)) {
    warnings.push("The mobile is not a valid phone number: left out.");
    phone = "";
  }

  // The answers of the professional details form.
  const input: Record<string, unknown> = {};
  for (const column of columns) {
    if (!column.field || !cells.has(column.key)) continue;
    const converted = fieldInput(column.field, cell(column.key));
    if (converted.error) errors.push(`"${column.header}" ${converted.error}.`);
    else if (converted.value !== undefined) input[column.field.key] = converted.value;
  }
  const form = relaxed(content);
  let answers: Record<string, unknown> = {};
  if (errors.length === 0 || Object.keys(input).length) {
    const checked = checkAnswers(form, input, { roles: [roleCode] }, serviceId);
    if (!checked.ok) errors.push(checked.error);
    else {
      const shown = visibleKeys(form, checked.answers, { roles: [roleCode] });
      answers = Object.fromEntries(Object.entries(checked.answers).filter(([k]) => shown.has(k) && inForm(content, k))) as Record<
        string,
        AnswerValue
      >;
    }
  }

  // The WWC: number and expiry date, for Documents.
  let wwc: ImportRow["wwc"] = null;
  const wwcNumber = text("wwc_number");
  const wwcRaw = cell("wwc_expiry");
  const wwcText = textOf(wwcRaw);
  const wwcDate = wwcText ? dateOf(wwcRaw) : null;
  if (wwcText && !wwcDate) errors.push('"WWC expiry date" is not a date (write it as 31/12/2026).');
  if (wwcNumber || wwcDate) {
    wwc = { number: wwcNumber.slice(0, 60), expiresOn: wwcDate };
    if (!wwcNumber) warnings.push("The WWC has no number.");
    if (!wwcDate && wwcNumber) warnings.push("The WWC has no expiry date.");
  }

  // The home of an educator.
  let address: ImportRow["address"] = null;
  const line1 = text("address1");
  const line2 = text("address2");
  if (line1 || line2) {
    if (roleCode !== "EDUCATOR") warnings.push("The address is only for educators: left out.");
    else if (answers.relief_only === "yes") warnings.push("A relief educator has no home: the address is left out.");
    else if (!line1 || !ADDRESS_LINE2.test(line2)) {
      warnings.push("The address needs the street in line 1 and suburb, state and postcode in line 2 (Hocking WA 6065): left out. Add it in My Home.");
    } else address = { line1, line2 };
  }

  // Who works with whom: people already in The Team, found by email.
  const coordinators = emailsOf(text("coordinator"));
  const assistantOf = emailsOf(text("assistant_of"));
  for (const e of coordinators) {
    if (!dir.get(e)?.roles.includes("COORDINATOR")) warnings.push(`"${e}" is not a Coordinator of The Team: that link is left out.`);
  }
  for (const e of assistantOf) {
    if (!dir.get(e)?.roles.includes("EDUCATOR")) warnings.push(`"${e}" is not an Educator of The Team: that link is left out.`);
  }

  return {
    row: { line, firstName, surname, email, phone, answers, address, coordinators, assistantOf, wwc },
    errors,
    warnings,
  };
}

const inForm = (content: FormContent, key: string) => content.sections.some((s) => s.fields.some((f) => f.key === key));

export function previewOf(
  sheet: Sheet,
  columns: ImportColumn[],
  roleCode: string,
  content: FormContent,
  serviceId: string,
  dir: Directory,
  documentTypes: { id: string; name: string }[],
): Preview {
  const seen = new Set<string>();
  const rows = sheet.rows.map((r) => checkRow(r.line, r.cells, columns, roleCode, content, serviceId, dir, seen));
  const hasWwc = rows.some((r) => r.row.wwc);
  return {
    rows,
    wwcTypes: hasWwc ? documentTypes.map((t) => ({ value: t.id, label: t.name, guess: /wwc|working with children/i.test(t.name) })) : null,
    ignored: sheet.ignored,
    notes: sheet.notes,
  };
}
