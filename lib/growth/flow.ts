// The flow of the Growth Plan of a service, as data (docs/base-growth-plan.md, point 3; Irene, 06/12/2026: "flujo
// configurable", layer 1 accepted). The steps are a list (order, name, on or off), not code: a service that wants another
// flow changes the list. Layer 2 (turns between people, "in order" mode, extra steps with a form) only if a service asks.
// Pure data: used by the server, the plan page and the screen that edits the flow (Platform > Services > the service).

import { MESSAGE_LIMITS } from "@/lib/growth/feedback";

export type StepKey = "self_assessment" | "goals" | "agreement" | "check_ins" | "family_feedback" | "closing";

type StepRule = {
  key: StepKey;
  /** The name when the service has not renamed it. */
  label: string;
  /** Can be turned off: the self-assessment and the family feedback. The rest the cycle of the plan depends on. */
  optional: boolean;
};

/** The steps in their usual order. */
export const STEP_RULES: readonly StepRule[] = [
  { key: "self_assessment", label: "Self-assessment", optional: true },
  { key: "goals", label: "Goals and actions", optional: false },
  { key: "agreement", label: "Agreement", optional: false },
  { key: "check_ins", label: "Check-ins", optional: false },
  { key: "family_feedback", label: "Family feedback", optional: true },
  { key: "closing", label: "Closing review", optional: false },
];

export type FlowStep = { key: StepKey; name: string; on: boolean };
/** The message to the parents of this service (docs/base-growth-plan.md, point 5); null = the one of NQSphere. */
export type FamilyMessage = { subject: string; body: string };
/**
 * What the service itself changes, with the wheel of People > Growth Plans (Irene, 08/12/2026). The steps are changed only
 * from Platform (Edit flow).
 */
export type ServiceValues = { checkInMonths: number; familyMessage: FamilyMessage | null };
export type Flow = ServiceValues & { steps: FlowStep[] };

export const NAME_MAX = 40;
export const CHECK_IN_MONTHS = { min: 1, max: 24, usual: 3 } as const;

export const ruleOf = (key: StepKey) => STEP_RULES.find((r) => r.key === key)!;

/** The flow a service has until it changes it. */
export const DEFAULT_FLOW: Flow = {
  steps: STEP_RULES.map((r) => ({ key: r.key, name: r.label, on: true })),
  checkInMonths: CHECK_IN_MONTHS.usual,
  familyMessage: null,
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * The rules of the order: only the first two steps (self-assessment and goals) can change places. Agreement, check-ins,
 * family feedback and the closing review keep their place, in that order. Whatever comes in is made to follow them.
 */
function inOrder(steps: Map<StepKey, FlowStep>, goalsFirst: boolean): FlowStep[] {
  const first: StepKey[] = goalsFirst ? ["goals", "self_assessment"] : ["self_assessment", "goals"];
  return [...first, "agreement", "check_ins", "family_feedback", "closing"].map((k) => steps.get(k as StepKey)!);
}

/**
 * The flow of a row of the database (or of the screen): what is wrong is dropped, a missing step comes back with its
 * usual name, a step that can't be off is on. Never throws: a flow changed outside the app can't break a plan.
 */
export function readFlow(raw: unknown): Flow {
  const input = isRecord(raw) ? raw : {};
  const list = Array.isArray(input.steps) ? input.steps : [];
  const steps = new Map<StepKey, FlowStep>();
  for (const r of STEP_RULES) steps.set(r.key, { key: r.key, name: r.label, on: true });
  for (const s of list) {
    if (!isRecord(s) || typeof s.key !== "string") continue;
    const rule = STEP_RULES.find((r) => r.key === s.key);
    if (!rule) continue;
    const name = typeof s.name === "string" ? s.name.trim().slice(0, NAME_MAX) : "";
    steps.set(rule.key, {
      key: rule.key,
      name: name || rule.label,
      on: rule.optional ? s.on !== false : true,
    });
  }
  const order = list.filter(isRecord).map((s) => s.key);
  const goalsFirst =
    order.indexOf("goals") !== -1 &&
    order.indexOf("goals") < (order.indexOf("self_assessment") === -1 ? 99 : order.indexOf("self_assessment"));
  const months = Number(input.checkInMonths);
  return {
    steps: inOrder(steps, goalsFirst),
    checkInMonths:
      Number.isInteger(months) && months >= CHECK_IN_MONTHS.min && months <= CHECK_IN_MONTHS.max
        ? months
        : CHECK_IN_MONTHS.usual,
    familyMessage: readFamilyMessage(input.familyMessage),
  };
}

/** The message of a service, or null when it has none (or what is there is not a message). */
function readFamilyMessage(raw: unknown): FamilyMessage | null {
  if (!isRecord(raw)) return null;
  const subject = typeof raw.subject === "string" ? raw.subject.trim().slice(0, MESSAGE_LIMITS.subject) : "";
  const body = typeof raw.body === "string" ? raw.body.trim().slice(0, MESSAGE_LIMITS.body) : "";
  return subject && body ? { subject, body } : null;
}

/** The steps sent from Edit flow: any problem is an error to show; nothing is fixed silently. */
export function checkSteps(raw: unknown): { ok: true; steps: FlowStep[] } | { ok: false; error: string } {
  const input = isRecord(raw) ? raw : {};
  const list = Array.isArray(input.steps) ? input.steps : [];
  if (
    list.length !== STEP_RULES.length ||
    new Set(list.map((s) => (isRecord(s) ? s.key : null))).size !== STEP_RULES.length
  ) {
    return { ok: false, error: "The flow needs every step, once." };
  }
  for (const s of list) {
    if (!isRecord(s)) return { ok: false, error: "A step is not valid." };
    const rule = STEP_RULES.find((r) => r.key === s.key);
    if (!rule) return { ok: false, error: "A step is not valid." };
    const name = typeof s.name === "string" ? s.name.trim() : "";
    if (!name) return { ok: false, error: `Write the name of "${rule.label}".` };
    if (name.length > NAME_MAX)
      return {
        ok: false,
        error: `"${name.slice(0, 20)}...": the name is too long (at most ${NAME_MAX} characters).`,
      };
    if (!rule.optional && s.on === false)
      return {
        ok: false,
        error: `"${rule.label}" can't be turned off: the plan depends on it.`,
      };
  }
  const keys = list.map((s) => (s as Record<string, unknown>).key);
  const wanted = readFlow(input).steps.map((s) => s.key);
  if (JSON.stringify(keys) !== JSON.stringify(wanted)) {
    return {
      ok: false,
      error: "Only the self-assessment and the goals can change places: the other steps keep their order.",
    };
  }
  return { ok: true, steps: readFlow(input).steps };
}

/** What the wheel of Growth Plans sends, checked the same way. */
export function checkServiceValues(raw: unknown): { ok: true; values: ServiceValues } | { ok: false; error: string } {
  const input = isRecord(raw) ? raw : {};
  const months = Number(input.checkInMonths);
  if (!Number.isInteger(months) || months < CHECK_IN_MONTHS.min || months > CHECK_IN_MONTHS.max) {
    return {
      ok: false,
      error: `Check-ins: write a whole number of months, from ${CHECK_IN_MONTHS.min} to ${CHECK_IN_MONTHS.max}.`,
    };
  }
  const message = isRecord(input.familyMessage) ? input.familyMessage : {};
  const subject = typeof message.subject === "string" ? message.subject.trim() : "";
  const body = typeof message.body === "string" ? message.body.trim() : "";
  if ((subject === "") !== (body === ""))
    return {
      ok: false,
      error: "Family feedback message: write the subject and the text, or leave both empty to use the one of NQSphere.",
    };
  if (subject.length > MESSAGE_LIMITS.subject)
    return { ok: false, error: `The subject can have at most ${MESSAGE_LIMITS.subject} characters.` };
  if (body.length > MESSAGE_LIMITS.body)
    return { ok: false, error: `The message can have at most ${MESSAGE_LIMITS.body} characters.` };
  const { checkInMonths, familyMessage } = readFlow(input);
  return { ok: true, values: { checkInMonths, familyMessage } };
}

export const stepOf = (flow: Flow, key: StepKey) => flow.steps.find((s) => s.key === key)!;
/** The steps that are on, in order. */
export const stepsOn = (flow: Flow) => flow.steps.filter((s) => s.on);
