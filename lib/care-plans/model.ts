import { highestRisk, type RiskLevel } from "@/lib/forms/risk-matrix";
import { cellText, rowsOf } from "@/lib/forms/table";
import type { Answers, FieldDef, FormContent, PlanSigner } from "@/lib/forms/types";
import { planKind, type PlanKindKey } from "@/lib/care-plans/kinds";

// The rules of the plans of the child (docs/base-medical-condition.md, NQSphere; Irene, 16/12/2026). Pure: the screens,
// the server, To do and Calendar use the same ones.

export type PlanStatus = "draft" | "waiting" | "signed" | "archived";
/**
 * What the lists show: the stored status, "Renewal due" when a signed plan is due to be checked and "Expired" once that day
 * has passed (Irene, 23/12/2026: a signed plan stays in force while its copy is signed, unless its date has passed).
 */
export type PlanState = PlanStatus | "renewal" | "expired";

/** Due to be renewed: close to its date, or past it. */
export const isDue = (state: PlanState) => state === "renewal" || state === "expired";

export const STATE_LABELS: Record<PlanState, string> = {
  draft: "Draft",
  waiting: "Waiting for signatures",
  signed: "Signed",
  renewal: "Renewal due",
  expired: "Expired",
  archived: "Archived",
};
export const STATE_TONES: Record<PlanState, "neutral" | "accent" | "ok" | "warn" | "bad"> = {
  draft: "neutral",
  waiting: "warn",
  signed: "ok",
  renewal: "warn",
  expired: "bad",
  archived: "neutral",
};

/** A signed plan is "Renewal due" this many days before its review day. */
export const RENEWAL_DAYS = 30;

const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function stateOf(status: PlanStatus, reviewOn: string | null, today: string): PlanState {
  if (status === "signed" && reviewOn && between(today, reviewOn) <= RENEWAL_DAYS) return between(today, reviewOn) < 0 ? "expired" : "renewal";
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

export const SIGNATURES_SECTION = "signatures";

/** How the history of a plan starts when the parent returns it with a comment (the database function writes it). */
export const PARENT_RETURN = "Returned by the parent:";

/** How the history says what the parent changed before signing (the database function writes it). */
export const PARENT_CHANGE = "Changed by the parent:";

/**
 * What the parent may change while it is their turn to sign, in Medical Conditions and Support Plans: the general
 * information and the part about their child. The rest they read (Irene, 22/12/2026).
 */
/**
 * How Medical Conditions and Support Plans are laid out (Irene, 22/12/2026), in the plans already started too: "Comments"
 * ends the part about the child, and everything about medication (does the child take it, where it is kept and, on the
 * screen, its Medication forms) is a part of its own, before the communication plan.
 */
export const ABOUT_COMMENT: FieldDef = { key: "about_comment", label: "Comments", type: "long_text" };
export const MEDICATION_SECTION = "medication";
const MEDICATION_FIELDS = ["takes_medication", "medication_where", "on_medication", "medication_detail"];

/** The last part of every plan: its dates, all together (Irene, 22/12/2026). */
export const DATES_SECTION = "dates";
/** The day the plan is checked again: that answer is review_on (lists, Calendar and To do show one date only). */
export const RENEWAL_FIELD = "renew_on";

/** The dates that belong to a file, by their key: the doctor's plan, the report from a professional and the court order. */
const FILE_DATES: Record<string, string> = { action_plan_renew: "action_plan", report_due: "report", ends_on: "order_copy" };
/** Not every court order has an end: its date is not asked for just because the copy is there (Irene, 23/12/2026). */
const OPTIONAL_FILE_DATES = new Set(["ends_on"]);

/**
 * All the dates of a plan together, as its last part (before the signatures): the renewal date (asked in every plan) and the
 * dates that expire (the end of an order), taken out of the parts where the design had them. The date of a file goes right
 * after that file, in its part: it is asked when the file is uploaded (Irene, 23/12/2026).
 */
export function withDates(content: FormContent): FormContent {
  const isDate = (f: FieldDef) => f.type === "date" && (f.key === RENEWAL_FIELD || Boolean(f.expires));
  const found = content.sections
    .flatMap((s) => s.fields)
    .filter(isDate)
    // Plans written with the old name of the doctor's date get the new one (Irene, 22/12/2026).
    .map((f) => (f.label === "Renew the doctor's plan on" ? { ...f, label: "New medical plan from practitioner due on" } : f))
    .map((f) => (f.key === "ends_on" && f.label === "The order ends on" ? { ...f, label: "The order ends or must be renewed on" } : f));
  const renewal: FieldDef = { key: RENEWAL_FIELD, label: "Renewal date", type: "date", required: true };
  const kept = content.sections.filter((s) => s.key !== DATES_SECTION).map((s) => ({ ...s, fields: s.fields.filter((f) => !isDate(f)) }));
  const keys = new Set(kept.flatMap((s) => s.fields.map((f) => f.key)));
  const ofFile = found.filter((f) => keys.has(FILE_DATES[f.key] ?? ""));
  const fields = [renewal, ...found.filter((f) => f.key !== RENEWAL_FIELD && !ofFile.includes(f))];
  const rest = kept
    .map((s) => ({
      ...s,
      fields: s.fields.flatMap((f) => [f, ...ofFile.filter((d) => FILE_DATES[d.key] === f.key).map((d) => ({ ...d, withFile: f.key, ...(OPTIONAL_FILE_DATES.has(d.key) ? { withFileOptional: true as const } : {}) }))]),
    }))
    .filter((s) => s.fields.length > 0);
  const signing = rest.findIndex((s) => s.key === "signatures");
  rest.splice(signing < 0 ? rest.length : signing, 0, { key: DATES_SECTION, title: "Dates", fields });
  return { ...content, sections: rest };
}

export function withComment(kindKey: string, content: FormContent): FormContent {
  if (!parentEditsKind(kindKey)) return content;
  let sections = content.sections.map((s) =>
    s.key === "about" && !s.fields.some((f) => f.key === ABOUT_COMMENT.key) ? { ...s, fields: [...s.fields, ABOUT_COMMENT] } : s,
  );
  const medication = sections.flatMap((s) => s.fields).filter((f) => MEDICATION_FIELDS.includes(f.key));
  if (medication.length && !sections.some((s) => s.key === MEDICATION_SECTION)) {
    sections = sections.map((s) => ({ ...s, fields: s.fields.filter((f) => !MEDICATION_FIELDS.includes(f.key)) }));
    const before = sections.findIndex((s) => s.key === "communication" || s.key === "signatures");
    sections.splice(before < 0 ? sections.length : before, 0, { key: MEDICATION_SECTION, title: "Medication", who: "parent", fields: medication });
  }
  return { ...content, sections };
}

/**
 * The history a parent sees (Irene, 22/12/2026): when it was sent to them, who signed and when, and new versions. Only
 * these lines of the plan's history, in their words; the notes and the talk of the staff are not theirs.
 */
export function parentHistory<T extends { text: string; byName: string }>(events: T[]): T[] {
  const lines: [RegExp, (m: RegExpMatchArray, by: string) => string][] = [
    [/^Sent for signatures\./, () => "The plan was sent to you"],
    [/^Signed as parent\./, (_, by) => `Signed by you (${by})`],
    [/^Signed as educator\./, (_, by) => `Signed by the educator, ${by}`],
    [/^Signed as service\./, (_, by) => `Signed by the service, ${by}`],
    [/^Signed by everybody: version (\d+)/, (m) => `Signed by everybody: version ${m[1]} is in place`],
    [/^Version (\d+) opened/, (m) => `A new version (${m[1]}) was started: you will be asked to sign it`],
    [/^Changed by the parent: (.*)/, (m) => `You changed: ${m[1]}`],
    [/^Returned by the parent: (.*)/, (m) => `You returned it: ${m[1]}`],
    [/^Taken back to draft/, () => "The service took it back to change it"],
  ];
  return events.flatMap((e) => {
    for (const [pattern, say] of lines) {
      const m = e.text.match(pattern);
      if (m) return [{ ...e, text: say(m, e.byName) }];
    }
    return [];
  });
}

export const parentEditsKind = (kindKey: string) => kindKey === "medical_condition" || kindKey === "support";
export const parentSections = (content: FormContent) => content.sections.filter((s) => s.key === "general" || s.who === "parent").map((s) => s.key);

/**
 * The sections the staff write: all of them (Irene, 20/12/2026: there are no parts to mark; the staff fill in the plan
 * and send it; the parent reads it and signs it or returns it with a comment). The signatures are not written.
 */
export function staffSections(content: FormContent): string[] {
  return content.sections.filter((s) => s.key !== SIGNATURES_SECTION).map((s) => s.key);
}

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

/** Support Plans ask it with their own question; the link with Medication is the same (Irene, 22/12/2026). */
export const takesMedication = (answers: Answers) => answers[TAKES_MEDICATION] === "yes" || answers.on_medication === "yes";

// ---- The life of the plan (the strip on top; docs/base-medical-condition.md, "Diagrama de vida del plan")

/** now = it is somebody's turn (blue); todo = the staff have to start it, nothing was sent to anybody yet (orange); wait = not yet (grey). */
export type StepState = "done" | "now" | "todo" | "wait";
export type LifeStep = {
  key: string;
  title: string;
  who: string;
  /** Who has to bring it to them: the medicine comes from the family. */
  from?: string;
  detail: string;
  state: StepState;
  medication?: boolean;
  /** Not counted yet: medication is not dealt with until the parent has the plan (Irene, 21/12/2026). */
  later?: boolean;
};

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
  answers: Answers;
  signatures: SignatureFact[];
  /** The medication forms of the plan; null = not asked yet. */
  medication: MedicationFact[] | null;
  names: { parent: string; educator: string; service: string; creator: string };
  day: (iso: string) => string;
  /** One sheet (Parent Requirements): only the signatures. */
  oneSheet?: boolean;
  /** The parent returned the plan with a comment and it was not sent again yet. */
  returnedByParent?: boolean;
  /** "asked" = the educator sent it to the coordinator and nobody decided yet (Plan rules; frame.plan.approval). */
  approval?: ApprovalState;
};

/** Where the approval of the coordinator is: null = not asked yet. */
export type ApprovalState = "asked" | null;

export function lifeSteps(i: LifeInput): LifeStep[] {
  // Prepared = the staff sent it: for signatures, or to the coordinator (an educator's plan). Until then it is theirs.
  const prepared = i.oneSheet || i.status !== "draft" || i.approval === "asked";
  const signers = i.content.plan?.signers ?? ["parent", "educator", "service"];
  const signedBy = (role: PlanSigner) => i.signatures.find((s) => s.role === role && s.revision === i.revision);
  const steps: LifeStep[] = [];
  steps.push({
    key: "created",
    title: "Created and prepared",
    who: i.names.creator,
    detail: prepared ? "Sent" : i.returnedByParent ? "Returned by the parent" : "Not sent yet",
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
  // Medication is not dealt with until the parent has the plan: while it is a draft (not sent, or returned by the parent) the
  // two steps are grey and count for nothing (Irene, 21/12/2026). Once sent: no form yet = the staff's turn to create it
  // (orange: nothing was sent to the parent), form not signed = the parent's turn (blue), signed = green.
  if (takesMedication(i.answers)) {
    const forms = i.medication ?? [];
    const medicines = forms.map((f) => f.medicine).join(", ");
    const allSigned = forms.length > 0 && forms.every((f) => f.signed);
    const allReceived = forms.length > 0 && forms.every((f) => f.received);
    if (i.status === "draft") {
      for (const [key, title, who] of [
        ["med_signed", "Medication form signed", i.names.parent],
        ["med_received", "Medicine received", i.names.educator],
      ] as const) {
        steps.push({ key, title, who, detail: "After the plan is sent to the parent", state: "wait", medication: true, later: true });
      }
    } else {
      // The Medication form is created by the educator of the child or by the parent, never by the coordinator (Irene, 21/12/2026).
      steps.push({
        key: "med_signed",
        title: "Medication form signed",
        who: forms.length === 0 ? i.names.educator : i.names.parent,
        detail: forms.length === 0 ? "Create the Medication form · the parent can also do it" : allSigned ? medicines : `Waiting for the parent to sign · ${medicines}`,
        state: allSigned ? "done" : forms.length === 0 ? "todo" : "now",
        medication: true,
      });
      steps.push({
        key: "med_received",
        title: "Medicine received",
        who: i.names.educator,
        from: i.names.parent,
        detail: allReceived ? "Received" : allSigned ? "Waiting for the medicine" : "After the form is signed",
        state: allReceived ? "done" : allSigned ? "now" : "wait",
        medication: true,
      });
    }
  }
  const open = steps.filter((s) => s.state !== "done");
  steps.push({ key: "closed", title: "Closed", who: "", detail: "", state: open.length === 0 ? "done" : "wait" });
  return steps;
}

/** Steps still to do (the plan is "Not closed yet · N steps left"). */
export const stepsLeft = (steps: LifeStep[]) => steps.filter((s) => s.state !== "done" && s.key !== "closed" && !s.later).length;

/**
 * The next thing a plan waits for, in words, for the grey summary row of To do (Irene, 21/12/2026): what it is and of whom.
 * null = nothing is left.
 */
export const nextPendingStep = (steps: LifeStep[]) => steps.find((x) => x.state !== "done" && x.key !== "closed" && !x.later);

/** The keys of the lines of `pendingFor` that are the person's own action on a step: if one is there, the next step is theirs. */
export const STEP_ACTIONS: Record<string, string[]> = {
  created: ["send", "returned"],
  approval: ["approve"],
  sign_parent: ["sign"],
  sign_educator: ["sign"],
  sign_service: ["sign"],
  med_signed: ["med_create", "med_signed"],
  med_received: ["med_received"],
};

export function nextStepText(steps: LifeStep[]): string | null {
  const s = nextPendingStep(steps);
  if (!s) return null;
  if (s.key === "created") return s.detail === "Returned by the parent" ? "Returned by the parent: it has to be changed and sent again" : "Plan not sent yet";
  // "The coordinator" / "The educator" are the names when nobody is known: in the middle of a sentence they start in lower case.
  const name = s.who.replace(/^The /, "the ");
  if (s.key === "approval") return s.detail === "Waiting for the coordinator" ? `Waiting for ${name} to approve` : "Plan not sent for approval yet";
  if (s.key.startsWith("sign_")) return `Waiting for ${s.key === "sign_parent" ? "the parent" : name} to sign`;
  if (s.key === "med_signed") return s.state === "todo" ? "Medication form to create" : "Waiting for the parent to sign the Medication form";
  if (s.key === "med_received") return "Medicine to receive";
  return s.title;
}

/**
 * "With": who has to do something now; "Missing": what is missing, short, for the list. "Line": the same as one sentence
 * for the cards, each thing next to whoever has it, in order (Irene, 22/12/2026: "1 signature with the coordinator y luego
 * lo de la medicina").
 */
export function whoHasIt(steps: LifeStep[], status: PlanStatus, me = ""): { with: string; missing: string; line: string } {
  if (status === "archived") return { with: "—", missing: "—", line: "" };
  const now = steps.filter((s) => s.state === "now");
  const todo = steps.filter((s) => s.state === "todo");
  const pending = steps.filter((s) => s.state !== "done" && s.key !== "closed" && !s.later);
  if (pending.length === 0) return { with: "—", missing: "—", line: "" };
  const signatures = pending.filter((s) => s.key.startsWith("sign_")).length;
  const parts: string[] = [];
  const created = steps.find((s) => s.key === "created");
  if (created && created.state !== "done") parts.push(created.detail === "Returned by the parent" ? "returned by the parent" : "plan not sent");
  if (pending.some((s) => s.key === "approval")) parts.push("approval");
  if (signatures) parts.push(`${signatures} signature${signatures === 1 ? "" : "s"}`);
  for (const s of pending) {
    if (!s.medication) continue;
    parts.push(s.key === "med_received" ? "Medicine to receive" : s.state === "todo" ? "Medication form to create" : "Medication form to sign");
  }
  // The line: who has each thing, "the coordinator" in small letters inside the sentence.
  // The reader's own name reads "you" (Irene, 22/12/2026).
  const named = (name: string) => (me && name === me ? "you" : name.replace(/^The /, "the "));
  const by = (list: LifeStep[]) => [...new Set(list.map((s) => named(s.who)).filter(Boolean))].join(" and ");
  const withWho = (what: string, list: LifeStep[]) => (by(list) ? `${what} with ${by(list)}` : what);
  const line: string[] = [];
  if (created && created.state !== "done") line.push(withWho(parts[0], [created]));
  const approval = pending.filter((s) => s.key === "approval");
  if (approval.length) line.push(withWho("approval", approval));
  if (signatures) line.push(withWho(`${signatures} signature${signatures === 1 ? "" : "s"}`, pending.filter((s) => s.key.startsWith("sign_"))));
  for (const s of pending) {
    if (!s.medication) continue;
    const what = s.key === "med_received" ? "medicine to receive" : s.state === "todo" ? "Medication form to create" : "Medication form to sign";
    // The medicine is named by who brings it, not by who records it.
    line.push(s.key === "med_received" && s.from ? `${what} from ${named(s.from)}` : withWho(what, [s]));
  }
  return { with: (now[0] ?? todo[0])?.who || "—", missing: parts.join(", ") || "—", line: line.join(", then ") };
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
/** Plan rules "Coordinator only": the educator of the child only reads and signs the plan (Irene, 23/12/2026). */
export const readsOnly = (plan: { access: string; coordinatorOnly?: boolean }) => plan.access === "view" && Boolean(plan.coordinatorOnly);

export function pendingFor(
  role: PlanSigner,
  plan: {
    status: PlanStatus;
    state: PlanState;
    frame: FormContent;
    steps: LifeStep[];
    reviewOn: string | null;
    /** The comment of the parent who returned the plan (not sent again yet); null = none. */
    parentReturn?: string | null;
    kind?: PlanKindKey;
    /** Changes an educator suggested and nobody decided yet. */
    pendingSuggestions?: number;
    /** Parent Requirements: what it said before the last change (not signed by everybody yet). */
    changedFrom?: Answers | null;
    /** Parent Requirements: its renewal was already sent. */
    renewalId?: string | null;
    /** Court Order: another educator of the child signs it. */
    notMySignature?: boolean;
    /** Plan rules: only the coordinator writes it; the educator has nothing to prepare. */
    coordinatorOnly?: boolean;
    /** false = a parent who can't authorise medication. */
    mayCreateMedication?: boolean;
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
    if (role !== "parent" && isDue(plan.state) && !plan.renewalId) out.push({ key: "renewal", text: "Renew the parent requirement", urgent: true });
    return out;
  }
  const now = (key: string) => plan.steps.some((s) => s.key === key && s.state === "now");
  if (plan.status === "archived") return out;
  if (role === "parent") {
    if (plan.status === "waiting" && now("sign_parent")) out.push({ key: "sign", text: plan.changedFrom ? "Read the change and sign again" : "Read and sign the plan" });
    if (plan.mayCreateMedication === false) return out;
    if (plan.steps.some((x) => x.key === "med_signed" && x.state === "now")) out.push({ key: "med_signed", text: "Sign the Medication form" });
    if (plan.steps.some((x) => x.key === "med_signed" && x.state === "todo")) out.push({ key: "med_create", text: "Create the Medication form" });
    return out;
  }
  if (role === "service" && plan.pendingSuggestions) out.push({ key: "suggestion", text: "Decide a suggested change" });
  // Coordinator only: the educator reads and signs, the draft and the review are not hers (Irene, 23/12/2026).
  const writes = !(role === "educator" && plan.coordinatorOnly);
  if (plan.status === "draft" && writes) {
    const approves = plan.frame.plan?.approval === true;
    if (approves && plan.approval === "asked") {
      // The educator waits; the coordinator decides.
      if (role === "service") out.push({ key: "approve", text: plan.frame.plan?.signers[0] === "service" ? "Approve and sign the plan" : "Approve the plan", urgent: true });
    } else if (plan.parentReturn) out.push({ key: "returned", text: "The parent returned the plan: read the comment", urgent: true });
    else {
      // What the educator writes goes to the coordinator first; the coordinator's draft does not.
      if (!approves) out.push({ key: "send", text: "Finish the plan and send it for signatures" });
      else if (role === "educator") out.push({ key: "send", text: "Finish the plan and send it for approval" });
    }
  }
  if (plan.status === "waiting" && now(`sign_${role}`) && !(role === "educator" && plan.notMySignature)) out.push({ key: "sign", text: plan.changedFrom ? "Read the change and sign again" : role === "service" ? "Sign the plan as the service" : "Sign the plan" });
  // The educator creates the Medication form once the plan was sent to the parent (the parent can too, see above).
  if (role === "educator" && plan.steps.some((x) => x.key === "med_signed" && x.state === "todo")) out.push({ key: "med_create", text: "Create the Medication form" });
  if (role === "educator" && now("med_received")) out.push({ key: "med_received", text: "Receive the medicine" });
  if (writes && isDue(plan.state) && plan.reviewOn && !plan.renewalId) out.push({ key: "renewal", text: "Review the plan: it is due", urgent: true });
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
