import { highestRisk, type RiskLevel } from "@/lib/forms/risk-matrix";
import { cellText, rowsOf } from "@/lib/forms/table";
import type { Answers, FieldDef, FormContent, PlanSigner, SectionDef } from "@/lib/forms/types";
import { planKind, type PlanKindKey } from "@/lib/care-plans/kinds";

// The rules of the plans of the child (docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026). Pure: the screens,
// the server, To do and Calendar use the same ones.

export type PlanStatus = "draft" | "waiting" | "signed" | "archived";
/** What the lists show: the stored status, and "Renewal due" when a signed plan is due to be checked. */
export type PlanState = PlanStatus | "renewal";

export const STATE_LABELS: Record<PlanState, string> = {
  draft: "Draft",
  waiting: "Waiting for signatures",
  signed: "Signed",
  renewal: "Renewal due",
  archived: "Archived",
};
export const STATE_TONES: Record<PlanState, "neutral" | "accent" | "ok" | "warn" | "bad"> = {
  draft: "neutral",
  waiting: "warn",
  signed: "ok",
  renewal: "warn",
  archived: "neutral",
};

/** A signed plan is "Renewal due" this many days before its review day. */
export const RENEWAL_DAYS = 30;

const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function stateOf(status: PlanStatus, reviewOn: string | null, today: string): PlanState {
  if (status === "signed" && reviewOn && between(today, reviewOn) <= RENEWAL_DAYS) return "renewal";
  return status;
}

/** The day a plan is checked again: the months of the frame after it starts. */
export function reviewDayAfter(start: string, months: number): string {
  const d = new Date(`${start}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months);
  // 31 January + 1 month must not become March.
  if (d.getUTCDate() !== day) d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}

// ---- The parts (the five boxes)

/** open = the staff's turn, with_parent = the parent is filling it, done = finished. */
export type PartState = "open" | "with_parent" | "done";
/** `returned`: who filled it in and sent it back; the staff check it and mark it done. */
export type Parts = Record<string, { state: PartState; by?: string; at?: string; returned?: string }>;

export const PART_LABELS: Record<PartState, string> = { open: "To do", with_parent: "With the parent", done: "Done" };

export function partsOf(content: FormContent, parts: Parts) {
  return content.sections
    // The signatures part is not filled in: it is the signatures.
    .filter((s) => s.key !== SIGNATURES_SECTION)
    .map((s) => ({ section: s, state: parts[s.key]?.state ?? ("open" as PartState), by: parts[s.key]?.by, at: parts[s.key]?.at, returned: parts[s.key]?.returned }));
}

export const SIGNATURES_SECTION = "signatures";

/** The sections the staff may write now (not the ones with the parent). */
export function staffSections(content: FormContent, parts: Parts): string[] {
  return content.sections.filter((s) => s.key !== SIGNATURES_SECTION && parts[s.key]?.state !== "with_parent").map((s) => s.key);
}

export const allPartsDone = (content: FormContent, parts: Parts) =>
  partsOf(content, parts).every((p) => p.state === "done");

/** A part with the parent: only the questions the parent may answer open for them (the parent's own sections). */
export const isParentPart = (s: SectionDef) => s.who === "parent";

// ---- Quick guide (the red box on top of the plan, the cards, the child's file and the home page)

export function quickItems(content: FormContent, answers: Answers): { key: string; label: string; text: string }[] {
  const out: { key: string; label: string; text: string }[] = [];
  for (const section of content.sections) {
    for (const f of section.fields) {
      if (!f.quick) continue;
      const v = answers[f.key];
      const table = f.table;
      if (table) {
        // One line per row (who can and who must not collect).
        const lines = rowsOf(v).map((r) => table.columns.filter((c) => c.type !== "radio").map((c) => cellText(c, r)).filter(Boolean).join(" · ")).filter(Boolean);
        if (lines.length) out.push({ key: f.key, label: f.label, text: `\n${lines.join("\n")}` });
      } else if (typeof v === "string" && v.trim()) {
        const text = f.options?.find((o) => o.key === v)?.label ?? v.trim();
        out.push({ key: f.key, label: f.label, text });
      }
    }
  }
  return out;
}

/** The highest risk level of a plan (the "Level" of the list). */
export function planLevel(content: FormContent, answers: Answers): RiskLevel | null {
  const levels: unknown[] = [];
  for (const f of content.sections.flatMap((s) => s.fields)) {
    if (f.type !== "table" || !f.table) continue;
    const col = f.table.columns.find((c) => c.type === "risk");
    if (!col) continue;
    for (const r of rowsOf(answers[f.key])) levels.push(r[col.key]);
  }
  return highestRisk(levels);
}

/** The question of the frame that says the child takes medication (a system question). */
export const TAKES_MEDICATION = "takes_medication";

export const takesMedication = (answers: Answers) => answers[TAKES_MEDICATION] === "yes";

// ---- The life of the plan (the strip on top; docs/base-medical-condition.md, "Diagrama de vida del plan")

export type StepState = "done" | "now" | "wait";
export type LifeStep = { key: string; title: string; who: string; detail: string; state: StepState; medication?: boolean };

export type SignatureFact = { role: PlanSigner; name: string; at: string; revision: number };

export type MedicationFact = { id: string; medicine: string; signed: boolean; received: boolean };

const SIGNER_TITLE: Record<PlanSigner, string> = {
  parent: "Parent reads and signs",
  educator: "Educator signs",
  service: "Service signs",
};

export type LifeInput = {
  status: PlanStatus;
  revision: number;
  content: FormContent;
  parts: Parts;
  answers: Answers;
  signatures: SignatureFact[];
  /** The medication forms of the plan; null = not asked yet. */
  medication: MedicationFact[] | null;
  names: { parent: string; educator: string; service: string; creator: string };
  day: (iso: string) => string;
  /** One sheet (Parent Requirements): there are no parts to fill in, only the signatures. */
  oneSheet?: boolean;
  /** "asked" = the educator sent it to the coordinator and nobody decided yet (Plan rules; frame.plan.approval). */
  approval?: ApprovalState;
};

/** Where the approval of the coordinator is: null = not asked yet. */
export type ApprovalState = "asked" | null;

export function lifeSteps(i: LifeInput): LifeStep[] {
  const parts = i.oneSheet ? [] : partsOf(i.content, i.parts);
  const done = parts.filter((p) => p.state === "done").length;
  const prepared = done === parts.length;
  const signers = i.content.plan?.signers ?? ["parent", "educator", "service"];
  const signedBy = (role: PlanSigner) => i.signatures.find((s) => s.role === role && s.revision === i.revision);
  const steps: LifeStep[] = [];
  steps.push({
    key: "created",
    title: "Created and prepared",
    who: i.names.creator,
    detail: `${done} of ${parts.length} parts done`,
    state: prepared ? "done" : "now",
  });
  let nextFound = !prepared;
  // What the educator writes goes to the coordinator before the signatures; she approves and signs in one step, so when
  // she signs she is the first of the signers and her step is this one (Plan rules, docs/base-reglas-planes.md).
  const approves = i.content.plan?.approval === true && !i.oneSheet;
  if (approves) {
    const asked = i.approval === "asked";
    const state: StepState = i.status !== "draft" ? "done" : prepared ? "now" : "wait";
    if (state !== "done") nextFound = true;
    steps.push({
      key: "approval",
      title: signers[0] === "service" ? "Coordinator approves and signs" : "Coordinator approves",
      who: asked ? i.names.service : i.names.creator,
      detail: state === "done" ? "Approved" : asked ? "Waiting for the coordinator" : prepared ? "Send it for approval" : "After the plan is prepared",
      state,
    });
  }
  for (const role of approves && signers[0] === "service" ? signers.slice(1) : signers) {
    const sig = signedBy(role);
    const state: StepState = sig ? "done" : nextFound ? "wait" : "now";
    if (!sig) nextFound = true;
    steps.push({
      key: `sign_${role}`,
      title: SIGNER_TITLE[role],
      who: sig?.name ?? i.names[role],
      detail: sig ? i.day(sig.at) : state === "now" ? "Their turn" : "After the one before",
      state,
    });
  }
  // The two steps of medication only exist if the plan says the child takes medication.
  if (takesMedication(i.answers)) {
    const forms = i.medication ?? [];
    const allSigned = forms.length > 0 && forms.every((f) => f.signed);
    const allReceived = forms.length > 0 && forms.every((f) => f.received);
    steps.push({
      key: "med_signed",
      title: "Medication form signed",
      who: i.names.parent,
      detail: forms.length === 0 ? "No Medication form yet" : forms.map((f) => f.medicine).join(", "),
      state: allSigned ? "done" : "now",
      medication: true,
    });
    steps.push({
      key: "med_received",
      title: "Medicine received",
      who: i.names.educator,
      detail: allReceived ? "Received" : allSigned ? "Waiting for the medicine" : "After the form is signed",
      state: allReceived ? "done" : allSigned ? "now" : "wait",
      medication: true,
    });
  }
  const open = steps.filter((s) => s.state !== "done");
  steps.push({ key: "closed", title: "Closed", who: "", detail: "", state: open.length === 0 ? "done" : "wait" });
  return steps;
}

/** Steps still to do (the plan is "Not closed yet · N steps left"). */
export const stepsLeft = (steps: LifeStep[]) => steps.filter((s) => s.state !== "done" && s.key !== "closed").length;

/** "With": who has to do something now; "Missing": what is missing, short, for the list. */
export function whoHasIt(steps: LifeStep[], status: PlanStatus): { with: string; missing: string } {
  if (status === "archived") return { with: "—", missing: "—" };
  const now = steps.filter((s) => s.state === "now");
  const pending = steps.filter((s) => s.state !== "done" && s.key !== "closed");
  if (pending.length === 0) return { with: "—", missing: "—" };
  const signatures = pending.filter((s) => s.key.startsWith("sign_")).length;
  const parts: string[] = [];
  const created = steps.find((s) => s.key === "created");
  if (created && created.state !== "done") parts.push(created.detail.replace(/^(\d+) of (\d+) parts done$/, (_, a, b) => `${Number(b) - Number(a)} part${Number(b) - Number(a) === 1 ? "" : "s"}`));
  if (pending.some((s) => s.key === "approval")) parts.push("approval");
  if (signatures) parts.push(`${signatures} signature${signatures === 1 ? "" : "s"}`);
  for (const s of pending) if (s.medication) parts.push(s.key === "med_signed" ? "Medication form" : "Medicine received");
  return { with: now[0]?.who || "—", missing: parts.join(", ") || "—" };
}

/** A table question of the frame, by key. */
export function fieldOf(content: FormContent, key: string): FieldDef | undefined {
  return content.sections.flatMap((s) => s.fields).find((f) => f.key === key);
}

// ---- Who does what now (the cards, To do and "Needs you" use the same rules)

/** The role of a person in a plan, by their access to the child: the parent, the educator (view) or the service (edit). */
export function roleOfAccess(access: string): PlanSigner | null {
  if (access === "parent") return "parent";
  if (access === "view") return "educator";
  if (access === "edit") return "service";
  return null;
}

export type Pending = { key: string; text: string; urgent?: boolean };

/** What is waiting for this role in a plan (one line per thing, as To do shows it). */
export function pendingFor(
  role: PlanSigner,
  plan: {
    status: PlanStatus;
    state: PlanState;
    frame: FormContent;
    parts: Parts;
    steps: LifeStep[];
    reviewOn: string | null;
    kind?: PlanKindKey;
    /** Changes an educator suggested and nobody decided yet. */
    pendingSuggestions?: number;
    /** Parent Requirements: what it said before the last change (not signed by everybody yet). */
    changedFrom?: Answers | null;
    /** Parent Requirements: its renewal was already sent. */
    renewalId?: string | null;
    /** Court Order: another educator of the child signs it. */
    notMySignature?: boolean;
    /** The coordinator's approval was asked and nobody decided it yet. */
    approval?: ApprovalState;
  },
): Pending[] {
  const out: Pending[] = [];
  // One sheet (Parent Requirements): sign it, and renew it.
  if (plan.kind && planKind(plan.kind)?.acknowledgement) {
    if (plan.status === "archived") return out;
    if (plan.status === "waiting" && plan.steps.some((s) => s.key === `sign_${role}` && s.state === "now")) {
      out.push({ key: "sign", text: plan.changedFrom ? "Read the change and sign again" : "Read and sign the parent requirement" });
    }
    // The coordinator also sees what waits for somebody else, until it is signed (Irene, 19/12/2026).
    if (role === "service" && plan.status === "waiting") {
      const turn = plan.steps.find((s) => s.key.startsWith("sign_") && s.state === "now")?.key.slice("sign_".length);
      if (turn === "parent" || turn === "educator") out.push({ key: "waiting", text: `Waiting for the ${turn} to sign the parent requirement` });
    }
    if (role !== "parent" && plan.state === "renewal" && !plan.renewalId) out.push({ key: "renewal", text: "Renew the parent requirement", urgent: true });
    return out;
  }
  const rows = partsOf(plan.frame, plan.parts);
  const withParent = rows.filter((r) => r.state === "with_parent");
  const now = (key: string) => plan.steps.some((s) => s.key === key && s.state === "now");
  if (plan.status === "archived") return out;
  if (role === "parent") {
    if (plan.status === "draft" && withParent.length > 0) out.push({ key: "fill", text: `Fill in your part: ${withParent.map((r) => r.section.title).join(", ")}` });
    if (plan.status === "waiting" && now("sign_parent")) out.push({ key: "sign", text: "Read and sign the plan" });
    const med = plan.steps.find((x) => x.key === "med_signed" && x.state === "now");
    if (med) out.push({ key: "med_signed", text: med.detail === "No Medication form yet" ? "Fill in the Medication form" : "Sign the Medication form" });
    return out;
  }
  if (role === "service" && plan.pendingSuggestions) out.push({ key: "suggestion", text: "Decide a suggested change" });
  if (plan.status === "draft") {
    const open = rows.filter((r) => r.state === "open").length;
    const returned = rows.filter((r) => r.state === "open" && r.returned);
    const approves = plan.frame.plan?.approval === true;
    if (approves && plan.approval === "asked") {
      // The educator waits; the coordinator decides.
      if (role === "service") out.push({ key: "approve", text: plan.frame.plan?.signers[0] === "service" ? "Approve and sign the plan" : "Approve the plan", urgent: true });
    } else if (returned.length > 0) out.push({ key: "check", text: `Check what ${returned[0].returned} filled in` });
    else if (open > 0) out.push({ key: "prepare", text: `Finish ${open} part${open === 1 ? "" : "s"} of the plan` });
    else if (withParent.length === 0) {
      // What the educator writes goes to the coordinator first; the coordinator's draft does not.
      if (!approves) out.push({ key: "send", text: "Send the plan for signatures" });
      else if (role === "educator") out.push({ key: "send", text: "Send the plan for approval" });
    }
  }
  if (plan.status === "waiting" && now(`sign_${role}`) && !(role === "educator" && plan.notMySignature)) out.push({ key: "sign", text: role === "service" ? "Sign the plan as the service" : "Sign the plan" });
  if (role === "educator" && now("med_received")) out.push({ key: "med_received", text: "Receive the medicine" });
  if (role === "service" && now("med_signed")) out.push({ key: "med_signed", text: "The Medication form is not signed yet" });
  if (plan.state === "renewal" && plan.reviewOn) out.push({ key: "renewal", text: "Review the plan: it is due", urgent: true });
  return out;
}

// ---- What changed between two versions (shown to who signs again)

export function changesBetween(content: FormContent, before: Answers, after: Answers): string[] {
  const lines: string[] = [];
  for (const f of content.sections.filter((s) => s.key !== SIGNATURES_SECTION).flatMap((s) => s.fields)) {
    if (f.type === "table") {
      const a = rowsOf(before[f.key]);
      const b = rowsOf(after[f.key]);
      const was = new Map(a.map((r) => [r._id, JSON.stringify({ ...r, _id: "" })]));
      const added = b.filter((r) => !was.has(r._id)).length;
      const removed = a.filter((r) => !b.some((x) => x._id === r._id)).length;
      const changed = b.filter((r) => was.has(r._id) && was.get(r._id) !== JSON.stringify({ ...r, _id: "" })).length;
      const parts = [added && `${added} added`, changed && `${changed} changed`, removed && `${removed} removed`].filter(Boolean);
      if (parts.length) lines.push(`${f.label}: ${parts.join(", ")}`);
    } else if (JSON.stringify(before[f.key] ?? "") !== JSON.stringify(after[f.key] ?? "")) {
      lines.push(`${f.label}: changed`);
    }
  }
  return lines;
}
