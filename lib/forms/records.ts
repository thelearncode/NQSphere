import "server-only";
import type { CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { teamAccess } from "@/lib/team/links";
import type { TeamAccess } from "@/lib/team/types";
import { effectiveForm, fileLinks, storedAnswers, type EffectiveForm } from "@/lib/forms/read";
import { readContent } from "@/lib/forms/content";
import type { ApprovalTexts, ApprovalView } from "@/lib/forms/approval-lines";
import { recordName } from "@/lib/forms/answers";
import { formKind } from "@/lib/forms/kinds";
import type { Answers, FieldOption, FormContent, FormContext } from "@/lib/forms/types";

// The records that keep answers of a form: one line per kind. Each master keeps its own table (its own security, its
// own module): the engine only needs to know the table, its id column, and who the record is about.
// A master joins the engine with: its kind (lib/forms/kinds.ts), a line here, and its table (SQL, in the chat).
//
// Two shapes (docs/base-animals.md, 05/12/2026):
//   - one record per person (team_member, home): the id of the record is the id of the person.
//   - a list per educator (animals; later transport, other adults, digital devices...): each record has its own id and
//     an owner column (educator_id). Who sees and changes it comes from its owner, with the same rule as everything of
//     a person (public.team_record_access). The table has archived_at; a record is deleted only once archived.

/** access: what the person logged in may do with it (null = not theirs to see). */
type Subject = {
  serviceId: string;
  ctx: FormContext;
  access: TeamAccess;
  ownerId: string;
};

/** A kind whose records are a list per educator. */
export type ListShape = {
  /** The column with the person the record belongs to. */
  ownerColumn: string;
  /** The roles that can have these records. Missing = only educators. Digital Devices: assistants too (Irene, 05/12/2026). */
  owners?: string[];
  /**
   * Each record is approved by the coordinators of its owner or the Service Admin (lib/approvals; Irene, 05/12/2026,
   * docs/base-digital-devices.md). The table has the approval columns, and a database function sends or approves it.
   */
  approval?: { kind: string; submitFn: string; texts: ApprovalTexts };
  /** Archiving asks why (the reason is kept: "Replaced", "Lost or stolen"...). The table has archived_reason. */
  archiveReasons?: { key: string; label: string }[];
  /** The system question that names a record in the list and in its window (e.g. "name"). */
  nameKey: string;
  /** With a last name, the name is both (Other Adults: first and last name). */
  lastNameKey?: string;
  /** Shown after the name where a record is picked from another list: "Toyota Kluger (ABC-123)" (Transport). */
  detailKey?: string;
  /** A system date of birth: the list shows the age (Other Adults). */
  ageKey?: string;
  /**
   * Who only sees the educator's records ("view" in public.team_record_access: SERVICE.ALL_DATA without managing the
   * team) sees only a summary, never the whole record (Irene, 05/12/2026, docs/base-other-adults.md, answer 3; her
   * assistant and her reliefs see nothing: docs/base-the-team.md, 05/12/2026): the table does not let them read it
   * and a database function gives the summary: id, these answers, archived_at, updated_at and the age.
   */
  summary?: { fn: string; keys: string[] };
  /** The system question with its photos: the first one shows in the list. */
  photoKey?: string;
  /** Only educators with a home of their own (not a relief: Irene, 04/12/2026). */
  homeOnly: boolean;
  /** How to count them: ["animal", "animals"]. */
  noun: [string, string];
};

type RecordKind = {
  table: string;
  idColumn: string;
  /** The column with the answers, when it is not "answers" (the Growth Plan keeps two forms in one row: self_assessment). */
  answersColumn?: string;
  /** The column with the copy of the form the record was made with: that copy is the design, not the service's today
   *  (Growth Plan: changing the form later does not touch a plan already started). */
  formColumn?: string;
  /** The row exists before its form is first filled in (a plan is started, then its form saved): saving updates it. */
  existing?: boolean;
  /**
   * The record is written by two people, each one a part (closing review: Irene, 08/12/2026): which sections the person
   * logged in writes. isOwner = the record is about them. Missing = whoever changes the record writes all of it.
   */
  part?: (sectionKey: string, isOwner: boolean) => boolean;
  /** The service of the record, what decides its sections (roles) and who may see or change it. null = not found. */
  subject: (recordId: string) => Promise<Subject | null>;
  list?: ListShape;
};

/** Why the authorisation of a device ended (docs/base-digital-devices.md, point 10). */
export const DEVICE_ENDED = [
  { key: "lost_or_stolen", label: "Lost or stolen" },
  { key: "replaced", label: "Replaced" },
  { key: "sold_or_given_away", label: "Sold or given away" },
  { key: "no_longer_used", label: "No longer used for the service" },
  { key: "other", label: "Other" },
];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A person of the team, read with RLS: their service, the codes of their roles, and what the person logged in may do
 * with their records (public.team_record_access). The same rule for every record of a person (Irene, 04/12/2026: "sí,
 * la misma"): she changes hers; her coordinators (team_links) change hers too; who manages the team changes all of
 * them. The whole service with SERVICE.ALL_DATA only sees them. Her assistants and reliefs see nothing (Irene,
 * 05/12/2026: "la asistenta no verá datos de la educadora"; the same for the relief).
 */
async function person(userId: string): Promise<Subject | null> {
  if (!UUID.test(userId)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_users")
    .select("service_id, user_roles(role_code)")
    .eq("id", userId)
    .maybeSingle();
  if (!data?.service_id) return null;
  const roles = (data.user_roles as { role_code: string }[]).map((r) => r.role_code);
  return {
    serviceId: data.service_id,
    ctx: { roles },
    access: await teamAccess(userId),
    ownerId: userId,
  };
}

/** A record of a list: its owner, read with RLS (null if it does not exist or can't be seen). */
function listRecord(table: string, ownerColumn: string) {
  return async (recordId: string): Promise<Subject | null> => {
    if (!UUID.test(recordId)) return null;
    const supabase = await createClient();
    const { data } = await supabase.from(table).select(ownerColumn).eq("id", recordId).maybeSingle();
    const owner = (data as Record<string, unknown> | null)?.[ownerColumn];
    if (typeof owner !== "string") return null;
    const s = await person(owner);
    return s && { ...s, ctx: {} };
  };
}

/**
 * A child or an adult of the children (docs/base-ninos-padres.md): their form is seen and changed by the rule of the
 * database (public.child_access, public.contact_access). Only "edit" and "view" open the form: an assistant, a relief or
 * a parent do not see it (Irene, 05/12/2026).
 */
function byAccessFn(table: string, fn: "child_access" | "contact_access", param: "p_child" | "p_contact") {
  return async (recordId: string): Promise<Subject | null> => {
    if (!UUID.test(recordId)) return null;
    const supabase = await createClient();
    const [row, access] = await Promise.all([
      supabase.from(table).select("service_id").eq("id", recordId).maybeSingle(),
      supabase.rpc(fn, { [param]: recordId }),
    ]);
    if (!row.data?.service_id || access.error) return null;
    const a = access.data === "edit" || access.data === "view" ? access.data : null;
    return {
      serviceId: row.data.service_id as string,
      ctx: {},
      access: a,
      ownerId: recordId,
    };
  };
}

const RECORD_KINDS: Record<string, RecordKind> = {
  // The Child Registration Form, one per child (Master Data -> Children).
  child: {
    table: "child_forms",
    idColumn: "child_id",
    subject: byAccessFn("children", "child_access", "p_child"),
  },
  // The Parent Registration Form, one per adult (Master Data -> Parents).
  contact: { table: "contact_forms", idColumn: "contact_id", subject: byAccessFn("contacts", "contact_access", "p_contact") },
  // The professional details of a person of The Team.
  team_member: { table: "team_profiles", idColumn: "user_id", subject: person },
  // The home of an educator (My Home).
  home: {
    table: "homes",
    idColumn: "educator_id",
    subject: async (id) => {
      const s = await person(id);
      return s && { ...s, ctx: {} };
    },
  },
  // The self-assessment of a Growth Plan (People -> Growth Plan; docs/base-growth-plan.md): one row of growth_plans per
  // plan, who sees and changes it comes from its educator (the same rule as everything of a person).
  growth_self: {
    table: "growth_plans",
    idColumn: "id",
    answersColumn: "self_assessment",
    formColumn: "self_form",
    existing: true,
    subject: listRecord("growth_plans", "educator_id"),
  },
  // The closing review of a Growth Plan: the same row of growth_plans, in its own columns (closing_review, closing_form).
  growth_closing: {
    table: "growth_plans",
    idColumn: "id",
    answersColumn: "closing_review",
    formColumn: "closing_form",
    existing: true,
    // The educator writes everything but the section "coordinator"; whoever else changes the plan writes only that one.
    part: (sectionKey, isOwner) => (sectionKey === "coordinator") !== isOwner,
    subject: listRecord("growth_plans", "educator_id"),
  },
  // The animals at the home of an educator (Master Data -> Animals; docs/base-animals.md).
  animals: {
    table: "animals",
    idColumn: "id",
    subject: listRecord("animals", "educator_id"),
    list: { ownerColumn: "educator_id", nameKey: "name", photoKey: "photos", homeOnly: true, noun: ["animal", "animals"] },
  },
  // The devices supplied or authorised by the service, of an educator or an assistant (Master Data -> Digital Devices;
  // docs/base-digital-devices.md). Each one is approved; archiving says why (WA law from 01/11/2026).
  digital_devices: {
    table: "digital_devices",
    idColumn: "id",
    subject: listRecord("digital_devices", "person_id"),
    list: {
      ownerColumn: "person_id",
      nameKey: "name",
      homeOnly: false,
      noun: ["device", "devices"],
      owners: ["EDUCATOR", "ASSISTANT"],
      approval: {
        kind: "digital_device",
        submitFn: "submit_digital_device",
        texts: {
          conditions: true,
          waitingNote: "Don't use it for photos or videos of the children until it's approved.",
          // Reviewed once a year with the Digital devices risk assessment: it does not expire (Decidido, 05/12/2026).
          review: "With the Digital devices risk assessment",
        },
      },
      archiveReasons: DEVICE_ENDED,
    },
  },
  // The people who live at the home of an educator or are there regularly (Master Data -> Other Adults;
  // docs/base-other-adults.md, Irene, 05/12/2026). Each new person and every change is approved by her coordinators or
  // the Service Admin (Approvals, as Digital Devices). Who only sees them gets a summary; her assistant and her reliefs
  // see nothing.
  other_adults: {
    table: "other_adults",
    idColumn: "id",
    subject: listRecord("other_adults", "educator_id"),
    list: {
      ownerColumn: "educator_id",
      nameKey: "first_name",
      lastNameKey: "last_name",
      ageKey: "date_of_birth",
      homeOnly: true,
      noun: ["person", "people"],
      approval: {
        kind: "other_adult",
        submitFn: "submit_other_adult",
        texts: { conditions: false },
      },
      summary: {
        fn: "other_adults_summary",
        keys: ["first_name", "last_name", "relationship", "at_home", "wwc_expiry"],
      },
    },
  },
  // Transport of an educator, a relief too (docs/base-transport.md, Irene, 05/12/2026): her vehicles and her car seats,
  // two lists on one screen. Nobody reviews them (answer 6): only the dates that expire warn.
  vehicles: {
    table: "vehicles",
    idColumn: "id",
    subject: listRecord("vehicles", "educator_id"),
    list: {
      ownerColumn: "educator_id",
      nameKey: "make_model",
      detailKey: "registration_number",
      homeOnly: false,
      noun: ["vehicle", "vehicles"],
    },
  },
  car_seats: {
    table: "car_seats",
    idColumn: "id",
    subject: listRecord("car_seats", "educator_id"),
    list: { ownerColumn: "educator_id", nameKey: "brand_model", photoKey: "photos", homeOnly: false, noun: ["car seat", "car seats"] },
  },
};

/**
 * The options of the linked questions of a design (FormKind.system[].linked): the active records of that kind of the
 * same owner, "name (detail)" (Car seat -> "Used in": her active vehicles). A copy: the design read is not changed. An
 * archived vehicle is no longer offered, and drops out of what a car seat shows (docs/base-transport.md, point 5).
 */
export async function fillLinked(kindKey: string, content: FormContent, ownerId: string): Promise<FormContent> {
  const kind = formKind(kindKey);
  const links = kind?.system.filter((s) => s.linked) ?? [];
  if (links.length === 0) return content;
  const supabase = await createClient();
  const optionsOf = new Map<string, FieldOption[]>();
  for (const s of links) {
    const rk = recordKind(s.linked!);
    if (!rk?.list) continue;
    const shape = rk.list;
    const { data, error } = await supabase
      .from(rk.table)
      .select("id, answers")
      .eq(shape.ownerColumn, ownerId)
      .is("archived_at", null)
      .order("created_at");
    if (error) throw new Error(`Could not read the ${shape.noun[1]}: ${error.message}`);
    optionsOf.set(
      s.key,
      (data ?? []).map((r) => {
        const answers = storedAnswers(r.answers);
        const name = recordName(answers, shape.nameKey, shape.lastNameKey) || `(no name)`;
        const detail = shape.detailKey ? answers[shape.detailKey] : undefined;
        return {
          key: r.id as string,
          label: typeof detail === "string" && detail ? `${name} (${detail})` : name,
        };
      }),
    );
  }
  return {
    ...content,
    sections: content.sections.map((sec) => ({
      ...sec,
      fields: sec.fields.map((f) => (optionsOf.has(f.key) ? { ...f, options: optionsOf.get(f.key) } : f)),
    })),
  };
}

/** The answers to save, without picks of a linked question that are no longer offered (an archived vehicle). */
export function keepLinkedPicks(content: FormContent, kindKey: string, raw: unknown): unknown {
  const kind = formKind(kindKey);
  if (!kind || typeof raw !== "object" || raw === null) return raw;
  const out = { ...(raw as Record<string, unknown>) };
  for (const s of kind.system.filter((x) => x.linked)) {
    const field = content.sections.flatMap((sec) => sec.fields).find((f) => f.key === s.key);
    const picked = out[s.key];
    if (!field || !Array.isArray(picked)) continue;
    const offered = new Set((field.options ?? []).map((o) => o.key));
    out[s.key] = picked.filter((k) => typeof k === "string" && offered.has(k));
  }
  return out;
}

/** The column with the answers of a kind of record. */
export const answersColumn = (rk: RecordKind) => rk.answersColumn ?? "answers";

/** The design of a record: the copy it was made with (rk.formColumn), if it has one; else the one of the service. */
export function withStoredForm(
  rk: RecordKind,
  read: EffectiveForm,
  row: Record<string, unknown> | null,
): EffectiveForm {
  const stored = rk.formColumn ? row?.[rk.formColumn] : null;
  return stored ? { ...read, content: readContent(read.kind, stored) } : read;
}

/** The design with only the sections the person writes: what is checked and saved (RecordKind.part). */
export function writtenBy(rk: RecordKind, content: FormContent, isOwner: boolean): FormContent {
  return rk.part ? { ...content, sections: content.sections.filter((s) => rk.part!(s.key, isOwner)) } : content;
}

export function recordKind(kindKey: string): RecordKind | undefined {
  return RECORD_KINDS[kindKey];
}

/** Is she a relief educator (no home of her own)? From her professional details (Irene, 04/12/2026). */
export async function isRelief(personId: string): Promise<boolean> {
  return (await readAnswersOf("team_member", [personId])).get(personId)?.relief_only === "yes";
}

/**
 * The owner of a new record of a list: an educator of the service of the person logged in (and, for the records of a
 * home, not a relief). null = she can't have these records, or the person logged in can't see her.
 */
export async function listOwner(kindKey: string, ownerId: string, me: CurrentUser): Promise<Subject | null> {
  const rk = recordKind(kindKey);
  if (!rk?.list || !me.service) return null;
  const s = await person(ownerId);
  const owners = rk.list.owners ?? ["EDUCATOR"];
  if (!s || s.serviceId !== me.service.id || !s.access || !owners.some((r) => s.ctx.roles?.includes(r))) return null;
  if (rk.list.homeOnly && (await isRelief(ownerId))) return null;
  return { ...s, ctx: {} };
}

export type RecordView = {
  form: EffectiveForm;
  serviceId: string;
  ctx: FormContext;
  answers: Answers;
  /** path -> link to see the file (1 hour). */
  links: Record<string, string>;
  canEdit: boolean;
  /** With two people writing it (RecordKind.part): the sections the person logged in writes. */
  editSections?: string[];
  /** The record has been saved at least once. */
  exists: boolean;
  updatedAt: string | null;
};

/**
 * A record and its form, for a person of the same service. null = not found or not theirs to see. Irene (platform)
 * never reads answers: they are data of the service.
 */
export async function readRecord(kindKey: string, recordId: string, me: CurrentUser): Promise<RecordView | null> {
  const rk = recordKind(kindKey);
  if (!rk || !me.service) return null;
  const subject = await rk.subject(recordId);
  if (!subject || subject.serviceId !== me.service.id || !subject.access) return null;
  const supabase = await createClient();
  const [read, row] = await Promise.all([
    effectiveForm(kindKey, subject.serviceId),
    supabase
      .from(rk.table)
      .select([answersColumn(rk), "updated_at", rk.formColumn].filter(Boolean).join(", "))
      .eq(rk.idColumn, recordId)
      .maybeSingle(),
  ]);
  if (row.error) throw new Error(`Could not read the record: ${row.error.message}`);
  const data = row.data as unknown as Record<string, unknown> | null;
  const answers = storedAnswers(data?.[answersColumn(rk)]);
  const form = withStoredForm(rk, read, data);
  return {
    form,
    serviceId: subject.serviceId,
    ctx: subject.ctx,
    answers,
    links: await fileLinks(form.content, answers),
    canEdit: subject.access === "edit",
    editSections: rk.part ? writtenBy(rk, form.content, me.id === subject.ownerId).sections.map((s) => s.key) : undefined,
    exists: Boolean(row.data),
    updatedAt: typeof data?.updated_at === "string" ? data.updated_at : null,
  };
}

/** Where the approval of a record stands (lists with approval). */
export type ItemApproval = ApprovalView;

export type ListItem = {
  id: string;
  answers: Answers;
  archived: boolean;
  updatedAt: string;
  archivedAt: string | null;
  archivedReason: string | null;
  archivedBy: string | null;
  approval: ItemApproval | null;
  /** Only in a summary: the age the database worked out (the date of birth is not given). */
  age?: number | null;
};

export type ListView = {
  form: EffectiveForm;
  shape: ListShape;
  serviceId: string;
  ctx: FormContext;
  items: ListItem[];
  /** path -> link to see a file or photo of any of them (1 hour). */
  links: Record<string, string>;
  canEdit: boolean;
  /** She can have new ones (an educator; with a home, for the records of a home). */
  canAdd: boolean;
  /** Lists with approval: saving approves at once (her coordinator or the Service Admin, not herself). */
  canApprove: boolean;
  /** She only sees a summary (ListShape.summary): these answers, nothing opens. */
  summaryKeys?: string[];
  ownerId: string;
};

const APPROVAL_COLUMNS =
  "approval_status, approval_request_id, sent_at, decided_by_name, decided_at, decision_comment, approved_by_name, approved_at, conditions, approved_answers";

type Row = {
  id: string;
  answers: unknown;
  archived_at: string | null;
  updated_at: string;
  archived_reason?: string | null;
  archived_by_name?: string | null;
  approval_status?: ItemApproval["status"];
  approval_request_id?: string | null;
  sent_at?: string | null;
  decided_by_name?: string | null;
  decided_at?: string | null;
  decision_comment?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  conditions?: string | null;
  approved_answers?: unknown;
};

/**
 * The records of a list of one educator (her animals...), archived ones too, with their form and links. null = she is
 * not of this service or the person logged in can't see her.
 */
export async function readList(kindKey: string, ownerId: string, me: CurrentUser): Promise<ListView | null> {
  const rk = recordKind(kindKey);
  if (!rk?.list || !me.service) return null;
  const s = await person(ownerId);
  if (!s || s.serviceId !== me.service.id || !s.access) return null;
  if (s.access === "view" && rk.list.summary) return readSummary(kindKey, rk.list, s);
  const supabase = await createClient();
  const [read, rows, owner] = await Promise.all([
    effectiveForm(kindKey, s.serviceId),
    supabase
      .from(rk.table)
      .select(
        ["id, answers, archived_at, updated_at, created_at", rk.list.archiveReasons ? "archived_reason, archived_by_name" : "", rk.list.approval ? APPROVAL_COLUMNS : ""]
          .filter(Boolean)
          .join(", "),
      )
      .eq(rk.list.ownerColumn, ownerId)
      .order("created_at"),
    listOwner(kindKey, ownerId, me),
  ]);
  if (rows.error) throw new Error(`Could not read the list: ${rows.error.message}`);
  const form = {
    ...read,
    content: await fillLinked(kindKey, read.content, ownerId),
  };
  const items = (rows.data as unknown as Row[]).map((r): ListItem => ({
    id: r.id,
    answers: storedAnswers(r.answers),
    archived: r.archived_at !== null,
    updatedAt: r.updated_at,
    archivedAt: r.archived_at,
    archivedReason: r.archived_reason ?? null,
    archivedBy: r.archived_by_name ?? null,
    approval: rk.list?.approval
      ? {
          status: r.approval_status ?? null,
          requestId: r.approval_request_id ?? null,
          sentAt: r.sent_at ?? null,
          decidedBy: r.decided_by_name ?? null,
          decidedAt: r.decided_at ?? null,
          comment: r.decision_comment ?? null,
          approvedBy: r.approved_by_name ?? null,
          approvedAt: r.approved_at ?? null,
          conditions: r.conditions ?? null,
          approvedAnswers: r.approved_answers ? storedAnswers(r.approved_answers) : null,
        }
      : null,
  }));
  const canEdit = s.access === "edit";
  return {
    form,
    shape: rk.list,
    serviceId: s.serviceId,
    ctx: {},
    items,
    links: await fileLinks(
      form.content,
      items.map((i) => i.answers),
    ),
    canEdit,
    canAdd: canEdit && owner !== null,
    // The same rule as the database (submit_digital_device): who may change it and is not her.
    canApprove: Boolean(rk.list.approval) && canEdit && ownerId !== me.id,
    ownerId,
  };
}

/** The summary of a list for who only sees her records (ListShape.summary): read by its database function. */
async function readSummary(kindKey: string, shape: ListShape, s: Subject): Promise<ListView> {
  const summary = shape.summary!;
  const supabase = await createClient();
  const [form, rows] = await Promise.all([
    effectiveForm(kindKey, s.serviceId),
    supabase.rpc(summary.fn, { p_educator: s.ownerId }),
  ]);
  if (rows.error) throw new Error(`Could not read the list: ${rows.error.message}`);
  type SummaryRow = { id: string; answers: unknown; archived_at: string | null; updated_at: string; age: number | null };
  const items = ((rows.data ?? []) as SummaryRow[]).map(
    (r): ListItem => ({
      id: r.id,
      answers: storedAnswers(r.answers),
      archived: r.archived_at !== null,
      updatedAt: r.updated_at,
      archivedAt: r.archived_at,
      archivedReason: null,
      archivedBy: null,
      approval: null,
      age: r.age,
    }),
  );
  return {
    form,
    shape,
    serviceId: s.serviceId,
    ctx: {},
    items,
    links: {},
    canEdit: false,
    canAdd: false,
    canApprove: false,
    ownerId: s.ownerId,
    summaryKeys: summary.keys,
  };
}

/** How many records of a list an educator has (her file, "Her records"). RLS leaves out what can't be seen. */
export async function countList(kindKey: string, ownerId: string): Promise<{ active: number; archived: number }> {
  const rk = recordKind(kindKey);
  if (!rk?.list || !UUID.test(ownerId)) return { active: 0, archived: 0 };
  const supabase = await createClient();
  const { data, error } = await supabase.from(rk.table).select("archived_at").eq(rk.list.ownerColumn, ownerId);
  if (error) throw new Error(`Could not count the records: ${error.message}`);
  const rows = data as unknown as { archived_at: string | null }[];
  const archived = rows.filter((r) => r.archived_at !== null).length;
  return { active: rows.length - archived, archived };
}

/** Only the answers of some records (lists): record id -> answers. RLS leaves out what the person can't read. */
export async function readAnswersOf(kindKey: string, recordIds: string[]): Promise<Map<string, Answers>> {
  const rk = recordKind(kindKey);
  if (!rk || recordIds.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase.from(rk.table).select(`${rk.idColumn}, answers`).in(rk.idColumn, recordIds);
  if (error) throw new Error(`Could not read the records: ${error.message}`);
  return new Map(
    (data as unknown as Record<string, unknown>[]).map((r) => [String(r[rk.idColumn]), storedAnswers(r.answers)]),
  );
}
