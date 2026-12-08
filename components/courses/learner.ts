import type { CourseApi, PolicyLinks } from "@/lib/courses/content";
import type { CourseProgress, UpdateProgress } from "@/lib/courses/progress";

/** What every block of a lesson gets from the course page. The preview of the editor will give its own. */
export type Learner = {
  courseId: string;
  /** path of a file -> link to see it. */
  urls: Record<string, string>;
  /** The policies in force of the service, for the "Policy" block. */
  policies: PolicyLinks;
  progress: CourseProgress;
  update: UpdateProgress;
  markDone: (blockId: string) => void;
  api: CourseApi;
};
