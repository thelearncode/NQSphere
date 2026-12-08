import type { Block, Course, PolicyLinks } from "./content";

// A NQSphere course can't point at one policy: every service has its own. Its "Policy" block says what it is about
// ("Sleep and rest") and each service sees its own policy there (docs/base-cursos.md, "Cursos y policies"). Pure.

export const topicKey = (topic: string) => topic.trim().toLowerCase().replace(/\s+/g, " ");

/** The policy of a service for a topic: the one chosen for it, else the one whose title says it. "" when none. */
export function policyForTopic(topic: string, chosen: Record<string, string>, policies: PolicyLinks): string {
  const key = topicKey(topic);
  if (!key) return "";
  const picked = chosen[key];
  if (picked && policies[picked]) return picked;
  return Object.entries(policies).find(([, label]) => topicKey(label).includes(key))?.[0] ?? "";
}

/** The topics the Policy blocks of a course ask for. */
export function topicsOf(course: { chapters: Course["chapters"] }): string[] {
  return course.chapters.flatMap((c) =>
    c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.kind === "policy" && b.topic ? [b.topic] : []))),
  );
}

/** The course as a service reads it: each topic turned into its own policy. */
export function withPolicies(course: Course, chosen: Record<string, string>, policies: PolicyLinks): Course {
  const resolve = (b: Block): Block =>
    b.kind === "policy" && b.topic ? { ...b, policyId: policyForTopic(b.topic, chosen, policies) } : b;
  return {
    ...course,
    chapters: course.chapters.map((c) => ({
      ...c,
      lessons: c.lessons.map((l) => ({ ...l, blocks: l.blocks.map(resolve) })),
    })),
  };
}
