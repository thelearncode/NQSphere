// Daily Routine: the lists a service chooses from in its design (docs/base-daily-routine.md, "NQSphere (10/12/2026)";
// Irene, 10/12/2026: "doy por bueno todo. haz la app"). Pure data, no imports: the forms engine (lib/forms/kinds.ts)
// and the screens use it.

/** The icons of sections and answers. The screens draw each key with a lucide icon (components/daily-routine/icons.tsx). */
export const ROUTINE_ICONS = [
  "utensils",
  "droplet",
  "droplet-off",
  "droplets",
  "triangle",
  "toilet",
  "cup",
  "glass",
  "milk",
  "bottle",
  "moon",
  "hand",
  "smile",
  "meh",
  "frown",
  "shirt",
  "bath",
  "thermometer",
  "sun",
  "refresh",
  "notes",
  "door",
  "book",
  "tree",
  "music",
  "palette",
  "bandage",
  "apple",
  "footprints",
  "puzzle",
  "pie-0",
  "pie-25",
  "pie-60",
  "pie-100",
] as const;

/**
 * The colours of the sections: the soft tones of riskcare (Irene, 29/11/2026: "marcar más el borde, y los registros
 * creados con un suave background de color"), plus slate and stone for the sections a service adds.
 */
export const ROUTINE_COLOURS = {
  sage: { fg: "#5E7F4E", bg: "#EEF3EA" },
  amber: { fg: "#9A6410", bg: "#FBF1DE" },
  eucalyptus: { fg: "#2F7470", bg: "#E5F1EF" },
  violet: { fg: "#6352A0", bg: "#EFEBF8" },
  rose: { fg: "#9C4A70", bg: "#F8EAF0" },
  terracotta: { fg: "#A5573A", bg: "#F8EBE4" },
  sand: { fg: "#7E6A45", bg: "#F3EEE3" },
  slate: { fg: "#3F6A8A", bg: "#E7EFF5" },
  stone: { fg: "#5F5E5A", bg: "#F1F0EC" },
} as const;
export type RoutineColour = keyof typeof ROUTINE_COLOURS;
export const ROUTINE_COLOUR_KEYS = Object.keys(ROUTINE_COLOURS) as RoutineColour[];

/**
 * The ways a section adds what happened (one per section):
 *   - tick: tick the children, one tap makes one entry per child with the same answers;
 *   - child: one row per child: each child gets its own answer to the FIRST "One choice" question (how much they ate),
 *     the other questions are the same for all;
 *   - sleep: fell asleep, checks every few minutes, woke up (only the Sleep section);
 *   - check: the questions of each sleep check (only the Sleep check section, not a button of the board);
 *   - day: once a day per child, no clock (Day details).
 */
export const ROUTINE_WAYS = [
  { key: "tick", label: "Tick the children, one tap", help: "One entry per ticked child, with the same answers." },
  { key: "child", label: "One row per child", help: "Each child gets their own answer to the first one-choice question." },
  { key: "sleep", label: "Start and end, with checks", help: "Fell asleep, sleep checks every few minutes, woke up.", lockedOnly: true },
  { key: "check", label: "Each sleep check", help: "The questions of every sleep check.", lockedOnly: true },
  { key: "day", label: "Once a day per child", help: "One set of answers per child and day, no clock." },
] as const;
export type RoutineWay = (typeof ROUTINE_WAYS)[number]["key"];

/** The sections the app needs (with a lock): they can be renamed, turned off and get questions; not removed, and their
 *  way of adding can't change. */
export const MEALS_SECTION = "meals";
export const SLEEP_SECTION = "sleep";
export const CHECK_SECTION = "sleep_check";
export const ROUTINE_LOCKED = [
  { key: MEALS_SECTION, title: "Meals & Food", how: "child", help: "The meal comes from the Weekly Menu: its meals are the meals of this service." },
  { key: SLEEP_SECTION, title: "Sleep & Rest", how: "sleep", help: "Fell asleep and woke up are the times of the entry. Checks every few minutes while asleep." },
  { key: CHECK_SECTION, title: "Sleep check", how: "check", help: "Asked at every sleep check. The first answer of each question comes ticked." },
] as const;

/** Minutes between sleep checks: the base and the limits. */
export const CHECK_EVERY = { base: 10, min: 5, max: 60 } as const;
