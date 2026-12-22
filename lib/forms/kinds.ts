import type { FieldDef, FieldType, FormContent, PlanSettings, TableDef } from "@/lib/forms/types";
import { MEDICAL_CONDITION_FRAME } from "@/lib/care-plans/frames";
import { SUPPORT_FRAME } from "@/lib/care-plans/support-frame";
import { COURT_ORDER_FRAME } from "@/lib/care-plans/court-order-frame";
import { PARENT_REQUIREMENT_FRAME } from "@/lib/care-plans/requirement-frame";
import { CHECK_EVERY, ROUTINE_COLOUR_KEYS, ROUTINE_ICONS, ROUTINE_LOCKED, ROUTINE_WAYS } from "@/lib/daily-routine/look";

// The kinds of record that have a form. A master joins the engine by adding a line here (and its table, SQL).
// Children and Parents come last (Irene, 04/12/2026: "dejando padres y niños para el final").
//
// System questions: ONLY the ones the app needs to work (docs/base-formularios.md). They are always in the design:
// a service can rename and move them, never remove them or change their type. Everything else is content of the design.
// `seed` is only where a new base starts the first time Irene creates it; from then on the design is hers.

export type SystemField = {
  key: string;
  type: FieldType;
  /** Where the question goes if a design lost it: the label it gets. */
  label: string;
  /** Always required (the app can't work without it). Otherwise the design decides. */
  alwaysRequired?: boolean;
  options?: { key: string; label: string }[];
  /**
   * Its answers are other records of the same owner, not options of the design: the key of a kind that is a list
   * (Car seat -> "Used in": her active vehicles; docs/base-transport.md point 1, Irene, 05/12/2026). Only for "choices".
   * The app fills the options when it reads the list (lib/forms/records.ts, fillLinked).
   */
  linked?: string;
  /** Kinds with moments (Medication): the moment it is asked in; it can't be moved to another one. */
  moment?: string;
  /** A "Show only if" the app needs (the last day only on set days): the design can't change it. */
  showIf?: { field: string; equals: string };
  /** The app reads these answers: they can be renamed, never added or removed. */
  fixedOptions?: boolean;
  /** A "table" question the app needs (the plans of the child): its columns, to come back with if a design lost it. */
  table?: TableDef;
};

/** A kind that is a plan of the child (lib/care-plans): its design also says who does what (FormContent.plan). */
export type PlanKindRules = {
  defaults: PlanSettings;
  /** Who writes it signs first, so each record keeps its own order, of two or three signers (Parent Requirements). */
  byAuthor?: true;
};

export type FormKind = {
  key: string;
  /** Name in the lists of forms. */
  label: string;
  /** What one record is. */
  describes: string;
  /** Title of the sheet. */
  sheetTitle: string;
  /** Sections can be limited to some roles (records about a person of the team). */
  sectionsByRole?: boolean;
  /** The types of question the designer offers, when not all (Family feedback: it is answered on a public page with no login). */
  fieldTypes?: readonly FieldType[];
  /**
   * The design has exactly these sections, each with a meaning for its screen (Weekly Menu: "This week" and "Each day";
   * docs/base-weekly-menu.md, NQSphere 10/12/2026). A service renames them and changes their questions; it can't remove,
   * move or add sections.
   */
  fixedSections?: readonly FixedSection[];
  /**
   * Its sections are asked at different moments (Medication: in the form the parent signs, when the medicine arrives, at
   * each dose; docs/base-medication.md). The first one is where a section goes if it says none.
   */
  moments?: readonly { key: string; label: string }[];
  /**
   * Each section is a button of a board, with an icon, a colour and a way of adding (Daily Routine;
   * docs/base-daily-routine.md, NQSphere 10/12/2026). Answers can have an icon. `locked`: sections the app needs.
   */
  board?: BoardRules;
  /** A plan of the child (Medical Conditions...): table questions, Quick guide marks and Who does what (lib/care-plans). */
  plan?: PlanKindRules;
  system: SystemField[];
  seed: FormContent;
};

/** FormKind.board. */
export type BoardRules = {
  icons: readonly string[];
  colours: readonly string[];
  ways: readonly { key: string; label: string; help: string; lockedOnly?: boolean }[];
  locked: readonly { key: string; title: string; how: string; help: string }[];
  /** The way that has a number of minutes (the sleep checks), its base and its limits. */
  every: { way: string; base: number; min: number; max: number };
};

/** A section with a fixed meaning (FormKind.fixedSections). */
export type FixedSection = {
  key: string;
  /** Its title when a design lost it. */
  title: string;
  /** What it means, under its title in the designer. */
  help: string;
  /** The types its questions can have. */
  fieldTypes: readonly FieldType[];
  /** Its questions are plain boxes: no "Show only if" and no "Show in the list". */
  plain?: boolean;
};

// Used by the designs below.
const YES = "yes";

/** Professional details of a person of The Team (table team_profiles). */
const TEAM_MEMBER: FormKind = {
  key: "team_member",
  label: "The Team · team member",
  describes: "The professional details of each person of the team",
  sheetTitle: "Team Member Registration Form",
  sectionsByRole: true,
  system: [
    { key: "start_date", type: "date", label: "Start date in the service" },
    { key: "date_of_birth", type: "date", label: "Date of birth" },
    // Family day care: an educator cares for children at her home by default. The exception is the relief educator,
    // who works at other educators' homes and has no My Home (Irene, 04/12/2026: "relief no es más que una educadora
    // sin casa"; "las educadoras cuidan niños por defecto en su casa, lo raro es una relief educator"). Not answered or
    // No = she has a home.
    {
      key: "relief_only",
      type: "yes_no",
      label: "Relief educator (no home of their own)",
    },
    // The documents asked only of who lives in a bushfire zone (the Emergency Bushfire Plan) read this answer
    // (lib/documents/conditions.ts; Irene, 21/12/2026).
    {
      key: "bushfire_zone",
      type: "yes_no",
      label: "Lives in a bushfire zone",
    },
    // The Weekly Menu takes its days from here (docs/base-weekly-menu.md, Opción, 16/12/2026).
    {
      key: "days_of_care",
      type: "choices",
      label: "Days of care",
      options: [
        { key: "mon", label: "Mon" },
        { key: "tue", label: "Tue" },
        { key: "wed", label: "Wed" },
        { key: "thu", label: "Thu" },
        { key: "fri", label: "Fri" },
        { key: "sat", label: "Sat" },
        { key: "sun", label: "Sun" },
      ],
      fixedOptions: true,
    },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "work",
        title: "Work",
        fields: [
          {
            key: "start_date",
            label: "Start date in the service",
            type: "date",
            required: true,
          },
          {
            key: "qualification",
            label: "Qualification",
            type: "choice",
            required: true,
            options: [
              {
                key: "towards_cert3",
                label: "Working towards Certificate III",
              },
              { key: "cert3", label: "Certificate III" },
              { key: "diploma", label: "Diploma" },
              { key: "bachelor", label: "Bachelor or higher" },
            ],
          },
          {
            key: "responsibilities",
            label: "Responsibilities",
            type: "choices",
            options: [
              { key: "nominated_supervisor", label: "Nominated Supervisor" },
              { key: "educational_leader", label: "Educational Leader" },
            ],
          },
        ],
      },
      {
        key: "person",
        title: "The person",
        fields: [
          {
            key: "date_of_birth",
            label: "Date of birth",
            type: "date",
            required: true,
          },
        ],
      },
      {
        key: "emergency_contact",
        title: "Emergency contact",
        fields: [
          {
            key: "ec_info",
            label: "Who we call if something happens to this person at work.",
            type: "info",
          },
          { key: "ec_name", label: "Name", type: "short_text", required: true },
          { key: "ec_relationship", label: "Relationship", type: "short_text" },
          { key: "ec_phone", label: "Phone", type: "phone", required: true },
        ],
      },
      // The numbers an educator is registered with (Irene, 18/12/2026: ABN, PRODA ID, CCS Person ID, CRN). None is
      // required: they come in bulk from an Excel and some are missing. The WWC is not here but in Documents.
      {
        key: "registrations",
        title: "Registrations",
        roles: ["EDUCATOR"],
        fields: [
          { key: "abn", label: "ABN", type: "short_text" },
          { key: "proda_id", label: "PRODA ID", type: "short_text" },
          { key: "ccs_person_id", label: "CCS Person ID", type: "short_text" },
          { key: "crn", label: "CRN", type: "short_text" },
        ],
      },
      {
        key: "care",
        title: "Care",
        roles: ["EDUCATOR"],
        fields: [
          {
            key: "relief_only",
            label: "Relief educator (no home of their own)",
            type: "yes_no",
            help: "Yes only if this educator works at other educators' homes. A relief educator has no My Home.",
          },
          {
            key: "bushfire_zone",
            label: "Lives in a bushfire zone",
            type: "yes_no",
            help: "Yes if the home is in a bushfire-prone area: the documents asked only of those (the Emergency Bushfire Plan) become required for this educator.",
          },
          {
            key: "days_of_care",
            label: "Days of care",
            type: "choices",
            options: [
              { key: "mon", label: "Mon" },
              { key: "tue", label: "Tue" },
              { key: "wed", label: "Wed" },
              { key: "thu", label: "Thu" },
              { key: "fri", label: "Fri" },
              { key: "sat", label: "Sat" },
              { key: "sun", label: "Sun" },
            ],
          },
          {
            key: "hours_of_care",
            label: "Hours of care",
            type: "short_text",
            help: "For example 7:30 to 17:30",
          },
        ],
      },
    ],
  },
};

/** The educator's home (table homes). Emergency, the risk assessments of the home and Home Assessments read it. */
const HOME: FormKind = {
  key: "home",
  label: "My Home",
  describes: "The home where an educator cares for children",
  sheetTitle: "Home Registration Form",
  system: [{ key: "address", type: "address", label: "Address", alwaysRequired: true }],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_home",
        title: "The home",
        fields: [
          {
            key: "address",
            label: "Address",
            type: "address",
            required: true,
            inList: true,
          },
          {
            key: "home_type",
            label: "Type of home",
            type: "choice",
            options: [
              { key: "house", label: "House" },
              { key: "townhouse", label: "Townhouse" },
              { key: "unit", label: "Unit" },
              { key: "other", label: "Other" },
            ],
          },
          {
            key: "care_rooms",
            label: "Rooms used for care",
            type: "long_text",
          },
        ],
      },
      {
        key: "emergency",
        title: "Emergency",
        fields: [
          {
            key: "lockdown_room",
            label: "Lockdown room",
            type: "short_text",
            required: true,
          },
          {
            key: "first_aid_kit",
            label: "First aid kit",
            type: "short_text",
            required: true,
          },
          { key: "fire_blanket", label: "Fire blanket", type: "short_text" },
          {
            key: "fire_extinguisher",
            label: "Fire extinguisher",
            type: "short_text",
            required: true,
          },
          {
            key: "smoke_alarms_tested",
            label: "Smoke alarms tested on",
            type: "date",
          },
          {
            key: "meeting_point",
            label: "Evacuation meeting point",
            type: "short_text",
            required: true,
          },
          {
            key: "floor_plan",
            label: "Floor plan",
            type: "files",
            required: true,
          },
        ],
      },
      {
        key: "water_outdoors",
        title: "Water and outdoors",
        fields: [
          { key: "pool", label: "Pool or spa", type: "yes_no", required: true },
          {
            key: "pool_fence_certificate",
            label: "Pool fence certificate",
            type: "files",
            required: true,
            help: "A photo or PDF of the current certificate",
            showIf: { field: "pool", equals: YES },
          },
          {
            key: "outdoor_area",
            label: "Outdoor play area",
            type: "long_text",
          },
        ],
      },
    ],
  },
};

/**
 * The animals at the home of an educator (table animals, a list per educator; docs/base-animals.md). Name and photos
 * are what the list needs (Irene, 30/11/2026: "solo era obligatorio nombre y fotos, a menos que lo cambie yo en el
 * form"); the type of animal is required in the base (Irene, 30/11/2026). The rest is the service's to change.
 */
const ANIMALS: FormKind = {
  key: "animals",
  label: "Animals",
  describes: "Each animal at the home of an educator",
  sheetTitle: "Animal Registration Form",
  system: [
    { key: "name", type: "short_text", label: "Name", alwaysRequired: true },
    { key: "photos", type: "photos", label: "Photos", alwaysRequired: true },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_animal",
        title: "The animal",
        fields: [
          { key: "name", label: "Name", type: "short_text", required: true },
          {
            key: "animal_type",
            label: "Type of animal",
            type: "choice",
            required: true,
            inList: true,
            options: [
              { key: "dog", label: "Dog" },
              { key: "cat", label: "Cat" },
              { key: "bird", label: "Bird" },
              { key: "reptile", label: "Reptile" },
              { key: "fish", label: "Fish" },
              { key: "small_mammal", label: "Small mammal" },
              { key: "other", label: "Other" },
            ],
          },
          { key: "photos", label: "Photos", type: "photos", required: true },
          {
            key: "breed",
            label: "Breed or species",
            type: "short_text",
            inList: true,
          },
          {
            key: "age",
            label: "Age",
            type: "short_text",
            help: "For example 3 years",
          },
        ],
      },
      {
        key: "health",
        title: "Health",
        fields: [
          {
            key: "last_vet_check",
            label: "Last vet check",
            type: "date",
            inList: true,
          },
          {
            key: "vaccinations",
            label: "Vaccinations up to date?",
            type: "choice",
            inList: true,
            options: [
              { key: "yes", label: "Yes" },
              { key: "no", label: "No" },
              { key: "not_applicable", label: "Not applicable" },
            ],
          },
          { key: "vet_records", label: "Vet records", type: "files", help: "Vaccination certificate, microchip, vet letters" },
        ],
      },
      {
        key: "behaviour",
        title: "Behaviour and care hours",
        fields: [
          { key: "temperament", label: "Temperament", type: "short_text" },
          {
            key: "has_bitten",
            label: "Has it bitten, scratched or been aggressive?",
            type: "yes_no",
          },
          {
            key: "bite_details",
            label: "What happened?",
            type: "long_text",
            showIf: { field: "has_bitten", equals: YES },
          },
          {
            key: "during_care",
            label: "Where is the animal during care hours?",
            type: "long_text",
          },
        ],
      },
    ],
  },
};

/**
 * The devices of a person of the team that the service authorised or supplied for photos and videos of the children
 * (table digital_devices, a list per educator or assistant; docs/base-digital-devices.md). Only authorised or supplied
 * devices (Irene, 05/12/2026: "sí, solo autorizados"), as the WA law asks from 01/11/2026 (Part 6A). Only the name is a
 * system question: the list, Approvals and To do need it. The rest is the service's to change (Opción, point 10).
 */
const DIGITAL_DEVICES: FormKind = {
  key: "digital_devices",
  label: "Digital Devices",
  describes: "Each device a person of the team uses for photos or videos of the children",
  sheetTitle: "Digital Device Registration Form",
  system: [{ key: "name", type: "short_text", label: "Name", alwaysRequired: true }],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_device",
        title: "The device",
        fields: [
          { key: "name", label: "Name", type: "short_text", required: true, help: "What you call it, for example My iPhone" },
          {
            key: "device_type",
            label: "Type",
            type: "choice",
            required: true,
            inList: true,
            options: [
              { key: "phone", label: "Phone" },
              { key: "tablet", label: "Tablet" },
              { key: "computer", label: "Laptop or computer" },
              { key: "camera", label: "Camera" },
              { key: "watch", label: "Smart watch" },
              { key: "storage", label: "Memory card, USB or hard drive" },
              {
                key: "security_camera",
                label: "Security camera (CCTV or doorbell)",
              },
              { key: "other", label: "Other" },
            ],
          },
          {
            key: "brand_model",
            label: "Brand and model",
            type: "short_text",
            required: true,
          },
          {
            key: "serial",
            label: "Serial number or IMEI",
            type: "short_text",
            required: true,
          },
          {
            key: "phone_number",
            label: "Phone number",
            type: "phone",
            showIf: { field: "device_type", equals: "phone" },
          },
          {
            key: "supplied",
            label: "Supplied or authorised?",
            type: "choice",
            required: true,
            inList: true,
            options: [
              {
                key: "authorised",
                label: "Mine, authorised for the service's use only",
              },
              { key: "supplied", label: "Supplied by the service" },
            ],
          },
        ],
      },
      {
        key: "photos",
        title: "Photos and videos of the children",
        fields: [
          {
            key: "law_note",
            label:
              "By law, photos and videos of the children are taken, kept and sent only with a device the service supplied or authorised, and never with a personal device.",
            type: "info",
          },
          { key: "takes_photos", label: "Will you take, keep or send photos or videos of the children with it?", type: "yes_no", required: true },
          {
            key: "photos_go",
            label: "Where do they go?",
            type: "choice",
            required: true,
            inList: true,
            showIf: { field: "takes_photos", equals: YES },
            options: [
              { key: "service_app", label: "Only the service's app" },
              {
                key: "approved_device",
                label: "Another of my approved devices",
              },
              {
                key: "approved_card",
                label: "A memory card approved by the service",
              },
              { key: "other", label: "Other" },
            ],
          },
          { key: "deleted_when", label: "When do you delete them from the device?", type: "short_text", showIf: { field: "takes_photos", equals: YES } },
        ],
      },
      {
        key: "security",
        title: "Security",
        fields: [
          {
            key: "passcode",
            label: "Passcode, fingerprint or Face ID?",
            type: "yes_no",
            required: true,
          },
          {
            key: "auto_lock",
            label: "Locks by itself after",
            type: "short_text",
            help: "For example 1 minute",
          },
          {
            key: "tell_apart",
            label: "How do you tell it apart from the family's devices?",
            type: "short_text",
            help: "For example a cover or a label",
          },
          {
            key: "kept_where",
            label: "Where is it kept when you are not using it?",
            type: "short_text",
            required: true,
          },
        ],
      },
      {
        key: "children_use",
        title: "Use by the children",
        fields: [
          {
            key: "children_use",
            label: "Do the children in care use it?",
            type: "yes_no",
          },
          {
            key: "children_use_how",
            label: "What for, for how long and how is it supervised?",
            type: "long_text",
            showIf: { field: "children_use", equals: YES },
          },
          {
            key: "parental_controls",
            label: "Does it have parental controls?",
            type: "yes_no",
            showIf: { field: "children_use", equals: YES },
          },
        ],
      },
      {
        key: "declarations",
        title: "Declarations",
        fields: [
          { key: "only_care", label: "I use it only for education and care, never for anything personal or for personal accounts.", type: "agree", required: true },
          { key: "no_personal", label: "I never use a personal device for photos or videos of the children.", type: "agree", required: true },
          {
            key: "tell_service",
            label: "I will tell the service the same day if it is lost, stolen, used by someone else, sold, replaced or no longer used.",
            type: "agree",
            required: true,
          },
          {
            key: "true_info",
            label: "The information is true.",
            type: "agree",
            required: true,
          },
        ],
      },
    ],
  },
};

/**
 * The people who live at the home of an educator or are there regularly while she cares for children, children of the
 * home too (table other_adults, a list per educator; docs/base-other-adults.md, Irene, 05/12/2026: "Sí, construye").
 * Reg 163 and 164: everyone 18 or older needs a Working with Children Check, and the service is told of each one (each
 * person is approved). System questions: the name (the list and Approvals), the date of birth (the age and the
 * questions for adults) and the expiry of the WWC (To do). The base asks only for the WWC; a service can add a police
 * check. In Queensland a service renames it "Blue Card".
 */
const ADULT = { field: "date_of_birth", equals: "18_or_older" };
const OTHER_ADULTS: FormKind = {
  key: "other_adults",
  label: "Other Adults",
  describes: "Each person who lives at or regularly visits the home of an educator",
  sheetTitle: "Adult Registration Form",
  system: [
    {
      key: "first_name",
      type: "short_text",
      label: "First name",
      alwaysRequired: true,
    },
    {
      key: "last_name",
      type: "short_text",
      label: "Last name",
      alwaysRequired: true,
    },
    {
      key: "date_of_birth",
      type: "date",
      label: "Date of birth",
      alwaysRequired: true,
    },
    { key: "wwc_expiry", type: "date", label: "WWC expiry date" },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_person",
        title: "The person",
        fields: [
          {
            key: "first_name",
            label: "First name",
            type: "short_text",
            required: true,
          },
          {
            key: "last_name",
            label: "Last name",
            type: "short_text",
            required: true,
          },
          {
            key: "relationship",
            label: "Relationship to you",
            type: "choice",
            required: true,
            inList: true,
            options: [
              { key: "partner", label: "Partner" },
              { key: "child", label: "Son or daughter" },
              { key: "parent", label: "Parent" },
              { key: "other_family", label: "Other family" },
              { key: "boarder", label: "Boarder or lodger" },
              { key: "friend", label: "Friend" },
              { key: "other", label: "Other" },
            ],
          },
          {
            key: "date_of_birth",
            label: "Date of birth",
            type: "date",
            required: true,
            help: "From 18, a Working with Children Check is needed. Add children who live here too: you get a reminder before they turn 18.",
          },
        ],
      },
      {
        key: "at_the_home",
        title: "At the home",
        fields: [
          {
            key: "at_home",
            label: "Lives at the home or visits?",
            type: "choice",
            required: true,
            inList: true,
            options: [
              { key: "lives", label: "Lives at the home" },
              { key: "visits", label: "Visits regularly" },
            ],
          },
          {
            key: "when_there",
            label: "When is the person usually at the home?",
            type: "short_text",
            help: "For example Tuesday and Thursday mornings",
            showIf: { field: "at_home", equals: "visits" },
          },
          {
            key: "during_care",
            label: "At the home while children are in care?",
            type: "yes_no",
          },
        ],
      },
      {
        key: "wwc",
        title: "Working with Children Check",
        fields: [
          {
            key: "wwc_number",
            label: "WWC number",
            type: "short_text",
            required: true,
            showIf: ADULT,
          },
          {
            key: "wwc_expiry",
            label: "WWC expiry date",
            type: "date",
            required: true,
            inList: true,
            expires: {},
            showIf: ADULT,
          },
          {
            key: "wwc_card",
            label: "The card",
            type: "files",
            help: "A photo or PDF of both sides",
            showIf: ADULT,
          },
        ],
      },
      {
        key: "contact",
        title: "Contact",
        fields: [
          { key: "phone", label: "Phone", type: "phone" },
          { key: "email", label: "Email", type: "email" },
        ],
      },
    ],
  },
};

/**
 * Transport (docs/base-transport.md; Irene, 05/12/2026: "me gusta"): two lists per educator, a relief too (it does not
 * depend on the home). The vehicles she uses to take children, and her car seats. A car seat is hers, not of a vehicle:
 * "Used in" picks the vehicles it moves between. System questions: what names a record (make and model, registration
 * number; brand and model) and the link. The dates that expire warn in the list and in To do (lib/forms/dates.ts).
 */
const VEHICLES: FormKind = {
  key: "vehicles",
  label: "Vehicle",
  describes: "Each vehicle an educator uses to take children",
  sheetTitle: "Vehicle Registration Form",
  system: [
    {
      key: "make_model",
      type: "short_text",
      label: "Make and model",
      alwaysRequired: true,
    },
    {
      key: "registration_number",
      type: "short_text",
      label: "Registration number",
      alwaysRequired: true,
    },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_vehicle",
        title: "The vehicle",
        fields: [
          { key: "make_model", label: "Make and model", type: "short_text", required: true, help: "For example Toyota Kluger" },
          { key: "registration_number", label: "Registration number", type: "short_text", required: true, inList: true },
          { key: "year", label: "Year", type: "number" },
          {
            key: "seats",
            label: "Number of seats (with the driver)",
            type: "number",
          },
        ],
      },
      {
        key: "registration",
        title: "Registration",
        fields: [
          {
            key: "registration_expires",
            label: "Registration expires",
            type: "date",
            required: true,
            inList: true,
            expires: {},
          },
          {
            key: "registration_certificate",
            label: "Registration certificate",
            type: "files",
          },
        ],
      },
      {
        key: "insurance",
        title: "Insurance",
        fields: [
          { key: "insurer", label: "Insurer", type: "short_text" },
          {
            key: "cover",
            label: "Type of cover",
            type: "choice",
            options: [
              { key: "comprehensive", label: "Comprehensive" },
              { key: "third_party_property", label: "Third party property" },
              { key: "ctp_only", label: "CTP only" },
            ],
          },
          {
            key: "insurer_knows",
            label: "Does your insurer know you carry children for work?",
            type: "yes_no",
            help: "Some policies do not cover a car used for work. Ask your insurer.",
          },
          {
            key: "insurance_expires",
            label: "Insurance expires",
            type: "date",
            required: true,
            inList: true,
            expires: {},
          },
          {
            key: "certificate_of_currency",
            label: "Certificate of currency",
            type: "files",
          },
        ],
      },
      {
        key: "safety",
        title: "Safety and service",
        fields: [
          {
            key: "last_service",
            label: "Last service",
            type: "date",
            inList: true,
            expires: { after: { n: 12, unit: "months" } },
            help: "A service is due 12 months after the last one.",
          },
          { key: "service_record", label: "Service record", type: "files" },
          {
            key: "first_aid_kit",
            label: "First aid kit in the vehicle?",
            type: "yes_no",
          },
          {
            key: "air_conditioning",
            label: "Air conditioning that works?",
            type: "yes_no",
          },
          {
            key: "child_locks",
            label: "Child safety locks on the rear doors?",
            type: "yes_no",
          },
        ],
      },
    ],
  },
};

const CAR_SEATS: FormKind = {
  key: "car_seats",
  label: "Car seat",
  describes: "Each car seat or booster of an educator",
  sheetTitle: "Child Restraint Form",
  system: [
    {
      key: "brand_model",
      type: "short_text",
      label: "Brand and model",
      alwaysRequired: true,
    },
    { key: "used_in", type: "choices", label: "Used in", linked: "vehicles" },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_car_seat",
        title: "The car seat",
        fields: [
          {
            key: "brand_model",
            label: "Brand and model",
            type: "short_text",
            required: true,
          },
          {
            key: "seat_type",
            label: "Type",
            type: "choice",
            required: true,
            inList: true,
            help: "Australian road rules: rearward-facing under 6 months; rearward or forward-facing with a harness from 6 months to 4 years; forward-facing with a harness or a booster from 4 to 7 years; a booster or an adult seatbelt from 7.",
            options: [
              { key: "rearward_facing", label: "Rearward-facing" },
              {
                key: "forward_facing_harness",
                label: "Forward-facing (harness)",
              },
              { key: "convertible", label: "Convertible" },
              { key: "booster", label: "Booster seat" },
            ],
          },
          {
            key: "meets_standard",
            label: "Does it meet the Australian Standard (AS/NZS 1754)?",
            type: "yes_no",
            required: true,
            help: "Look for the sticker with the standard number. Seats bought overseas usually do not meet it.",
          },
          {
            key: "date_of_manufacture",
            label: "Date of manufacture",
            type: "date",
            required: true,
            inList: true,
            expires: { after: { n: 10, unit: "years" } },
            help: "On the label under or behind the seat. Most makers say a seat lasts 10 years from this date.",
          },
          {
            key: "photos",
            label: "Photos of the date label and the seat",
            type: "photos",
            required: true,
          },
        ],
      },
      {
        key: "in_the_car",
        title: "In the car",
        fields: [
          {
            key: "used_in",
            label: "Used in",
            type: "choices",
            inList: true,
            options: [],
            help: "Tick every vehicle it moves between. Only your active vehicles are offered.",
          },
          {
            key: "fitted_by_fitter",
            label: "Fitted by an authorised restraint fitter?",
            type: "yes_no",
            inList: true,
          },
          {
            key: "fitting_certificate",
            label: "Fitting certificate",
            type: "files",
            showIf: { field: "fitted_by_fitter", equals: YES },
          },
          {
            key: "been_in_crash",
            label: "Has it ever been in a crash?",
            type: "yes_no",
            help: "A seat that has been in a crash must be replaced, even if it looks fine.",
          },
        ],
      },
    ],
  },
};

/**
 * The Child Registration Form (table child_forms; docs/base-ninos-padres.md, Irene, 05/12/2026). System questions: the
 * name and the date of birth (the database copies them to the child, for the lists) and the address. Medicare number,
 * the immunisation statement and dietary requirements are not in it: they are separate documents. Nor are the sections
 * Health and All about me (Irene, 06/12/2026).
 */
const CHILD: FormKind = {
  key: "child",
  label: "Children · child",
  describes: "The details of each child",
  sheetTitle: "Child Registration Form",
  system: [
    {
      key: "first_name",
      type: "short_text",
      label: "First name",
      alwaysRequired: true,
    },
    {
      key: "last_name",
      type: "short_text",
      label: "Last name",
      alwaysRequired: true,
    },
    {
      key: "date_of_birth",
      type: "date",
      label: "Date of birth",
      alwaysRequired: true,
    },
    { key: "address", type: "address", label: "Address" },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_child",
        title: "The child",
        fields: [
          {
            key: "first_name",
            label: "First name",
            type: "short_text",
            required: true,
          },
          {
            key: "last_name",
            label: "Last name",
            type: "short_text",
            required: true,
          },
          {
            key: "date_of_birth",
            label: "Date of birth",
            type: "date",
            required: true,
          },
          {
            key: "gender",
            label: "Gender",
            type: "choice",
            options: [
              { key: "male", label: "Male" },
              { key: "female", label: "Female" },
              { key: "another_term", label: "Another term" },
            ],
          },
          { key: "address", label: "Address", type: "address" },
          {
            key: "aboriginal_tsi",
            label: "Aboriginal or Torres Strait Islander",
            type: "choice",
            options: [
              { key: "yes", label: "Yes" },
              { key: "no", label: "No" },
              { key: "not_say", label: "Prefer not to say" },
            ],
          },
          {
            key: "language_at_home",
            label: "Language spoken at home",
            type: "short_text",
          },
        ],
      },
    ],
  },
};

/**
 * The Parent Registration Form: the details of an adult of the children (table contact_forms). The name, phone and
 * email are system questions: the database copies them to the person, for the lists, the search and the invitation.
 */
const CONTACT: FormKind = {
  key: "contact",
  label: "Parents · adult",
  describes: "The details of each parent, guardian or contact of the children",
  sheetTitle: "Parent Registration Form",
  system: [
    {
      key: "first_name",
      type: "short_text",
      label: "First name",
      alwaysRequired: true,
    },
    {
      key: "last_name",
      type: "short_text",
      label: "Last name",
      alwaysRequired: true,
    },
    { key: "phone", type: "phone", label: "Phone" },
    { key: "email", type: "email", label: "Email" },
  ],
  seed: {
    v: 1,
    sections: [
      {
        key: "the_person",
        title: "The person",
        fields: [
          {
            key: "first_name",
            label: "First name",
            type: "short_text",
            required: true,
          },
          {
            key: "last_name",
            label: "Last name",
            type: "short_text",
            required: true,
          },
          { key: "phone", label: "Phone", type: "phone" },
          {
            key: "email",
            label: "Email",
            type: "email",
            help: "Needed to invite a parent or guardian to the app.",
          },
          { key: "address", label: "Address", type: "address" },
          { key: "language", label: "Language", type: "short_text" },
        ],
      },
      {
        key: "work",
        title: "Work",
        fields: [
          { key: "occupation", label: "Occupation", type: "short_text" },
          { key: "workplace", label: "Workplace", type: "short_text" },
          { key: "work_phone", label: "Work phone", type: "phone" },
        ],
      },
      {
        key: "centrelink",
        title: "Child Care Subsidy",
        fields: [
          {
            key: "crn",
            label: "Customer Reference Number (CRN)",
            type: "short_text",
          },
        ],
      },
    ],
  },
};

/**
 * The Self-assessment of the Growth Plan (docs/base-growth-plan.md, Irene, 06/12/2026): written by the educator at the
 * start of a plan. Its answers live in growth_plans.self_assessment, and each plan keeps a copy of the form it was made
 * with (growth_plans.self_form). The questions are the ones of the old Growth Plan of riskcare, as Irene pasted them
 * (06/12/2026), plus "What support do you need from your coordinator?". Nothing here is required by the app: the
 * service decides (Irene, 04/12/2026: "no quiero nada fijo").
 */
const GROWTH_SELF: FormKind = {
  key: "growth_self",
  label: "Growth Plan · self-assessment",
  describes: "What an educator writes about their own practice at the start of a Growth Plan",
  sheetTitle: "Self-assessment",
  system: [],
  seed: {
    v: 1,
    sections: [
      {
        key: "about_me",
        title: "About my work",
        fields: [
          {
            key: "proud",
            label: "What achievements are you most proud of recently?",
            type: "long_text",
          },
          {
            key: "goals",
            label: "What are your short and long term goals?",
            type: "long_text",
            inPlan: true,
          },
          {
            key: "challenge",
            label: "What has been the most challenging aspect of your work recently? Why?",
            type: "long_text",
            inPlan: true,
          },
          {
            key: "enjoy",
            label: "Which parts of your work do you enjoy the most and the least? Why?",
            type: "long_text",
          },
          {
            key: "beyond",
            label: "Have you done anything beyond your regular responsibilities?",
            type: "yes_no",
          },
          {
            key: "beyond_comment",
            label: "Comment (optional)",
            type: "long_text",
            showIf: { field: "beyond", equals: "yes" },
          },
          {
            key: "conditions",
            label: "What are your ideal working conditions for maximum productivity?",
            type: "long_text",
          },
          {
            key: "skills",
            label: "What skills do you have that we could use more effectively?",
            type: "long_text",
          },
          {
            key: "training",
            label: "What professional training or activities have been helpful to you since your last review?",
            type: "long_text",
          },
          {
            key: "other",
            label: "Is there anything else you would like to comment on?",
            type: "long_text",
          },
          {
            key: "support",
            label: "What support do you need from your coordinator?",
            type: "long_text",
          },
        ],
      },
      {
        key: "quality_areas",
        title: "Quality areas",
        fields: [
          {
            key: "qa_info",
            label: "Rate each area of the National Quality Standard as you see your practice today.",
            type: "info",
          },
          {
            key: "qa1",
            label: "1 Educational program and practice",
            type: "rating",
            required: true,
            qa: "QA1",
            offerGoal: true,
          },
          {
            key: "qa2",
            label: "2 Children's health and safety",
            type: "rating",
            required: true,
            qa: "QA2",
            offerGoal: true,
          },
          {
            key: "qa3",
            label: "3 Physical environment",
            type: "rating",
            required: true,
            qa: "QA3",
            offerGoal: true,
          },
          {
            key: "qa4",
            label: "4 Staffing arrangements",
            type: "rating",
            required: true,
            qa: "QA4",
            offerGoal: true,
          },
          {
            key: "qa5",
            label: "5 Relationships with children",
            type: "rating",
            required: true,
            qa: "QA5",
            offerGoal: true,
          },
          {
            key: "qa6",
            label: "6 Collaborative partnerships with families and communities",
            type: "rating",
            required: true,
            qa: "QA6",
            offerGoal: true,
          },
          {
            key: "qa7",
            label: "7 Governance and leadership",
            type: "rating",
            required: true,
            qa: "QA7",
            offerGoal: true,
          },
        ],
      },
    ],
  },
};

/**
 * The Closing review of the Growth Plan (docs/base-growth-plan.md, point 4; Irene, 06/12/2026: the educator values the 7
 * areas again and the coordinator writes their review). One form with two parts: the educator's and the coordinator's;
 * each one writes their own part
 * (Irene, 08/12/2026; lib/forms/records.ts), it is signed by both at the end. Its answers live in growth_plans.closing_review and the plan keeps
 * a copy of the form (growth_plans.closing_form) from the day the closing review starts. The questions are Opción de
 * Claude (06/12/2026), to be reviewed by Irene and Helen.
 */
const GROWTH_CLOSING: FormKind = {
  key: "growth_closing",
  label: "Growth Plan · closing review",
  describes: "What an educator and their coordinator write when a Growth Plan is closed",
  sheetTitle: "Closing review",
  system: [],
  seed: {
    v: 1,
    sections: [
      {
        key: "educator",
        title: "The educator",
        fields: [
          {
            key: "achieved",
            label: "What did I achieve in this plan?",
            type: "long_text",
          },
          {
            key: "got_in_way",
            label: "What got in the way?",
            type: "long_text",
          },
          {
            key: "next_plan",
            label: "What do I want to take into my next plan?",
            type: "long_text",
          },
        ],
      },
      {
        key: "quality_areas",
        title: "Quality areas",
        fields: [
          {
            key: "qa_info",
            label:
              "Rate each area of the National Quality Standard as you see the practice today. The rating from the start of the plan is shown next to each one.",
            type: "info",
          },
          {
            key: "qa1",
            label: "1 Educational program and practice",
            type: "rating",
            required: true,
            qa: "QA1",
          },
          {
            key: "qa2",
            label: "2 Children's health and safety",
            type: "rating",
            required: true,
            qa: "QA2",
          },
          {
            key: "qa3",
            label: "3 Physical environment",
            type: "rating",
            required: true,
            qa: "QA3",
          },
          {
            key: "qa4",
            label: "4 Staffing arrangements",
            type: "rating",
            required: true,
            qa: "QA4",
          },
          {
            key: "qa5",
            label: "5 Relationships with children",
            type: "rating",
            required: true,
            qa: "QA5",
          },
          {
            key: "qa6",
            label: "6 Collaborative partnerships with families and communities",
            type: "rating",
            required: true,
            qa: "QA6",
          },
          {
            key: "qa7",
            label: "7 Governance and leadership",
            type: "rating",
            required: true,
            qa: "QA7",
          },
        ],
      },
      {
        key: "coordinator",
        title: "The coordinator",
        fields: [
          {
            key: "strengths",
            label: "What strengths have I seen?",
            type: "long_text",
          },
          {
            key: "keep_working",
            label: "What should we keep working on?",
            type: "long_text",
          },
          {
            key: "recommend",
            label: "Do I recommend a new plan?",
            type: "yes_no",
          },
          {
            key: "recommend_comment",
            label: "Comment (optional)",
            type: "long_text",
            showIf: { field: "recommend", equals: "yes" },
          },
        ],
      },
    ],
  },
};

/**
 * The Family feedback form of the Growth Plan (docs/base-growth-plan.md, point 5; Irene, 06/12/2026: a form sent by email to
 * the parents of an educator, answered with no login). Each round keeps a copy of the form (growth_feedback_rounds.form).
 * The question about the name ("The educator may also see my name") is not here: the page always asks it and it cannot be
 * removed. Only the types the public page draws. The questions are Opción de Claude (06/12/2026), to be reviewed by Irene
 * and Helen. A scale question has the answers s1 to s5 (the average of the round is calculated from them).
 */
export const SCALE = [
  { key: "s1", label: "1 Disagree" },
  { key: "s2", label: "2" },
  { key: "s3", label: "3" },
  { key: "s4", label: "4" },
  { key: "s5", label: "5 Agree" },
];

const GROWTH_FAMILY: FormKind = {
  key: "growth_family",
  label: "Growth Plan · family feedback",
  describes: "What a parent answers about an educator, sent by email from the Growth Plan",
  sheetTitle: "Family feedback",
  fieldTypes: ["choice", "short_text", "long_text", "yes_no", "info"],
  system: [],
  seed: {
    v: 1,
    sections: [
      {
        key: "about_the_educator",
        title: "About the educator",
        fields: [
          { key: "welcome", label: "I feel welcome and well informed", type: "choice", options: SCALE },
          { key: "happy_safe", label: "My child is happy and safe", type: "choice", options: SCALE },
          { key: "listens", label: "The educator listens to my ideas", type: "choice", options: SCALE },
          { key: "learning", label: "I know what my child is learning", type: "choice", options: SCALE },
          { key: "does_well", label: "What does the educator do really well?", type: "long_text" },
          { key: "could_be_better", label: "Is there anything that could be better?", type: "long_text" },
        ],
      },
    ],
  },
};

/**
 * Weekly Menu (Care; docs/base-weekly-menu.md, NQSphere 10/12/2026; Irene: "codifica"). Not a sheet: the menu has its
 * own screen (lib/weekly-menu). Two fixed sections:
 *   - "This week" (WEEK_SECTION): questions answered once a week, above the days.
 *   - "Each day" (DAY_SECTION): every question is a meal, one row of the menu, answered on each day. Required = it must
 *     be written on every day of care before publishing.
 * The base: the six meals of riskcare, none required, and no questions for the week.
 */
export const WEEK_SECTION = "this_week";
export const DAY_SECTION = "each_day";

const WEEKLY_MENU: FormKind = {
  key: "weekly_menu",
  label: "Weekly Menu",
  describes: "The meals of the weekly menu of each educator, and what she answers once a week",
  sheetTitle: "Weekly Menu",
  fixedSections: [
    {
      key: WEEK_SECTION,
      title: "This week",
      help: "Answered once a week, above the days.",
      fieldTypes: ["short_text", "long_text", "number", "date", "yes_no", "choice", "choices", "info"],
    },
    {
      key: DAY_SECTION,
      title: "Each day",
      help: "Each question is a meal: one row of the menu, written for each day. Daily Routine uses them as its meals.",
      fieldTypes: ["short_text", "long_text"],
      plain: true,
    },
  ],
  system: [],
  seed: {
    v: 1,
    sections: [
      { key: WEEK_SECTION, title: "This week", fields: [] },
      {
        key: DAY_SECTION,
        title: "Each day",
        fields: [
          { key: "breakfast", label: "Breakfast", type: "short_text" },
          { key: "morning_tea", label: "Morning Tea", type: "short_text" },
          { key: "lunch", label: "Lunch", type: "short_text" },
          { key: "afternoon_tea", label: "Afternoon Tea", type: "short_text" },
          { key: "late_afternoon_tea", label: "Late Afternoon Tea", type: "short_text" },
          { key: "dinner", label: "Dinner", type: "short_text" },
        ],
      },
    ],
  },
};

/**
 * Daily Routine (Care; docs/base-daily-routine.md, "NQSphere (10/12/2026)"; Irene: "doy por bueno todo. haz la app").
 * Not a sheet: the board has its own screen (components/daily-routine). Each section is a button of the board; its
 * questions are what is asked for each entry (the time is never a question: the clock button writes it). Meals, Sleep
 * and Sleep check are locked (ROUTINE_LOCKED). The base: the sections of riskcare (Irene, 09/11/2026) and
 * the sleep checks (Irene, 04/12/2026: "las comprobaciones de sueño estarán en el daily routine").
 * No "Day details" in the base (Irene, 22/12/2026).
 */
export const DAILY_ROUTINE_KIND = "daily_routine";
const opt = (key: string, label: string, icon?: string) => ({ key, label, ...(icon ? { icon } : {}) });
const comment = (key: string): FieldDef => ({ key, label: "Comment", type: "short_text" });

const DAILY_ROUTINE: FormKind = {
  key: DAILY_ROUTINE_KIND,
  label: "Daily Routine",
  describes: "What each child did during the day: each section is a button of the educator's board and a tag in the parents' timeline",
  sheetTitle: "Daily Routine",
  fieldTypes: ["short_text", "long_text", "number", "yes_no", "choice", "choices"],
  board: {
    icons: ROUTINE_ICONS,
    colours: ROUTINE_COLOUR_KEYS,
    ways: ROUTINE_WAYS,
    locked: ROUTINE_LOCKED,
    every: { way: "sleep", base: CHECK_EVERY.base, min: CHECK_EVERY.min, max: CHECK_EVERY.max },
  },
  system: [],
  seed: {
    v: 1,
    sections: [
      {
        key: "meals",
        title: "Meals & Food",
        look: { icon: "utensils", colour: "amber", how: "child", short: "Meals" },
        fields: [
          {
            key: "amount",
            label: "How much",
            type: "choice",
            required: true,
            // Irene, 09/11/2026: nothing, a little, normal, a lot.
            options: [opt("none", "None", "pie-0"), opt("little", "Little", "pie-25"), opt("normal", "Normal", "pie-60"), opt("lots", "Lots", "pie-100")],
          },
          comment("meal_comment"),
        ],
      },
      {
        key: "nappy",
        title: "Nappy Changes",
        look: { icon: "droplet", colour: "sage", how: "tick", short: "Nappy" },
        fields: [
          {
            key: "nappy",
            label: "What was it?",
            type: "choice",
            required: true,
            // Dry first, no nappy cream, Diarrhoea added (Irene, 09/11/2026).
            options: [
              opt("dry", "Dry", "droplet-off"),
              opt("wet", "Wet", "droplet"),
              opt("soiled", "Soiled", "triangle"),
              opt("diarrhoea", "Diarrhoea", "droplets"),
              opt("toilet", "Toilet", "toilet"),
            ],
          },
          comment("nappy_comment"),
        ],
      },
      {
        key: "drinks",
        title: "Drinks & Hydration",
        look: { icon: "cup", colour: "eucalyptus", how: "tick", short: "Drinks" },
        fields: [
          {
            key: "drink",
            label: "What did they drink?",
            type: "choice",
            required: true,
            options: [opt("water", "Water", "glass"), opt("milk", "Milk", "milk"), opt("bottle", "Bottle", "bottle"), opt("other", "Other", "cup")],
          },
          { key: "drink_ml", label: "Amount (ml)", type: "number" },
          comment("drink_comment"),
        ],
      },
      {
        key: "sleep",
        title: "Sleep & Rest",
        look: { icon: "moon", colour: "violet", how: "sleep", short: "Sleep", every: CHECK_EVERY.base },
        fields: [comment("sleep_comment")],
      },
      {
        key: "sleep_check",
        title: "Sleep check",
        look: { icon: "moon", colour: "violet", how: "check", short: "Check" },
        fields: [
          { key: "position", label: "Position", type: "choice", required: true, options: [opt("back", "Back"), opt("side", "Side"), opt("tummy", "Tummy")] },
          { key: "breathing", label: "Breathing", type: "choice", required: true, options: [opt("normal", "Normal"), opt("concern", "Concern")] },
          { key: "skin", label: "Skin colour normal", type: "yes_no", required: true },
        ],
      },
      {
        key: "care",
        title: "Personal Care",
        look: { icon: "hand", colour: "rose", how: "tick", short: "Care" },
        fields: [
          {
            key: "care",
            label: "What did you do?",
            type: "choices",
            required: true,
            options: [opt("hands", "Hands", "hand"), opt("face", "Face", "smile"), opt("clothes", "Clothes change", "shirt"), opt("hygiene", "Hygiene", "bath")],
          },
          comment("care_comment"),
        ],
      },
      {
        key: "health",
        title: "Health & Wellbeing",
        look: { icon: "thermometer", colour: "terracotta", how: "tick", short: "Health" },
        fields: [
          {
            key: "wellbeing",
            label: "How are they?",
            type: "choice",
            required: true,
            options: [opt("well", "Well", "smile"), opt("unsettled", "Unsettled", "meh"), opt("unwell", "Unwell", "frown")],
          },
          { key: "temperature", label: "Temperature (°C)", type: "number" },
          { key: "noticed", label: "What did you notice?", type: "long_text", showIf: { field: "wellbeing", equals: "unwell" } },
          comment("health_comment"),
        ],
      },
      {
        key: "notes",
        title: "Daily Notes",
        look: { icon: "notes", colour: "sand", how: "tick", short: "Notes" },
        // The note is required (riskcare, 09/11/2026).
        fields: [{ key: "note", label: "Note for the parents", type: "long_text", required: true }],
      },
    ],
  },
};

/**
 * Medication (Care; docs/base-medication.md, NQSphere; Irene, 13/12/2026: "monta medicacion"). One form per child,
 * medicine and period. System questions: what the app needs to count doses and what the law asks for (regulations 92
 * and 95). Who the child is, who signs, the signature, the time and the outcome of a dose are the screen's own.
 */
const YES_IF_SET = { field: "how", equals: "set_days" };
const DAY_OPTIONS = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" },
  { key: "sun", label: "Sun" },
];
const HOW_OPTIONS = [
  { key: "set_days", label: "On set days" },
  { key: "if_needed", label: "Only if needed (medical condition: anaphylaxis, asthma...)" },
];
const MEDICATION_SYSTEM: (SystemField & { section: string })[] = [
  { section: "medicine", moment: "form", key: "medicine", type: "short_text", label: "Medicine", alwaysRequired: true },
  { section: "medicine", moment: "form", key: "purpose", type: "short_text", label: "What it is for", alwaysRequired: true },
  { section: "medicine", moment: "form", key: "prescribed", type: "yes_no", label: "Prescribed by a doctor", alwaysRequired: true },
  { section: "medicine", moment: "form", key: "expiry_date", type: "date", label: "Expiry date", alwaysRequired: true },
  { section: "when", moment: "form", key: "how", type: "choice", label: "How will it be given", alwaysRequired: true, options: HOW_OPTIONS, fixedOptions: true },
  { section: "when", moment: "form", key: "days", type: "choices", label: "Days", alwaysRequired: true, options: DAY_OPTIONS, fixedOptions: true, showIf: YES_IF_SET },
  { section: "when", moment: "form", key: "start_date", type: "date", label: "Starts", alwaysRequired: true },
  { section: "when", moment: "form", key: "end_date", type: "date", label: "Ends", alwaysRequired: true, showIf: YES_IF_SET },
  { section: "when", moment: "form", key: "dosage", type: "short_text", label: "Dosage", alwaysRequired: true },
  // On set days: the exact hours, one dose each (the count is the times a day). Only if needed (allergy, asthma): no hours and
  // no text, it is an emergency: it is given and recorded (Irene, 16/12/2026).
  { section: "when", moment: "form", key: "times", type: "times", label: "Times to give it", alwaysRequired: true, showIf: YES_IF_SET },
  { section: "when", moment: "form", key: "method", type: "short_text", label: "How is it given", alwaysRequired: true },
  { section: "when", moment: "form", key: "last_home", type: "short_text", label: "Last given at home (day and time, or never)", alwaysRequired: true },
  { section: "receiving", moment: "receipt", key: "box_expiry", type: "date", label: "Expiry on the box", alwaysRequired: true },
  { section: "receiving", moment: "receipt", key: "original_container", type: "yes_no", label: "It is in its original container", alwaysRequired: true },
  // Always asked, also for medicine without a prescription: the parent can write the name on the box (Irene, 16/12/2026).
  { section: "receiving", moment: "receipt", key: "label_name", type: "yes_no", label: "The child's name is on the box or the label", alwaysRequired: true },
  { section: "receiving", moment: "receipt", key: "label_matches", type: "yes_no", label: "The label matches the form: medicine, dose and directions", alwaysRequired: true },
];

/** The base section of the Medication form, with its system questions and the ones a service may change. */
function medicationSection(key: string, title: string, moment: string, more: FieldDef[] = []) {
  const own = MEDICATION_SYSTEM.filter((s) => s.section === key).map((s) => ({
    ...systemAsField(s),
    ...(s.showIf ? { showIf: s.showIf } : {}),
  }));
  return { key, title, moment, fields: [...own, ...more] };
}

const MEDICATION: FormKind = {
  key: "medication",
  label: "Medication",
  describes: "The authority a parent signs for one medicine, what is checked when it arrives and what is written at each dose",
  sheetTitle: "Medication Authority Form",
  moments: [
    { key: "form", label: "In the form the parent signs" },
    { key: "receipt", label: "When the medicine arrives" },
    { key: "dose", label: "At each dose" },
  ],
  system: MEDICATION_SYSTEM,
  seed: {
    v: 1,
    sections: [
      medicationSection("medicine", "The medicine", "form", [{ key: "storage", label: "How to store it", type: "long_text" }]),
      medicationSection("when", "When and how", "form", [{ key: "instructions", label: "Special instructions", type: "long_text" }]),
      medicationSection("doctor", "Doctor", "form", [
        { key: "doctor", label: "Doctor", type: "short_text" },
        { key: "doctor_phone", label: "Doctor's phone", type: "phone" },
        { key: "files", label: "Files", type: "files" },
      ]),
      medicationSection("receiving", "Receiving the medication", "receipt", [
        { key: "stored", label: "It has been stored as instructed (fridge, locked box...)", type: "yes_no" },
        { key: "quantity", label: "Quantity received", type: "short_text" },
        { key: "box_photo", label: "Photo of the box and label", type: "photos" },
      ]),
      medicationSection("the_dose", "The dose", "dose", [{ key: "comment", label: "Comment", type: "long_text" }]),
    ],
  },
};

export const FORM_KINDS: readonly FormKind[] = [
  TEAM_MEMBER,
  HOME,
  ANIMALS,
  DIGITAL_DEVICES,
  OTHER_ADULTS,
  VEHICLES,
  CAR_SEATS,
  CHILD,
  CONTACT,
  GROWTH_SELF,
  GROWTH_CLOSING,
  GROWTH_FAMILY,
  WEEKLY_MENU,
  DAILY_ROUTINE,
  MEDICATION,
  // The frames of the plans of the child (lib/care-plans/frames.ts): one kind per plan.
  MEDICAL_CONDITION_FRAME,
  SUPPORT_FRAME,
  COURT_ORDER_FRAME,
  PARENT_REQUIREMENT_FRAME,
];

export function formKind(key: string): FormKind | undefined {
  return FORM_KINDS.find((k) => k.key === key);
}

/** A system question of this kind, if the key is one. */
export function systemField(kind: FormKind, key: string): SystemField | undefined {
  return kind.system.find((s) => s.key === key);
}

/** A system question as a question of a design (when a design lost it, it comes back with this). */
export function systemAsField(s: SystemField): FieldDef {
  return {
    key: s.key,
    label: s.label,
    type: s.type,
    required: s.alwaysRequired || undefined,
    options: s.linked ? [] : s.options,
    ...(s.table ? { table: s.table } : {}),
  };
}
