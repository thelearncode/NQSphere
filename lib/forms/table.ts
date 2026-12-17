import { riskText, splitRisk } from "@/lib/forms/risk-matrix";
import type { FieldDef, TableColumn, TableDef, TableRow } from "@/lib/forms/types";

// The "table" question of the engine (docs/base-medical-condition.md, "La tabla en el motor"; Irene, 16/12/2026). Pure:
// the sheet, the paper and the server use the same rules.

export const MAX_TABLE_ROWS = 300;
export const MAX_TABLE_COLUMNS = 10;
const CELL = { short: 300, long: 5000 } as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+()\-\s]{3,30}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const ROW_ID = /^[A-Za-z0-9_-]{1,40}$/;

export const newRowId = () => crypto.randomUUID();

/** What {child}, {condition} and {service} become in a row that starts from a template. */
export type Placeholders = { child?: string; condition?: string; service?: string };

export function fillText(text: string, vars: Placeholders): string {
  return text
    .replaceAll("{child}", vars.child ?? "the child")
    .replaceAll("{condition}", vars.condition ?? "the condition")
    .replaceAll("{service}", vars.service ?? "the service");
}

/** The starting rows of a table, with their placeholders filled and an id each. */
export function startingRows(table: TableDef, vars: Placeholders, rows = table.rows ?? []): TableRow[] {
  return rows.map((r) => {
    const row: Record<string, string> = { _id: newRowId() };
    for (const c of table.columns) {
      const v = r[c.key];
      if (typeof v === "string" && v) row[c.key] = fillText(v, vars);
    }
    return row as TableRow;
  });
}

/** A row with nothing written in any column. */
export const rowIsEmpty = (table: TableDef, row: Record<string, unknown>) =>
  table.columns.every((c) => !(typeof row[c.key] === "string" && (row[c.key] as string).trim()));

/** The rows of an answer, as the sheet keeps them. */
export function rowsOf(value: unknown): TableRow[] {
  return Array.isArray(value) ? (value.filter((r) => typeof r === "object" && r !== null && !Array.isArray(r)) as TableRow[]) : [];
}

type Parsed = { value?: TableRow[]; error?: string };

function cell(column: TableColumn, raw: unknown): { value?: string; error?: string } {
  if (raw === undefined || raw === null || raw === "") return {};
  if (typeof raw !== "string") return { error: `"${column.label}" is not valid` };
  const text = raw.trim();
  if (!text) return {};
  switch (column.type) {
    case "short_text":
      return text.length > CELL.short ? { error: `"${column.label}" is too long` } : { value: text };
    case "long_text":
      return text.length > CELL.long ? { error: `"${column.label}" is too long` } : { value: text };
    case "phone":
      return PHONE.test(text) ? { value: text } : { error: `"${column.label}" is not a valid phone number` };
    case "email":
      return EMAIL.test(text) && text.length <= 200 ? { value: text.toLowerCase() } : { error: `"${column.label}" is not a valid email` };
    case "date":
      return DATE.test(text) && !Number.isNaN(Date.parse(text)) ? { value: text } : { error: `"${column.label}" is not a valid date` };
    case "choice":
      return (column.options ?? []).some((o) => o.key === text) ? { value: text } : { error: `"${column.label}": choose one of the answers` };
    case "risk":
      return splitRisk(text) ? { value: text } : { error: `"${column.label}": choose a level` };
    case "radio":
      return text === "yes" ? { value: text } : {};
  }
}

/** The rows the sheet sends, checked against the columns: unknown columns dropped, empty rows dropped, one id each. */
export function parseTable(field: FieldDef, raw: unknown): Parsed {
  const table = field.table;
  if (!table || !Array.isArray(raw)) return {};
  if (raw.length > MAX_TABLE_ROWS * 2) return { error: `at most ${MAX_TABLE_ROWS} rows` };
  const rows: TableRow[] = [];
  const seen = new Set<string>();
  let radio = false;
  for (const r of raw) {
    if (typeof r !== "object" || r === null || Array.isArray(r)) continue;
    const input = r as Record<string, unknown>;
    const row: Record<string, string> = {};
    for (const column of table.columns) {
      const { value, error } = cell(column, input[column.key]);
      if (error) return { error };
      if (value === undefined) continue;
      if (column.type === "radio") {
        if (radio) continue;
        radio = true;
      }
      row[column.key] = value;
    }
    if (Object.keys(row).length === 0) continue;
    let id = typeof input._id === "string" && ROW_ID.test(input._id) ? input._id : newRowId();
    if (seen.has(id)) id = newRowId();
    seen.add(id);
    rows.push({ _id: id, ...row } as TableRow);
  }
  if (rows.length > MAX_TABLE_ROWS) return { error: `at most ${MAX_TABLE_ROWS} rows` };
  return rows.length ? { value: rows } : {};
}

/** One cell as text (the paper, the lists, the comparison). */
export function cellText(column: TableColumn, row: Record<string, string | undefined>): string {
  const v = row[column.key];
  if (!v) return "";
  switch (column.type) {
    case "choice":
      return column.options?.find((o) => o.key === v)?.label ?? "";
    case "risk":
      return riskText(v);
    case "radio":
      return v === "yes" ? "Yes" : "";
    default:
      return v;
  }
}
