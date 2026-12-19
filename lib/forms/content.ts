import { formKind, systemAsField, systemField, type FormKind } from "@/lib/forms/kinds";
import { AGE_CONDITIONS } from "@/lib/forms/dates";
import {
  FIELD_TYPES,
  canBeCondition,
  hasOptions,
  QUALITY_AREAS,
  type FieldDef,
  type FieldOption,
  type FieldType,
  type FormContent,
  type PlanSettings,
  type PlanSigner,
  type SectionDef,
  type SectionLook,
  type TableColumn,
  type TableDef,
} from "@/lib/forms/types";
import { MAX_TABLE_COLUMNS, MAX_TABLE_ROWS } from "@/lib/forms/table";

// The rules of a design. Two ways to use them, the same rules:
//   - checkDesign: what the designer sends to be saved. Any problem = an error to show; nothing is fixed silently.
//   - readContent: what comes from the database. Never breaks a screen: what is wrong is dropped, and a system question
//     that is missing comes back (a design changed outside the app can't take away what the app needs).

export const KEY_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;
const ROLE_PATTERN = /^[A-Z][A-Z0-9_]*$/;
export const LIMITS = {
  sections: 20,
  fields: 150,
  fieldsPerSection: 60,
  title: 80,
  label: 200,
  infoText: 1000,
  help: 300,
  options: 50,
  optionLabel: 80,
  roles: 10,
} as const;

type Result = { content: FormContent; problems: string[] };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function normalise(kind: FormKind, raw: unknown, publishedTypes: Map<string, FieldType>): Result {
  const problems: string[] = [];
  const sectionsIn = isRecord(raw) && Array.isArray(raw.sections) ? raw.sections : [];
  if (sectionsIn.length === 0) problems.push("The form needs at least one section.");
  if (sectionsIn.length > LIMITS.sections) problems.push(`A form has at most ${LIMITS.sections} sections.`);

  const sectionKeys = new Set<string>();
  const fieldKeys = new Set<string>();
  const sections: SectionDef[] = [];
  let total = 0;

  for (const s of sectionsIn.slice(0, LIMITS.sections)) {
    if (!isRecord(s)) continue;
    const key = str(s.key);
    const title = str(s.title);
    if (!KEY_PATTERN.test(key) || sectionKeys.has(key)) {
      problems.push("A section has a wrong or repeated key.");
      continue;
    }
    sectionKeys.add(key);
    if (!title) problems.push("Every section needs a title.");
    if (title.length > LIMITS.title) problems.push(`Section "${title.slice(0, 30)}...": the title is too long.`);

    let roles: string[] | undefined;
    if (Array.isArray(s.roles) && s.roles.length > 0) {
      if (!kind.sectionsByRole) problems.push(`Section "${title}": this form can't be limited to roles.`);
      else roles = [...new Set(s.roles.map(str).filter((r) => ROLE_PATTERN.test(r)))].slice(0, LIMITS.roles);
    }

    const fieldsIn = Array.isArray(s.fields) ? s.fields : [];
    if (fieldsIn.length > LIMITS.fieldsPerSection) problems.push(`Section "${title}" has too many questions.`);
    const fields: FieldDef[] = [];
    for (const f of fieldsIn.slice(0, LIMITS.fieldsPerSection)) {
      const field = normaliseField(kind, f, fieldKeys, publishedTypes, problems);
      if (field) fields.push(field);
    }
    total += fields.length;
    const look = kind.board ? normaliseLook(kind, key, title, s.look, problems) : undefined;
    const moment = kind.moments ? (kind.moments.find((m) => m.key === str(s.moment)) ?? kind.moments[0]).key : undefined;
    // Plans of the child: who fills the part (the staff by default; the parent only where the design says so).
    const who = kind.plan && s.who === "parent" ? ("parent" as const) : undefined;
    sections.push({
      key,
      title: title.slice(0, LIMITS.title),
      ...(who ? { who } : {}),
      ...(roles?.length ? { roles } : {}),
      ...(look ? { look } : {}),
      ...(moment ? { moment } : {}),
      fields,
    });
  }

  // A board (Daily Routine): the sections the app needs are there; at least one button is used.
  if (kind.board) {
    for (const def of kind.board.locked) {
      if (sections.some((s) => s.key === def.key)) continue;
      problems.push(`"${def.title}" can't be removed: the app needs it.`);
      const seeded = kind.seed.sections.find((s) => s.key === def.key);
      if (seeded) sections.push(JSON.parse(JSON.stringify(seeded)) as SectionDef);
    }
    if (!sections.some((s) => s.look && !s.look.off && s.look.how !== "check")) {
      problems.push("Use at least one section.");
    }
    for (const s of sections) {
      if (s.look?.how === "child" && !s.fields.some((f) => f.type === "choice")) {
        problems.push(`"${s.title}": one row per child needs a "One choice" question (each child gets their own answer).`);
      }
    }
  }
  if (total > LIMITS.fields) problems.push(`A form has at most ${LIMITS.fields} questions.`);

  // Fixed sections (Weekly Menu): exactly these, in this order, each with its types of question.
  if (kind.fixedSections) {
    const byKey = new Map(sections.map((s) => [s.key, s]));
    if (sections.some((s) => !kind.fixedSections?.some((f) => f.key === s.key))) {
      problems.push("This form has fixed sections: no other section can be added.");
    }
    const fixed: SectionDef[] = [];
    for (const def of kind.fixedSections) {
      const s = byKey.get(def.key);
      if (!s) problems.push(`"${def.title}" can't be removed: the app needs it.`);
      const fields = (s?.fields ?? []).filter((f) => {
        if (def.fieldTypes.includes(f.type)) return true;
        problems.push(`"${f.label}": this type of question can't go in "${s?.title || def.title}".`);
        return false;
      });
      if (def.plain) {
        for (const f of fields) {
          delete f.showIf;
          delete f.inList;
        }
      }
      fixed.push({ key: def.key, title: s?.title || def.title, fields });
    }
    sections.splice(0, sections.length, ...fixed);
  }

  // A kind with moments (Medication): a system question is asked in its moment, never in another one.
  const home = (moment: string | undefined) => {
    let found = sections.find((s) => !moment || s.moment === moment);
    if (!found) {
      found = moment
        ? { key: `main_${moment}`, title: kind.moments?.find((m) => m.key === moment)?.label ?? "Details", moment, fields: [] }
        : { key: "main", title: "Details", fields: [] };
      sections.push(found);
    }
    return found;
  };
  for (const s of kind.system) {
    if (!s.moment) continue;
    for (const sec of sections) {
      const at = sec.fields.findIndex((f) => f.key === s.key);
      if (at < 0 || sec.moment === s.moment) continue;
      problems.push(`"${s.label}" has to stay where it is asked: the app needs it there.`);
      home(s.moment).fields.push(...sec.fields.splice(at, 1));
    }
  }

  // Every system question is there, with its type.
  for (const s of kind.system) {
    if (fieldKeys.has(s.key)) continue;
    problems.push(`"${s.label}" can't be removed: the app needs it.`);
    home(s.moment).fields.push({ ...systemAsField(s), ...(s.showIf ? { showIf: s.showIf } : {}) });
    fieldKeys.add(s.key);
  }

  // "Show only if" points to a question that exists, can be a condition, and has that answer.
  const all = new Map(sections.flatMap((sec) => sec.fields).map((f) => [f.key, f]));
  for (const sec of sections) {
    for (const f of sec.fields) {
      if (!f.showIf) continue;
      const target = all.get(f.showIf.field);
      const valid =
        target &&
        target.key !== f.key &&
        canBeCondition(target.type) &&
        (target.type === "yes_no"
          ? f.showIf.equals === "yes" || f.showIf.equals === "no"
          : target.type === "date"
            ? AGE_CONDITIONS.some((o) => o.key === f.showIf?.equals)
            : (target.options ?? []).some((o) => o.key === f.showIf?.equals));
      if (!valid) {
        problems.push(`"${f.label}": the "Show only if" question or answer is not valid.`);
        delete f.showIf;
      }
    }
  }
  const plan = kind.plan ? normalisePlan(kind, isRecord(raw) ? raw.plan : undefined, problems) : undefined;
  return { content: { v: 1, sections, ...(plan ? { plan } : {}) }, problems };
}

/** The look of a section on a board: known icon and colour, a way the section may use, the minutes of the checks. */
function normaliseLook(kind: FormKind, key: string, title: string, raw: unknown, problems: string[]): SectionLook {
  const board = kind.board!;
  const r = isRecord(raw) ? raw : {};
  const locked = board.locked.find((l) => l.key === key);
  const icon = board.icons.includes(str(r.icon)) ? str(r.icon) : board.icons[0];
  const colour = board.colours.includes(str(r.colour)) ? str(r.colour) : board.colours[0];
  let how = str(r.how);
  if (locked) {
    if (how && how !== locked.how) problems.push(`"${title}": the app needs it to work as it does; that can't change.`);
    how = locked.how;
  } else {
    const way = board.ways.find((w) => w.key === how);
    if (!way || way.lockedOnly) {
      if (how) problems.push(`"${title}": choose how entries are added.`);
      how = board.ways.find((w) => !w.lockedOnly)?.key ?? "";
    }
  }
  const look: SectionLook = { icon, colour, how };
  const short = str(r.short);
  if (short) look.short = short.slice(0, 24);
  if (how === board.every.way) {
    const n = typeof r.every === "number" ? r.every : Number(r.every);
    if (Number.isInteger(n) && n >= board.every.min && n <= board.every.max) look.every = n;
    else {
      if (r.every !== undefined) problems.push(`"${title}": checks every ${board.every.min} to ${board.every.max} minutes.`);
      look.every = board.every.base;
    }
  }
  if (r.off === true) look.off = true;
  return look;
}

const COLUMN_TYPES: readonly TableColumn["type"][] = ["short_text", "long_text", "choice", "date", "phone", "email", "risk", "radio"];

/** The design of a table question: its columns (each with its type), its starting rows and its settings. */
function normaliseTable(label: string, raw: unknown, problems: string[]): TableDef | null {
  if (!isRecord(raw) || !Array.isArray(raw.columns) || raw.columns.length === 0) {
    problems.push(`"${label}": a table needs at least one column.`);
    return null;
  }
  if (raw.columns.length > MAX_TABLE_COLUMNS) problems.push(`"${label}": at most ${MAX_TABLE_COLUMNS} columns.`);
  const keys = new Set<string>();
  const columns: TableColumn[] = [];
  for (const c of raw.columns.slice(0, MAX_TABLE_COLUMNS)) {
    if (!isRecord(c)) continue;
    const key = str(c.key);
    const colLabel = str(c.label);
    const type = str(c.type) as TableColumn["type"];
    if (!KEY_PATTERN.test(key) || keys.has(key)) {
      problems.push(`"${label}": a column has a wrong or repeated key.`);
      continue;
    }
    if (!COLUMN_TYPES.includes(type)) {
      problems.push(`"${label}": the type of the column "${colLabel || key}" is not valid.`);
      continue;
    }
    if (!colLabel) problems.push(`"${label}": every column needs its name.`);
    keys.add(key);
    const column: TableColumn = { key, label: colLabel.slice(0, 60), type };
    if (type === "choice") {
      const options: FieldOption[] = [];
      const seen = new Set<string>();
      for (const o of (Array.isArray(c.options) ? c.options : []).slice(0, LIMITS.options)) {
        if (!isRecord(o)) continue;
        const ok = str(o.key);
        if (!KEY_PATTERN.test(ok) || seen.has(ok)) continue;
        seen.add(ok);
        options.push({ key: ok, label: str(o.label).slice(0, LIMITS.optionLabel) || ok });
      }
      if (options.length === 0) problems.push(`"${label}": the column "${colLabel}" needs answers to choose from.`);
      column.options = options;
    }
    const width = typeof c.width === "number" ? Math.round(c.width) : 0;
    if (width >= 1 && width <= 10) column.width = width;
    columns.push(column);
  }
  if (columns.length === 0) return null;
  const table: TableDef = { columns };
  const rows: Record<string, string>[] = [];
  for (const r of (Array.isArray(raw.rows) ? raw.rows : []).slice(0, MAX_TABLE_ROWS)) {
    if (!isRecord(r)) continue;
    const row: Record<string, string> = {};
    for (const col of columns) {
      const v = str(r[col.key]);
      if (v) row[col.key] = v.slice(0, 5000);
    }
    if (Object.keys(row).length) rows.push(row);
  }
  if (rows.length) table.rows = rows;
  if (raw.edit === false) table.edit = false;
  const suggest = str(raw.suggest);
  if (suggest && columns.some((c) => c.key === suggest && (c.type === "long_text" || c.type === "short_text"))) table.suggest = suggest;
  if (raw.startWith === "parents" || raw.startWith === "emergency_contacts" || raw.startWith === "can_collect" || raw.startWith === "must_not_collect") {
    table.startWith = raw.startWith;
  }
  return table;
}

const SIGNERS: readonly PlanSigner[] = ["parent", "educator", "service"];

/** Who does what in a plan of the child: always the three signers, in an order; the months of the review; the quick guide title. */
function normalisePlan(kind: FormKind, raw: unknown, problems: string[]): PlanSettings {
  const base = kind.plan!.defaults;
  const r = isRecord(raw) ? raw : {};
  const given = (Array.isArray(r.signers) ? r.signers : []).map(str).filter((s): s is PlanSigner => SIGNERS.includes(s as PlanSigner));
  const signers = [...new Set(given)];
  // Who writes signs first (Parent Requirements): each record has its own order, of two or three signers.
  const byAuthor = Boolean(kind.plan!.byAuthor);
  const complete = byAuthor ? signers.length >= 2 : signers.length === SIGNERS.length;
  if (!byAuthor && isRecord(raw) && (!complete || given.length !== signers.length)) {
    problems.push("The signatures need the parent, the educator and the service, once each.");
  }
  const months = typeof r.reviewMonths === "number" ? r.reviewMonths : Number(r.reviewMonths);
  const reviewMonths = Number.isInteger(months) && months >= 1 && months <= 60 ? months : base.reviewMonths;
  if (isRecord(raw) && reviewMonths !== months) problems.push("The plan is checked every 1 to 60 months.");
  return {
    signers: complete ? signers : [...base.signers],
    reviewMonths,
    quickTitle: str(r.quickTitle).slice(0, 60) || base.quickTitle,
    ...(byAuthor ? { serviceSigns: r.serviceSigns === true } : {}),
    // Set by the Plan rules when a plan starts, never by the designer: it only stays if it is already in the plan.
    ...(r.approval === true && !byAuthor ? { approval: true } : {}),
  };
}

function normaliseField(
  kind: FormKind,
  f: unknown,
  keys: Set<string>,
  publishedTypes: Map<string, FieldType>,
  problems: string[],
): FieldDef | null {
  if (!isRecord(f)) return null;
  const key = str(f.key);
  const label = str(f.label);
  const typeIn = str(f.type) as FieldType;
  if (!KEY_PATTERN.test(key) || keys.has(key)) {
    problems.push("A question has a wrong or repeated key.");
    return null;
  }
  if (!FIELD_TYPES.includes(typeIn)) {
    problems.push(`"${label || key}": the type is not valid.`);
    return null;
  }
  const sys = systemField(kind, key);
  let type = typeIn;
  if (sys && type !== sys.type) {
    problems.push(`"${label}": the app needs this question as it is; its type can't change.`);
    type = sys.type;
  }
  const before = publishedTypes.get(key);
  if (before && before !== type) {
    problems.push(`"${label}" is already in use: its type can't change. Add a new question instead.`);
    type = before;
  }
  keys.add(key);

  const max = type === "info" ? LIMITS.infoText : LIMITS.label;
  if (!label) problems.push("Every question needs its text.");
  if (label.length > max) problems.push(`"${label.slice(0, 30)}...": the text is too long.`);
  const help = str(f.help);
  if (help.length > LIMITS.help) problems.push(`"${label}": the help text is too long.`);

  const field: FieldDef = { key, label: label.slice(0, max), type };
  if (help && type !== "info") field.help = help.slice(0, LIMITS.help);
  if (type !== "info" && (f.required === true || sys?.alwaysRequired)) field.required = true;
  const fixed = sys?.fixedOptions ? (sys.options ?? []) : null;
  if (type !== "info" && f.inList === true) field.inList = true;

  // A linked question (Car seat -> "Used in"): its answers are her records, filled when the list is read.
  if (hasOptions(type) && sys?.linked) field.options = [];
  else if (hasOptions(type)) {
    const optionsIn = Array.isArray(f.options) ? f.options : [];
    const optionKeys = new Set<string>();
    const options: FieldOption[] = [];
    for (const o of optionsIn.slice(0, LIMITS.options)) {
      if (!isRecord(o)) continue;
      const ok = str(o.key);
      const ol = str(o.label);
      if (!KEY_PATTERN.test(ok) || optionKeys.has(ok)) {
        problems.push(`"${label}": an answer has a wrong or repeated key.`);
        continue;
      }
      if (!ol) problems.push(`"${label}": every answer needs its text.`);
      optionKeys.add(ok);
      const icon = str(o.icon);
      options.push({ key: ok, label: ol.slice(0, LIMITS.optionLabel), ...(icon && kind.board?.icons.includes(icon) ? { icon } : {}) });
    }
    if (fixed && (options.length !== fixed.length || fixed.some((o) => !optionKeys.has(o.key)))) {
      problems.push(`"${label}": its answers can be renamed, not added or removed.`);
      const renamed = new Map(options.map((o) => [o.key, o.label]));
      options.splice(0, options.length, ...fixed.map((o) => ({ key: o.key, label: renamed.get(o.key) || o.label })));
    }
    if (options.length === 0) problems.push(`"${label}": add at least one answer to choose from.`);
    if (optionsIn.length > LIMITS.options) problems.push(`"${label}": at most ${LIMITS.options} answers.`);
    field.options = options;
  }

  // Growth Plan (docs/base-growth-plan.md): the area of a rating, "offer a goal", and "In my plan" for a text question.
  if (type === "rating") {
    const qa = str(f.qa);
    if (qa) {
      if (QUALITY_AREAS.some((a) => a.key === qa)) field.qa = qa;
      else problems.push(`"${label}": the quality area is not valid.`);
    }
    if (f.offerGoal === true) field.offerGoal = true;
  }
  if ((type === "short_text" || type === "long_text") && f.inPlan === true) field.inPlan = true;

  // Plans of the child: a table of rows with typed columns, and the "Quick guide" mark.
  if (type === "table") {
    if (!kind.plan) problems.push(`"${label}": this form can't have a table.`);
    const table = normaliseTable(label, f.table ?? sys?.table, problems);
    if (table) field.table = table;
    else if (sys?.table) field.table = sys.table;
  }
  // A table can be in the quick guide too (Court Order: who can and who must not collect).
  if (kind.plan && type !== "info" && f.quick === true) field.quick = true;

  // "Does it expire?": only a date; on the date, or a time after it (1 to 600 months, 1 to 50 years).
  if (type === "date" && isRecord(f.expires)) {
    const after = isRecord(f.expires.after) ? f.expires.after : null;
    if (!after) field.expires = {};
    else {
      const unit = after.unit === "years" ? "years" : after.unit === "months" ? "months" : null;
      const n = typeof after.n === "number" ? after.n : Number(after.n);
      if (!unit || !Number.isInteger(n) || n < 1 || n > (unit === "years" ? 50 : 600)) {
        problems.push(`"${label}": write how long it lasts (a whole number of months or years).`);
      } else field.expires = { after: { n, unit } };
    }
  }

  if (isRecord(f.showIf)) {
    const target = str(f.showIf.field);
    const equals = str(f.showIf.equals);
    if (target && equals) field.showIf = { field: target, equals };
  }
  if (sys?.showIf) {
    if (field.showIf?.field !== sys.showIf.field || field.showIf.equals !== sys.showIf.equals) {
      problems.push(`"${label}": the app needs its "Show only if" as it is.`);
      field.showIf = { ...sys.showIf };
    }
  }
  return field;
}

/** The type of each question of a published design: those types are fixed from then on. */
export function typesOf(content: FormContent | null): Map<string, FieldType> {
  return new Map((content?.sections ?? []).flatMap((s) => s.fields).map((f) => [f.key, f.type]));
}

/** A design to save: the rules of the kind, and the types already published can't change. */
export function checkDesign(
  kindKey: string,
  raw: unknown,
  published: FormContent | null,
): { ok: true; content: FormContent } | { ok: false; error: string } {
  const kind = formKind(kindKey);
  if (!kind) return { ok: false, error: "This kind of form does not exist." };
  const { content, problems } = normalise(kind, raw, typesOf(published));
  if (problems.length > 0) return { ok: false, error: [...new Set(problems)].slice(0, 5).join(" ") };
  return { ok: true, content };
}

/** A design read from the database: never throws; what is wrong is left out. */
export function readContent(kind: FormKind, raw: unknown): FormContent {
  return normalise(kind, raw, new Map()).content;
}
