import "server-only";
import { createClient } from "@/lib/supabase/server";
import { cleanCourse } from "./clean";
import { courseFolder } from "./scope";
import { topicKey, topicsOf } from "./topics";

/** The policy topics the NQSphere courses name, each once. Read by who makes those courses or sets up services. */
export async function platformTopics(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, course_versions(number, content)")
    .is("service_id", null)
    .is("archived_at", null);
  if (error) {
    console.error("Could not read the topics of the courses:", error.message);
    return [];
  }
  const found = new Map<string, string>();
  for (const row of (data ?? []) as { id: string; course_versions: { number: number; content: unknown }[] }[]) {
    // The published ones and the draft: a topic can be linked before the course is published.
    for (const version of row.course_versions) {
      const { content } = cleanCourse(version.content, {}, courseFolder(null, row.id));
      for (const topic of topicsOf(content)) if (topicKey(topic)) found.set(topicKey(topic), topic.trim());
    }
  }
  return [...found.values()].sort((a, b) => a.localeCompare(b));
}
