import type { Guide } from "@/lib/procedures/types";

// How the Weekly Menu works, in plain words, for Governance > Procedures (docs/base-procedimientos.md and
// docs/base-weekly-menu.md, NQSphere; Irene, 18/12/2026: every menu of Care has its procedure, with why and diagram).
// WHOEVER CHANGES THE WEEKLY MENU CHANGES THIS TEXT IN THE SAME THREAD: a service that already published its procedure
// is told there is a change and decides.

const WHERE = "Care > Weekly Menu";
const EDUCATOR = "The educator (each educator has her own menu)";

export function weeklyMenuGuide(): Guide {
  return {
    key: "weekly-menu",
    title: "Weekly Menu",
    area: "Care",
    intro:
      "How the menu of each educator is planned, published for the families and changed during the week. " +
      "The families, and whoever works with the educator, read what is published, and the service can display it.",
    roles: ["SERVICE_ADMIN", "COORDINATOR", "EDUCATOR"],
    steps: [
      {
        key: "plan",
        title: "Plan the week",
        why:
          "A menu planned ahead is a balanced one, and the educator can check it against what each child can and can't eat. " +
          "The regulations ask the service to display the weekly menu, and the families want to know what their child will eat.",
        who: EDUCATOR,
        where: `${WHERE}, the week`,
        does: [
          "Open the week (use the arrows for another one). The table has the meals in rows and the days of care in columns. Write straight into each box.",
          'The days come from the "Days of care" of your file in The Team. Saturday and Sunday are added for one week only if needed.',
          'If a day is a holiday: "No care this day". The families see "No care" and nothing is asked of you.',
          'To save time: "Same every day", "Copy this day to…" or "Copy another week" (all of it, or only the empty boxes).',
          '"Food needs of your children" shows, above the table, the allergies and diets of your children. Check the menu against them: the app does not.',
          'If you need ideas: the flag "Dietary guidelines" and the Australian Guide to Healthy Eating.',
          '"Save draft" keeps what you wrote. Only you see a draft.',
        ],
        then: "The week is a draft, ready to publish.",
      },
      {
        key: "publish",
        title: "Publish it",
        why:
          "Until it is published the families, the coordinator and the educators who work with you can't see it. Publishing is the moment you commit to what the children will eat.",
        who: EDUCATOR,
        where: `${WHERE}, "Publish"`,
        does: [
          'If a meal is marked "Required": it has to be written on every day of care before you can publish.',
          'Press "Publish". The families read the week.',
          'To display it at the service: "Print to display". The sheet has no names of children.',
          "If you forget: from Friday, \"Menu for next week not published\" appears in your To do (orange, due Monday). If today has no menu, it is red in To do, and a window opens when you come in until you publish.",
        ],
        then: "The families, the coordinator and the educators who work with you can read it.",
      },
      {
        key: "change",
        title: "Change it during the week",
        why:
          "Menus change: the delivery did not come, a child has a new allergy. The families must be able to see what was planned and what changed, so they are never surprised.",
        who: EDUCATOR,
        where: `${WHERE}, the week; or Care > Daily Routine, "Change menu"`,
        does: [
          'Write the change in the box. It turns yellow: "Parents still see: …". "Put back" returns what the families still see.',
          'If the week is already published: "Publish changes". A window, "Change this week\'s menu?", shows each day that changes.',
          'To change only today\'s meal while you write the Daily Routine: "Change menu". It publishes only today.',
          "If you go back to what was planned at the start of the week: the mark disappears.",
        ],
        then: 'The families read "Changed from: …", "Removed: …" or "Added" under the meal. You see the same marks.',
      },
      {
        key: "read",
        title: "Read the menus",
        why:
          "The family decides what to bring and what to do at home from what is published. The coordinator can only answer for the menus if she sees them, and the assistant and the relief educator have to serve what the educator planned.",
        who: "The parents, the coordinator, and the assistant and the relief educator",
        where: WHERE,
        does: [
          "The parents choose the week and read the days. If their child has two educators, there is one menu for each.",
          'The coordinator reads the list of menus of her educators (Week, Educator, Status, Meals, Published, Changes in the week) and opens one as the parents read it.',
          'The assistant and the relief educator read the menus of the educators they work with: they cannot change them.',
        ],
        then: 'A week that is not published shows as "Not published" in the list of the coordinator.',
      },
    ],
    flow: [
      {
        start: "A new week of menus",
        items: [
          { step: "plan" },
          {
            ask: "Does a child have an allergy or a diet?",
            down: "No",
            side: "Yes",
            sideBox: "Check the menu against it: the app does not",
            to: "rejoin",
          },
          { box: "Write the meals; copy a day or a week if it helps" },
          { box: '"Save draft": only you see it' },
          { step: "publish" },
          { box: "The families read it. Print it to display at the service" },
        ],
      },
      {
        start: "Something changes during the week",
        items: [
          { step: "change" },
          {
            ask: "Is the week already published?",
            down: "Yes",
            side: "No",
            sideBox: "Change the draft and publish it",
            to: "end",
          },
          { box: '"Publish changes": the families see "Changed from", "Added" or "Removed"' },
        ],
      },
      { start: "The families and the team want to see the menu", items: [{ step: "read" }] },
    ],
  };
}
