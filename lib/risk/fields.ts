import type { FieldDef, TableColumn } from "@/lib/forms/types";
import type { SectionKey, TypeKey } from "@/lib/risk/types";

// The questions of the data sections of each type (docs/base-risk-assessments.md). They are drawn with the fields of the
// forms engine (components/forms/form-sheet.tsx), so an assessment looks like every other form. The educator's name and
// address are not questions: they come from her record. The route, the vehicle, the seats and the risk plan have their
// own pieces (components/risk).

const col = (key: string, label: string, type: TableColumn["type"] = "short_text", width = 3): TableColumn => ({ key, label, type, width });
const text = (key: string, label: string): FieldDef => ({ key, label, type: "short_text" });
const long = (key: string, label: string): FieldDef => ({ key, label, type: "long_text" });
const table = (key: string, label: string, columns: TableColumn[]): FieldDef => ({ key, label, type: "table", table: { columns } });
const info = (key: string, label: string): FieldDef => ({ key, label, type: "info" });

const ADULTS = table("adults", "Adults attending", [
  col("name", "Name"),
  col("role", "Role"),
  col("training", "Training", "short_text", 4),
  // The ratio is worked out with the adults ticked here (Irene, 23/12/2026).
  col("counts", "Counts for ratio", "check", 2),
]);

// The ratio is not a question: it comes out of these two and the adults ticked (lib/risk/model.ts, ratioOf).
const CHILDREN: FieldDef[] = [
  { key: "children_max", label: "Number of children (at most)", type: "number" },
  { key: "preschool", label: "Of them, preschool age or under", type: "number" },
];

const excursionDetails = (casual: boolean): FieldDef[] => [
  text("destination", "Destination and address"),
  casual ? { key: "date", label: "Date of the excursion", type: "date", required: true } : text("schedule", "Date(s) or regular schedule"),
  long("activities", "Proposed activities"),
  ...CHILDREN,
  text("water", "Water hazards"),
  text("cost", "Cost"),
  ADULTS,
];

const DETAILS: Record<TypeKey, FieldDef[]> = {
  residence: [text("storeys", "Storeys and direct exit to an assembly area"), long("others_home", "Other people living in the home"), text("pets", "Pets")],
  water: [long("water_sources", "Water sources on site"), text("pool", "Pool, spa or pond on the premises (barrier certificate)")],
  animals: [long("allergies", "Children with an animal allergy or fear")],
  digital: [long("other_devices", "Other devices present (CCTV, smart speakers, tablets)")],
  emergency: [text("assembly", "Assembly point outside"), text("lockdown", "Lockdown room (one, named)"), text("evacuation", "Evacuation method (walking, pram)")],
  sleep: [long("cots", "Cots and beds (make, standard, age range)"), { key: "training_date", label: "Safe sleep training date", type: "date" }],
  overnight: [
    text("dates", "Date(s) of overnight care"),
    long("children_parents", "Children and parents"),
    text("shared_room", "Shared room (who, written approval)"),
    long("staying", "Every adult and child staying in the home"),
    text("emergency_contact", "Emergency contact if parents cannot be reached"),
    long("discussed", "Discussed with the parent: sleep, meals, bathing, routines, medical"),
  ],
  hot: [text("place", "Place assessed"), { key: "date", label: "Date", type: "date" }, text("thermometer", "Infrared thermometer (ID)")],
  transport: [text("licence", "Driver licence number and expiry"), text("days", "Days and times (regular transport)"), ...CHILDREN, ADULTS],
  excursion_regular: excursionDetails(false),
  excursion_casual: excursionDetails(true),
};

export const MEANS = [
  { key: "car", label: "Educator's car" },
  { key: "bus", label: "Hired bus" },
  { key: "public", label: "Public transport" },
  { key: "walk", label: "Walking" },
];

export const RESTRAINTS_TEXT =
  "Each child attending will use an approved restraint suitable for the child's age and size. Restraints will be correctly installed, adjusted and fastened.";

export const BOARDING_HINT = "Where the car is parked, who gets in and out first, where the others wait";

const SECTIONS: Partial<Record<SectionKey, FieldDef[]>> = {
  transport: [
    { key: "means", label: "Means of transport", type: "choice", options: MEANS },
    long("boarding", "Process for getting on and off"),
    text("water_route", "Water hazards on the route"),
  ],
  supervision: [
    table("zones", "Supervision zones", [col("zone", "Zone"), col("position", "Where the adult stands", "long_text", 5), col("counting", "Counting")]),
    long("headcounts", "Headcount points (one per line)"),
    long("steps", "Active supervision (one per line)"),
  ],
  floor: [
    table("areas", "Areas of the home", [
      col("area", "Area", "short_text", 5),
      { key: "use", label: "Use", type: "choice", width: 3, options: [{ key: "care", label: "Used for care" }, { key: "closed", label: "Kept inaccessible" }] },
    ]),
    info("areas_note", "Areas used for care need written approval (reg 116AA)."),
  ],
  contacts: [
    info("fixed_numbers", "Emergency (fire, ambulance, police): 000 · Poisons Information Centre: 13 11 26 · SES (storm and flood): 132 500"),
    { key: "phone_ranger", label: "Local ranger", type: "phone", required: true },
    { key: "phone_snake", label: "Snake relocation", type: "phone", required: true },
    { key: "phone_supervisor", label: "Nominated supervisor", type: "phone", required: true },
    long("local_other", "Other local contacts (pest control…)"),
    { key: "two_phones", label: "Two working phones at the home, at least one fixed", type: "agree" },
    table("rehearsals", "Rehearsals (every 3 months)", [col("date", "Date", "date"), col("drill", "Drill", "short_text", 5), col("time", "Time it took")]),
  ],
  sleep: [
    table("sleep_areas", "Sleep areas", [col("space", "Sleep space"), col("equipment", "Equipment", "long_text", 5), col("used_by", "Used by")]),
    info("bassinets", "Bassinets are not allowed in Family Day Care (reg 84D)."),
  ],
  animals: [
    table("animals", "Animals", [col("animal", "Animal"), col("vaccination", "Vaccination and worming"), col("contact", "Contact with children", "long_text", 4), col("where", "Where it stays during care")]),
  ],
  night: [
    table("rooms", "Rooms", [col("room", "Room"), col("who", "Who sleeps there"), col("approval", "Approval")]),
    info("bathing", "Bathing by age. Under 4: within arm's reach and sight the whole time. 4 to 8: door open, adult close enough to step in. 9 and over: privacy, adult outside the door checking by voice."),
  ],
  temperature: [
    table("readings", "Surface temperature record", [col("time", "Time"), col("surface", "Surface", "short_text", 5), col("degrees", "Reading °C")]),
  ],
};

/** The questions of a section of a type; empty for the sections with their own piece. */
export function fieldsOf(type: TypeKey, section: SectionKey): FieldDef[] {
  if (section === "details") return DETAILS[type];
  return SECTIONS[section] ?? [];
}

/** Every question of a type, for checking what is saved. */
export function allFields(type: TypeKey, sections: SectionKey[]): FieldDef[] {
  return sections.flatMap((s) => fieldsOf(type, s));
}

/** The plan or map image a type has; null = none. */
export function mapName(type: TypeKey): string | null {
  switch (type) {
    case "residence":
      return "Floor plan and evacuation plan";
    case "emergency":
      return "Evacuation plan";
    case "sleep":
      return "Sleep room plan";
    case "overnight":
      return "Sleeping room and floor plan";
    case "transport":
    case "excursion_regular":
    case "excursion_casual":
      return "Route map";
    default:
      return null;
  }
}

export function photosName(type: TypeKey): string {
  if (type === "excursion_regular" || type === "excursion_casual") return "Photos of the place";
  return type === "transport" ? "Photos of the pick-up point" : "Photos of your home";
}
