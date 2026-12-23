import "server-only";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { isMissing, UUID } from "@/lib/care-plans/read";
import { careOf, needsOf } from "@/lib/children/read";
import { openRows } from "@/lib/children/types";
import { signPaths } from "@/lib/files/sign";
import { answerText } from "@/lib/forms/answers";
import { addMonths } from "@/lib/forms/dates";
import { storedAnswers } from "@/lib/forms/read";
import type { Answers } from "@/lib/forms/types";
import { KID_KEYS, type KidKey, type RaDoc, type RaSignature, type RaStatus, type SignRole, type TypeKey } from "@/lib/risk/types";
import { createClient } from "@/lib/supabase/server";
import { peopleForLinks, teamAccess } from "@/lib/team/links";
import { todayIn } from "@/lib/time-zones";

// Reading the risk assessments with the session of the person (RLS): the database decides whose assessments she sees
// (public.team_record_access of the educator: her own, her coordinators, who manages the team). Tables:
// risk_assessments, risk_assessment_signatures, risk_assessment_events.

export const RA_NOT_SET_UP = "Risk assessments are not set up yet: the database update is missing.";

export type Option = { value: string; label: string };

const failed = (error: { message: string }, what: string) => new Error(`Could not read ${what}: ${error.message}`);

/** The educators the person acts for as coordinator: hers, or all of them for who manages the team. Never herself. */
export async function readCoordinated(me: CurrentUser): Promise<Option[]> {
  if (!me.service) return [];
  const manages = hasAuth(me, AUTH.MASTER_DATA_THE_TEAM_MANAGE);
  if (!manages && !me.roleCodes.includes("COORDINATOR")) return [];
  const { educators } = await peopleForLinks(me.service.id);
  const others = educators.filter((e) => e.value !== me.id);
  if (manages) return others;
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_links").select("educator_id").eq("kind", "coordinator").eq("member_id", me.id);
  if (error) throw failed(error, "who you coordinate");
  const mine = new Set((data as { educator_id: string }[]).map((r) => r.educator_id));
  return others.filter((e) => mine.has(e.value));
}

/** For whom the person may start an assessment: herself (an educator) and the educators she coordinates. */
export function startPeople(me: CurrentUser, coordinated: Option[]): Option[] {
  const self = me.roleCodes.includes("EDUCATOR") ? [{ value: me.id, label: me.profile?.fullName ?? "Me" }] : [];
  return [...self, ...coordinated];
}

export async function readStartPeople(me: CurrentUser): Promise<Option[]> {
  return startPeople(me, await readCoordinated(me));
}

export type RaSummary = {
  id: string;
  title: string;
  typeKey: TypeKey;
  templateName: string | null;
  educatorId: string;
  educatorName: string;
  status: RaStatus;
  startsOn: string;
  expiresOn: string | null;
  signed: SignRole[];
  /** How much of it is the educator's own, as last saved; null for one started empty. */
  personalised: number | null;
  /** Of an excursion: when they go. */
  schedule: string;
  date: string;
};

type SummaryRow = {
  id: string;
  title: string;
  type_key: TypeKey;
  template_name: string | null;
  educator_id: string;
  educator_name: string | null;
  status: RaStatus;
  starts_on: string;
  expires_on: string | null;
};

const SUMMARY = "id, title, type_key, template_name, educator_id, educator_name, status, starts_on, expires_on";
const LIST = `${SUMMARY}, personalised, schedule:data->answers->>schedule, date:data->answers->>date`;

/** Every assessment the person may see; null before the database update. */
export async function readRiskList(): Promise<RaSummary[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("risk_assessments").select(LIST).order("updated_at", { ascending: false });
  if (error) {
    if (isMissing(error)) return null;
    throw failed(error, "the risk assessments");
  }
  const rows = data as unknown as (SummaryRow & { personalised: number | null; schedule: string | null; date: string | null })[];
  const signed = new Map<string, SignRole[]>();
  if (rows.length) {
    const { data: signatures, error: signError } = await supabase
      .from("risk_assessment_signatures")
      .select("assessment_id, role")
      .in("assessment_id", rows.map((r) => r.id));
    if (signError) throw failed(signError, "the signatures");
    for (const s of signatures as { assessment_id: string; role: SignRole }[]) signed.set(s.assessment_id, [...(signed.get(s.assessment_id) ?? []), s.role]);
  }
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    typeKey: r.type_key,
    templateName: r.template_name,
    educatorId: r.educator_id,
    educatorName: r.educator_name ?? "Unknown",
    status: r.status,
    startsOn: r.starts_on,
    expiresOn: r.expires_on,
    signed: signed.get(r.id) ?? [],
    personalised: r.personalised,
    schedule: r.schedule ?? "",
    date: r.date ?? "",
  }));
}

export type RaVehicle = { id: string; label: string; registration: string; registrationExpires: string; insuranceExpires: string };
export type RaSeat = { id: string; label: string; type: string; standard: string; expires: string; fitted: string; vehicleIds: string[] };
export type KidLine = { name: string; what: string };

/** What the app already knows of an educator, brought into her assessments (never copied by hand). */
export type EducatorData = {
  address: string;
  vehicles: RaVehicle[];
  seats: RaSeat[];
  animals: { name: string; type: string; vaccinated: string }[];
  devices: { id: string; name: string; type: string; model: string; serial: string }[];
  /** The children she cares for with something to watch, by kind. Shown on screen only, never kept in the assessment. */
  kids: Record<KidKey, KidLine[]>;
  /** The first names of all her children: no child is named in an assessment. */
  childNames: string[];
};

const SEAT_TYPES: Record<string, string> = {
  rearward_facing: "Rearward-facing",
  forward_facing_harness: "Forward-facing (harness)",
  convertible: "Convertible",
  booster: "Booster seat",
};

const DEVICE_TYPES: Record<string, string> = {
  phone: "Phone",
  tablet: "Tablet",
  computer: "Laptop or computer",
  camera: "Camera",
  watch: "Smart watch",
  storage: "Memory card, USB or hard drive",
  security_camera: "Security camera (CCTV or doorbell)",
  other: "Other",
};

const ANIMAL_TYPES: Record<string, string> = { dog: "Dog", cat: "Cat", bird: "Bird", reptile: "Reptile", fish: "Fish", small_mammal: "Small mammal", other: "Other" };

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const yesNo = (v: unknown) => (v === "yes" ? "Yes" : v === "no" ? "No" : "");

/** The records of a list of an educator that are not archived; empty before that menu has its table. */
async function recordsOf(table: string, ownerColumn: string, ownerId: string): Promise<{ id: string; answers: Answers }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).select("id, answers").eq(ownerColumn, ownerId).is("archived_at", null).order("created_at");
  if (error) {
    if (isMissing(error)) return [];
    throw failed(error, table.replace(/_/g, " "));
  }
  return (data as { id: string; answers: unknown }[]).map((r) => ({ id: r.id, answers: storedAnswers(r.answers) }));
}

const NEED_OF: Record<KidKey, string> = { medical: "medical_condition", support: "individual_support", requirement: "parent_requirements", court: "court_order" };
const PLAN_OF: Record<KidKey, string> = { medical: "medical_condition", support: "support", requirement: "parent_requirement", court: "court_order" };

async function kidsOf(me: CurrentUser, educatorId: string): Promise<Pick<EducatorData, "kids" | "childNames">> {
  const kids: EducatorData["kids"] = { medical: [], support: [], requirement: [], court: [] };
  const supabase = await createClient();
  const { data, error } = await supabase.from("children").select("id, first_name").is("archived_at", null).order("first_name");
  if (error) throw failed(error, "the children");
  const all = data as { id: string; first_name: string }[];
  const care = await careOf(all.map((c) => c.id));
  const today = todayIn(me.service?.timeZone ?? "Australia/Perth");
  const hers = all.filter((c) => openRows(care.get(c.id) ?? [], today).some((r) => r.educatorId === educatorId));
  if (!hers.length) return { kids, childNames: [] };
  const ids = hers.map((c) => c.id);
  const needs = await needsOf(ids);
  // What each one has, by the name of its plan. Before the database update there are no plans.
  const plans = await supabase.from("care_plans").select("child_id, kind, title").in("child_id", ids).neq("status", "archived");
  if (plans.error && !isMissing(plans.error)) throw failed(plans.error, "the plans of the children");
  const rows = (plans.data ?? []) as { child_id: string; kind: string; title: string }[];
  for (const key of KID_KEYS) {
    for (const child of hers) {
      const titles = rows.filter((p) => p.child_id === child.id && p.kind === PLAN_OF[key]).map((p) => p.title);
      const needed = (needs.get(child.id) ?? []).some((n) => n.need === NEED_OF[key]);
      if (titles.length || needed) kids[key].push({ name: child.first_name, what: titles.join(", ") });
    }
  }
  return { kids, childNames: hers.map((c) => c.first_name) };
}

export async function readEducatorData(me: CurrentUser, educatorId: string): Promise<EducatorData> {
  const supabase = await createClient();
  const [home, vehicles, seats, animals, devices, children] = await Promise.all([
    supabase.from("homes").select("answers").eq("educator_id", educatorId).maybeSingle(),
    recordsOf("vehicles", "educator_id", educatorId),
    recordsOf("car_seats", "educator_id", educatorId),
    recordsOf("animals", "educator_id", educatorId),
    recordsOf("digital_devices", "person_id", educatorId),
    kidsOf(me, educatorId),
  ]);
  if (home.error && !isMissing(home.error)) throw failed(home.error, "the home");
  return {
    address: answerText({ key: "address", label: "Address", type: "address" }, storedAnswers(home.data?.answers).address),
    vehicles: vehicles.map(({ id, answers }) => ({
      id,
      label: str(answers.make_model) || "Vehicle",
      registration: str(answers.registration_number),
      registrationExpires: str(answers.registration_expires),
      insuranceExpires: str(answers.insurance_expires),
    })),
    seats: seats.map(({ id, answers }) => ({
      id,
      label: str(answers.brand_model) || "Car seat",
      type: SEAT_TYPES[str(answers.seat_type)] ?? "",
      standard: yesNo(answers.meets_standard),
      // A seat lasts 10 years from its date of manufacture (docs/base-transport.md).
      expires: (str(answers.date_of_manufacture) && addMonths(str(answers.date_of_manufacture), 120)) || "",
      fitted: yesNo(answers.fitted_by_fitter),
      vehicleIds: Array.isArray(answers.used_in) ? (answers.used_in as string[]) : [],
    })),
    animals: animals.map(({ answers }) => ({
      name: str(answers.name) || "Animal",
      type: ANIMAL_TYPES[str(answers.animal_type)] ?? "",
      vaccinated: yesNo(answers.vaccinations),
    })),
    devices: devices.map(({ id, answers }) => ({
      id,
      name: str(answers.name) || "Device",
      type: DEVICE_TYPES[str(answers.device_type)] ?? "",
      model: str(answers.brand_model),
      serial: str(answers.serial),
    })),
    ...children,
  };
}

export type RaEvent = { text: string; byName: string; at: string };

export type RaFile = {
  id: string;
  title: string;
  typeKey: TypeKey;
  templateKey: string | null;
  templateName: string | null;
  educatorId: string;
  educatorName: string;
  status: RaStatus;
  version: number;
  startsOn: string;
  expiresOn: string | null;
  replacesId: string | null;
  doc: RaDoc;
  restraints: { byName: string; at: string } | null;
  signatures: RaSignature[];
  events: RaEvent[];
  links: Record<string, string>;
  educator: EducatorData;
  canEdit: boolean;
  /** May archive it or make a new copy, signed or not. */
  canChange: boolean;
  /** The signature the person may give now; null = none. */
  signAs: SignRole | null;
  /** The person is its educator (she confirms the restraints). */
  isEducator: boolean;
};

type FileRow = SummaryRow & {
  template_key: string | null;
  version: number;
  replaces_id: string | null;
  data: RaDoc;
  restraints: { by_name?: string; at?: string } | null;
};

/** One assessment; null if it does not exist or the person may not see it. */
export async function readRiskFile(me: CurrentUser, id: string): Promise<RaFile | null> {
  if (!me.service || !UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("risk_assessments")
    .select(`${SUMMARY}, template_key, version, replaces_id, data, restraints`)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (isMissing(error)) return null;
    throw failed(error, "the risk assessment");
  }
  if (!data) return null;
  const row = data as unknown as FileRow;

  const [signatures, events, access, educator] = await Promise.all([
    supabase.from("risk_assessment_signatures").select("role, name, signed_at, image, note").eq("assessment_id", id).order("signed_at"),
    supabase.from("risk_assessment_events").select("text, by_name, at").eq("assessment_id", id).order("at", { ascending: false }),
    teamAccess(row.educator_id),
    readEducatorData(me, row.educator_id),
  ]);
  if (signatures.error) throw failed(signatures.error, "the signatures");
  if (events.error) throw failed(events.error, "the history");

  const signed = (signatures.data as { role: SignRole; name: string; signed_at: string; image: string; note: string | null }[]).map((s) => ({
    role: s.role,
    name: s.name,
    signedAt: s.signed_at,
    image: s.image,
    note: s.note,
  }));
  const isEducator = row.educator_id === me.id;
  const mine: SignRole | null = isEducator ? (me.roleCodes.includes("EDUCATOR") ? "educator" : null) : access === "edit" ? "coordinator" : null;
  const files = [...(row.data.files?.map ?? []), ...(row.data.files?.photos ?? [])];

  return {
    id: row.id,
    title: row.title,
    typeKey: row.type_key,
    templateKey: row.template_key,
    templateName: row.template_name,
    educatorId: row.educator_id,
    educatorName: row.educator_name ?? "Unknown",
    status: row.status,
    version: row.version,
    startsOn: row.starts_on,
    expiresOn: row.expires_on,
    replacesId: row.replaces_id,
    doc: row.data,
    restraints: row.restraints?.at ? { byName: row.restraints.by_name ?? "", at: row.restraints.at } : null,
    signatures: signed,
    events: (events.data as { text: string; by_name: string | null; at: string }[]).map((e) => ({ text: e.text, byName: e.by_name ?? "", at: e.at })),
    links: await signPaths(`${me.service.id}/risk-assessments/`, files.map((f) => f.path)),
    educator,
    canEdit: access === "edit" && row.status === "draft",
    canChange: access === "edit",
    signAs: row.status === "draft" && mine && !signed.some((s) => s.role === mine) ? mine : null,
    isEducator,
  };
}
