import data from "@/lib/risk/library.json";
import { raType, type TypeKey } from "@/lib/risk/types";

// The library of NQSphere: the templates of the mockup the service approved (docs/base-risk-assessments.md). Text only:
// the photos of the excursion files show children and are not in the app. Choosing which ones a service publishes, its
// own templates and its required lines come with the screen of the Service Admin (not built yet): for now all of them
// show to everybody.

export type LibraryRow = {
  area: string;
  hazard: string;
  injury: string;
  /** "L4>U3": before and after the controls. */
  rating: string;
  who: string;
  when: string;
  controls: string[];
  here?: string[];
  applies?: string;
  required?: boolean;
};

export type LibraryTemplate = {
  key: string;
  type: TypeKey;
  name: string;
  summary: string;
  regs: string;
  /** What is known of a real place (the three excursions). */
  place?: Record<string, string>;
  checklist: string[];
  goNoGo?: string[];
  supervision?: { ratio: string; zones: string[][]; headcounts: string[]; steps: string[] };
  rows: LibraryRow[];
};

export const LIBRARY = data.templates as unknown as LibraryTemplate[];

export const libraryTemplate = (key: string | null | undefined): LibraryTemplate | undefined =>
  key ? LIBRARY.find((t) => t.key === key) : undefined;

/** The blank of each type: the minimum the service gives to start from. */
export const BASE_TEMPLATE: Record<TypeKey, string> = {
  residence: "residence",
  emergency: "emergency",
  sleep: "sleep",
  water: "water",
  digital: "digital",
  animals: "animals",
  transport: "transport",
  overnight: "overnight",
  hot: "hot",
  excursion_regular: "exc-regular",
  excursion_casual: "exc-casual",
};

/** What a type can start from in the library, besides its blank. A real place serves both kinds of excursion. */
export const placesFor = (type: TypeKey) =>
  LIBRARY.filter(
    (t) => t.key !== BASE_TEMPLATE[t.type] && (t.type === type || (raType(t.type)?.group === "excursion" && raType(type)?.group === "excursion")),
  );

/** A line of the library as it reads: a number the service fixes ("[15]" minutes), without its brackets. */
export const plain = (line: string) => line.replace(/\[(\d+)\]/g, "$1");
