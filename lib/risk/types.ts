import type { Answers } from "@/lib/forms/types";
import type { StoredFile } from "@/lib/files/upload";

// Risk Assessments (docs/base-risk-assessments.md; Irene, 23/12/2026). Pure data, used by the server and the screen:
// the types and their sections, the 5 x 5 matrix and what an assessment keeps (table risk_assessments, column data).

export type SectionKey =
  | "details"
  | "route"
  | "transport"
  | "supervision"
  | "floor"
  | "contacts"
  | "sleep"
  | "devices"
  | "animals"
  | "night"
  | "temperature"
  | "risk"
  | "checklist"
  | "authority"
  | "signatures";

export const SECTION_LABELS: Record<SectionKey, string> = {
  details: "Details",
  route: "Route",
  transport: "Transport and procedures",
  supervision: "Supervision",
  floor: "Floor plan",
  contacts: "Contacts and rehearsals",
  sleep: "Sleep areas and checks",
  devices: "Device register",
  animals: "Animals",
  night: "Sleeping and bathing",
  temperature: "Temperature record",
  risk: "Risk plan",
  checklist: "Checklist",
  authority: "Authority form",
  signatures: "Signatures",
};

export type TypeKey =
  | "residence"
  | "emergency"
  | "sleep"
  | "water"
  | "digital"
  | "animals"
  | "transport"
  | "overnight"
  | "hot"
  | "excursion_regular"
  | "excursion_casual";

export type RaType = {
  key: TypeKey;
  name: string;
  /** home: one per educator. excursion: as many as outings. */
  group: "home" | "excursion";
  sections: SectionKey[];
  /** Months it lasts, from the day it is made (Irene, 26/09/2026). 0 = an excursion on one date: until that day. */
  reviewMonths: number;
  /** When a service should have it (the service's own choice comes with its settings, not built yet). */
  rule: string;
};

const EXCURSION: SectionKey[] = ["details", "route", "transport", "supervision", "risk", "checklist", "authority", "signatures"];

export const RA_TYPES: RaType[] = [
  { key: "residence", name: "Residence environment", group: "home", reviewMonths: 12, rule: "Every educator", sections: ["details", "floor", "risk", "checklist", "signatures"] },
  { key: "emergency", name: "Emergency and lockdown", group: "home", reviewMonths: 12, rule: "Every educator", sections: ["details", "contacts", "risk", "checklist", "authority", "signatures"] },
  { key: "sleep", name: "Sleep and rest", group: "home", reviewMonths: 12, rule: "Every educator", sections: ["details", "sleep", "risk", "checklist", "signatures"] },
  { key: "water", name: "Water hazards", group: "home", reviewMonths: 12, rule: "Every educator", sections: ["details", "risk", "checklist", "signatures"] },
  { key: "digital", name: "Digital devices", group: "home", reviewMonths: 12, rule: "Every educator", sections: ["details", "devices", "risk", "checklist", "signatures"] },
  { key: "animals", name: "Animal risk", group: "home", reviewMonths: 12, rule: "Only if there are animals", sections: ["details", "animals", "risk", "checklist", "signatures"] },
  { key: "transport", name: "Transport", group: "home", reviewMonths: 12, rule: "Only if the educator transports children", sections: ["details", "route", "transport", "risk", "checklist", "authority", "signatures"] },
  { key: "overnight", name: "Overnight care", group: "home", reviewMonths: 12, rule: "Only if approved for overnight care", sections: ["details", "night", "risk", "checklist", "authority", "signatures"] },
  { key: "hot", name: "Hot surfaces and summer", group: "home", reviewMonths: 12, rule: "Recommended before summer", sections: ["details", "temperature", "risk", "checklist", "signatures"] },
  { key: "excursion_regular", name: "Excursion – regular", group: "excursion", reviewMonths: 12, rule: "Before asking authority; reviewed every 12 months", sections: EXCURSION },
  { key: "excursion_casual", name: "Excursion – casual", group: "excursion", reviewMonths: 0, rule: "Before asking authority; one date only", sections: EXCURSION },
];

export const raType = (key: string): RaType | undefined => RA_TYPES.find((t) => t.key === key);

// ---------------------------------------------------------------------------------------------------------------------
// The matrix of risk assessments: likelihood x consequence (Irene, 23/12/2026: Unlikely x Major = Medium). It is the one
// of the excursion files of the service, NOT the ACECQA one the plans of the child use (lib/forms/risk-matrix.ts).

export const LIKELIHOOD = [
  { key: "R", label: "Rare", hint: "May occur only in exceptional circumstances" },
  { key: "U", label: "Unlikely", hint: "Not likely to occur in normal circumstances" },
  { key: "P", label: "Possible", hint: "Could occur at some time" },
  { key: "L", label: "Likely", hint: "Will probably occur in most circumstances" },
  { key: "A", label: "Almost certain", hint: "Expected to occur in most circumstances" },
] as const;

export const CONSEQUENCE = [
  { key: "1", label: "Insignificant", hint: "No first aid required" },
  { key: "2", label: "Minor", hint: "First aid required" },
  { key: "3", label: "Moderate", hint: "Medical treatment required" },
  { key: "4", label: "Major", hint: "Hospital admission required" },
  { key: "5", label: "Severe", hint: "Death or permanent disability" },
] as const;

export type Level = "Low" | "Medium" | "High" | "Very high";

const LEVELS: Record<string, Level> = { L: "Low", M: "Medium", H: "High", V: "Very high" };
/** One row per likelihood; one letter per consequence, 1 to 5. */
const MATRIX: Record<string, string> = { R: "LLMMM", U: "LLMMH", P: "LMHHV", L: "MMHHV", A: "MHHVV" };

/** The colours of the ACECQA matrix, so a level looks the same everywhere. */
export const LEVEL_COLOURS: Record<Level, string> = { Low: "#67a844", Medium: "#ffc220", High: "#f5822a", "Very high": "#e8404e" };

/** "U4" (unlikely, major) -> "Medium"; null if it is not a rating. */
export function levelOf(rating: string | undefined): Level | null {
  if (!rating || rating.length !== 2) return null;
  const letter = MATRIX[rating[0]]?.[Number(rating[1]) - 1];
  return letter ? LEVELS[letter] : null;
}

/** "Medium (Unlikely, Major)" */
export function ratingText(rating: string): string {
  const level = levelOf(rating);
  if (!level) return "";
  const l = LIKELIHOOD.find((x) => x.key === rating[0])?.label;
  const c = CONSEQUENCE.find((x) => x.key === rating[1])?.label;
  return `${level} (${l}, ${c})`;
}

// ---------------------------------------------------------------------------------------------------------------------
// What an assessment keeps.

/** The words of a line: what the template said is kept to know what she made her own. */
export type RowText = { area: string; hazard: string; injury: string; controls: string[] };

export type RaRow = RowText & {
  id: string;
  /** "L4": likely, major. */
  before: string;
  after: string;
  who: string;
  when: string;
  /** "At this venue": what the library says about this place. */
  here?: string[];
  applies?: string;
  /** The service's: nobody changes it in an assessment (Irene, 23/12/2026). */
  required?: boolean;
  /** Not from the template. */
  added?: "you" | "ai";
  base?: RowText;
  /** Not applicable, with why. */
  na?: string;
};

export type RaCheck = { id: string; text: string; on: boolean; own?: boolean };

export const KID_KEYS = ["medical", "support", "requirement", "court"] as const;
export type KidKey = (typeof KID_KEYS)[number];

export type RaStop = { id: string; place: string; address: string; arrive: string; leave: string };

export type RaDoc = {
  v: 1;
  /** The answers of the data sections, by question key (lib/risk/fields.ts). */
  answers: Answers;
  /** What the assessment started with: to know what she filled in herself. */
  seed: Answers;
  stops: RaStop[];
  /** When they leave home and when they are back ("09:00"). */
  ends: { out: string; back: string };
  rows: RaRow[];
  /** What she does for the children with a medical condition, a support plan, a requirement, a court order. */
  kids: Partial<Record<KidKey, string>>;
  checklist: RaCheck[];
  /** "Do not go if". */
  goNoGo: string[];
  files: { map: StoredFile[]; photos: StoredFile[] };
};

export type RaStatus = "draft" | "active" | "archived";
export type SignRole = "educator" | "coordinator";

export type RaSignature = { role: SignRole; name: string; signedAt: string; image?: string; note?: string | null };
