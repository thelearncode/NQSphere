import type { FieldDef, FormContent } from "@/lib/forms/types";

// The columns of the Excel to add a team in bulk (Irene, 18/12/2026, docs/base-the-team.md, "Alta del equipo antes de
// invitar y carga masiva"). One file = one role, chosen when it is uploaded. The columns come from the professional
// details form of the service (so nothing is fixed: a question added or removed there is a column added or removed
// here), plus the person's name, email and mobile, the home address (educators) and who works with whom.

export type ImportColumn = {
  /** "first_name", "surname", "email", "mobile", "address1", "address2", "coordinator", "assistant_of" or "f:<question key>". */
  key: string;
  header: string;
  /** Without it the row is not imported. */
  required: boolean;
  /** Other headers that mean the same (Irene's example file calls the start date "Registration Date"). */
  aliases: string[];
  /** The format, for the guide and the second sheet of the template. */
  how: string;
  example: string;
  field?: FieldDef;
  /** The answers offered as a drop-down in the template. */
  options?: string[];
  /** Kept as text in Excel (a number with a leading zero, a phone). */
  text?: boolean;
  date?: boolean;
};

/** The types of question that fit in a cell. Files, photos, ticks, ratings, times, tables and addresses do not. */
const IN_A_CELL = ["short_text", "long_text", "number", "date", "yes_no", "choice", "choices", "phone", "email"] as const;

/** Other names for the questions the service's form always has (the keys are fixed by the system). */
const ALIASES: Record<string, string[]> = {
  start_date: ["registration date", "start date", "date registered", "start"],
  date_of_birth: ["dob", "birth date", "birthday"],
  relief_only: ["relief", "relief educator"],
  days_of_care: ["days"],
  hours_of_care: ["hours"],
};

/** Questions whose label alone would be unclear as a column ("Name", "Phone" of the emergency contact). */
const GENERIC = new Set(["name", "phone", "relationship", "email", "address", "notes"]);

export const normaliseHeader = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const FORMAT: Record<string, string> = {
  short_text: "Text",
  long_text: "Text",
  number: "A number",
  date: "A date, for example 31/12/2026",
  yes_no: "Yes or No",
  phone: "A phone number",
  email: "An email",
};

/** The columns for a role. `content` is the professional details form of the service. */
export function importColumns(roleCode: string, content: FormContent): ImportColumn[] {
  const columns: ImportColumn[] = [
    { key: "first_name", header: "First name", required: true, aliases: ["given name", "firstname"], how: "Text", example: "Maria" },
    { key: "surname", header: "Surname", required: true, aliases: ["last name", "family name"], how: "Text", example: "Rossi" },
    { key: "email", header: "Email", required: true, aliases: ["email address"], how: "Their own email: it is their login", example: "maria@example.com" },
    { key: "mobile", header: "Mobile", required: false, aliases: ["phone", "mobile phone"], how: "A phone number", example: "0412 345 678", text: true },
  ];

  for (const section of content.sections) {
    if (section.roles?.length && !section.roles.includes(roleCode)) continue;
    for (const field of section.fields) {
      if (!(IN_A_CELL as readonly string[]).includes(field.type)) continue;
      const options = (field.options ?? []).map((o) => o.label);
      columns.push({
        key: `f:${field.key}`,
        header: GENERIC.has(normaliseHeader(field.label)) ? `${section.title} ${field.label.toLowerCase()}` : field.label,
        required: false,
        aliases: ALIASES[field.key] ?? [],
        how:
          field.type === "choice"
            ? `One of: ${options.join(", ")}`
            : field.type === "choices"
              ? `Any of: ${options.join(", ")} (separated by commas)`
              : (FORMAT[field.type] ?? "Text"),
        example: exampleOf(field),
        field,
        options: field.type === "yes_no" ? ["Yes", "No"] : field.type === "choice" ? options : undefined,
        text: field.type === "short_text" || field.type === "phone",
        date: field.type === "date",
      });
    }
  }

  // The WWC goes to Documents, not to the form (Irene, 18/12/2026): the document is made with these two, without its
  // file, and the person uploads the card later. Which document of the service is the WWC is chosen when uploading.
  columns.push(
    {
      key: "wwc_number",
      header: "WWC number",
      required: false,
      aliases: ["wwcc number", "wwc no", "wwcc no", "working with children number"],
      how: "The number of the Working With Children Check. The card is uploaded later (Documents).",
      example: "1234567",
      text: true,
    },
    {
      key: "wwc_expiry",
      header: "WWC expiry date",
      required: false,
      aliases: ["wwcc expiry date", "wwc expiry", "wwcc expiry", "wwc expires", "working with children expiry date"],
      how: "A date, for example 31/12/2026",
      example: "31/12/2028",
      date: true,
    },
  );

  if (roleCode === "EDUCATOR") {
    columns.push(
      {
        key: "address1",
        header: "Residential Address Line 1",
        required: false,
        aliases: ["address line 1", "address 1", "street"],
        how: "Street and number. It becomes My Home (not for a relief educator).",
        example: "4 Smith Street",
        text: true,
      },
      {
        key: "address2",
        header: "Residential Address Line 2",
        required: false,
        aliases: ["address line 2", "address 2", "suburb state postcode"],
        how: "Suburb, state and postcode in one cell",
        example: "Hocking WA 6065",
        text: true,
      },
    );
  }
  if (roleCode === "EDUCATOR" || roleCode === "ASSISTANT") {
    columns.push({
      key: "coordinator",
      header: "Coordinator",
      required: false,
      aliases: ["coordinators"],
      how: "Email of their coordinator (several: separated by commas). The coordinator has to be in The Team already.",
      example: "anna@example.com",
      text: true,
    });
  }
  if (roleCode === "ASSISTANT") {
    columns.push({
      key: "assistant_of",
      header: "Assistant of",
      required: false,
      aliases: ["works with", "educator", "educators"],
      how: "Email of the educator they work with (several: separated by commas). The educator has to be in The Team already.",
      example: "sarah@example.com",
      text: true,
    });
  }
  return columns;
}

function exampleOf(field: FieldDef): string {
  const first = field.options?.[0]?.label ?? "";
  switch (field.type) {
    case "date":
      return "31/12/2026";
    case "yes_no":
      return "No";
    case "choice":
      return first;
    case "choices":
      return (field.options ?? [])
        .slice(0, 3)
        .map((o) => o.label)
        .join(", ");
    case "phone":
      return "0412 345 678";
    case "number":
      return "1";
    case "email":
      return "name@example.com";
    default:
      return "";
  }
}

/** The column a header of the uploaded file belongs to, or undefined. Case, spaces and punctuation do not matter. */
export function columnOfHeader(header: string, columns: ImportColumn[]): ImportColumn | undefined {
  const h = normaliseHeader(header);
  if (!h) return undefined;
  return columns.find((c) => normaliseHeader(c.header) === h) ?? columns.find((c) => c.aliases.some((a) => normaliseHeader(a) === h));
}

/** Headers that are about the WWC: it goes to Documents, not here (docs/base-the-team.md): said, not loaded yet. */
export const isWwcHeader = (header: string) => /\bwwc|working with children/i.test(header);
