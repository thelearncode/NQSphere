import type { Guide } from "@/lib/procedures/types";

// How Daily Routine works, in plain words, for Governance > Procedures (docs/base-procedimientos.md and
// docs/base-daily-routine.md, NQSphere; Irene, 18/12/2026: every menu of Care has its procedure, with why and diagram).
// WHOEVER CHANGES DAILY ROUTINE CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its procedure is
// told there is a change and decides.

const WHERE = "Care > Daily Routine";
const EDUCATOR = "The educator of the children (her assistant and relief can read it, not write)";

export function dailyRoutineGuide(): Guide {
  return {
    key: "daily-routine",
    title: "Daily Routine",
    area: "Care",
    intro:
      "How the day of each child is written down while it happens: who is in, what they eat and drink, nappies, sleep, care and health. " +
      "The family reads it the same day.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    steps: [
      {
        key: "here",
        title: "Mark who is here today",
        why:
          "The record is made child by child, so it starts by saying which children came. It also says who cared for each one that day, " +
          "and a child is with one educator at a time, so nobody writes on a child that is not hers.",
        who: EDUCATOR,
        where: `${WHERE}, "Who's here"`,
        does: [
          "Open today. The children of your \"Cared for by\" for that day of the week come already ticked.",
          "Untick the child who did not come, and tick one who came and is not on the list.",
          "If a child is already with another educator that day: the window says who. They are not ticked twice.",
          "If you forgot to mark a child on a past day: open that day, \"Here that day\" and change it.",
        ],
        then: "The children of the day appear in every section. A child with entries can no longer be unticked.",
      },
      {
        key: "write",
        title: "Write what happens, when it happens",
        why:
          "A note written in the moment is right. A note written at the end of the day, from memory, is not. The family wants to know how the day went, and if something is wrong with a child, the educator who writes it sees it first.",
        who: EDUCATOR,
        where: `${WHERE}, the sections of the day (Meals, Nappy Changes, Drinks, Personal Care, Health, Notes)`,
        does: [
          "Open the section, tick the children and press the answer. One tap writes one row for each child, with the time of the clock (the clock button).",
          "Meals: the meal and the food come from the Weekly Menu. Write how much each child ate and a comment if needed. The allergies of the child are shown next to their name.",
          'If there is no published menu for that meal, or today\'s is different: "Change menu". It publishes only today\'s menu. Without a menu the meal can\'t be saved.',
          'In Health, if a child is unwell: answer "What did you notice?".',
          'Once a day for each child: "Day details" (dropped off by, collected by).',
        ],
        then: "The row goes into the list of the day, the last one first. The family reads it.",
      },
      {
        key: "sleep",
        title: "Watch the children who sleep",
        why:
          "A child who sleeps must be seen at regular times: position, breathing and colour. The check is written at the moment, so the record shows that it was done and when.",
        who: EDUCATOR,
        where: `${WHERE}, Sleep`,
        does: [
          'Write "Fell asleep" for each child. They appear in "Asleep now" with the time and how long.',
          'Press "Check" for a child, or "Check all asleep" for all of them: the answers come as "all well" and you only change what is not. The check is saved with the time.',
          'If the time of the next check passes: "Check due" appears in orange (the base is every 10 minutes; the service can change it).',
          'When the child wakes: "Woke up".',
        ],
        then: "The sleep is a row with its checks. The family sees how many checks there were.",
      },
      {
        key: "fix",
        title: "Correct a mistake",
        why:
          "A wrong row misleads the family and the next educator. It can be corrected, but not hidden: the parents see that the row was changed, so they never read different data without knowing why.",
        who: "The educator, the coordinator or who manages the team",
        where: `${WHERE}, the pencil of the row`,
        does: [
          'Press the pencil: "Change the entry". Change the time, the answers or the child\'s comment.',
          "If the row should not exist: \"Delete\". The parents stop seeing it; the team keeps it, marked as deleted.",
          "On a past day: add what was forgotten, writing its time by hand.",
        ],
        then: 'The row says "Edited" to the parents. The window keeps who changed it, when and what it said before.',
      },
      {
        key: "family",
        title: "The family reads the day",
        why:
          "The parents are not at the service. Reading the day, with its times, is how they know their child was cared for and what to expect at home.",
        who: "The parents",
        where: `${WHERE}, the day`,
        does: [
          "They choose the child (if they have more than one) and read the day as a timeline.",
          'They see "Edited" on a row that was changed.',
          'They use the arrows and the calendar, or "Past days", for other days.',
        ],
        then: "Nothing to do. If something worries them, they talk to the educator.",
      },
      {
        key: "team",
        title: "Look at the days of the team",
        why:
          "The coordinator answers for the quality of the care, and she can only do it if she can see what is being written, day by day, and correct it when the educator cannot.",
        who: "The coordinator, or who manages the team",
        where: `${WHERE}, the list of days`,
        does: [
          "Read the list of days (Day, Child, Educator, Entries, Last entry), of the last 30 days.",
          "Open a day: it is the same board as the educator's. Choose the educator if there is more than one.",
          "If you can edit that educator's day: change what is needed. If not, you can only read it.",
        ],
        then: "What the coordinator changes keeps who and what it said before.",
      },
    ],
    flow: [
      {
        start: "The children of the day come in",
        items: [
          { step: "here" },
          { step: "write" },
          {
            ask: "Is the meal in the Weekly Menu?",
            down: "Yes",
            side: "No",
            sideBox: 'Press "Change menu" and publish today\'s menu',
            to: "rejoin",
          },
          { box: "Save how much each child ate" },
          { step: "sleep" },
          { ask: "Has the child woken up?", down: "Yes", side: "No: check again", to: "back", back: "sleep" },
          { box: '"Woke up": the time is saved' },
        ],
      },
      {
        start: "A row is wrong",
        items: [
          { step: "fix" },
          {
            ask: "Should the row exist?",
            down: "Yes",
            side: "No",
            sideBox: "Delete it: the parents stop seeing it; the team keeps it",
            to: "end",
          },
          { box: 'Change it: the parents see it marked "Edited"' },
        ],
      },
      { start: "The family wants to know how the day went", items: [{ step: "family" }] },
      {
        start: "The coordinator looks at the day of an educator",
        items: [
          { step: "team" },
          {
            ask: "Can she edit that educator's day?",
            down: "Yes",
            side: "No",
            sideBox: "She can read it, not change it",
            to: "end",
          },
          { box: "She changes what is needed: it keeps who and what it said before" },
        ],
      },
    ],
  };
}
