import "server-only";
import { getCurrentUser, hasAuth, type CurrentUser } from "@/lib/auth/current-user";
import { signPaths } from "@/lib/files/sign";
import { createClient } from "@/lib/supabase/server";
import { cleanCourse, filePaths } from "./clean";
import type { PolicyLinks } from "./content";
import type { CourseDraft } from "./kinds";
import { policyLinks } from "./policy-links";
import { platformTopics } from "./topic-read";
import { COURSE_SCOPES, courseFolder, isCourseId, type CourseScope } from "./scope";

// What the people who MAKE courses read: the list and the draft with its right answers. RLS gives the keys only to them.

export type ManageRow = {
  id: string;
  title: string;
  /** changes: published, with a newer draft that learners don't see yet. */
  status: "draft" | "published" | "changes";
  /** The last published version; 0 when never published. */
  published: number;
  lessons: number;
  updatedAt: string;
  archived: boolean;
};

type Version = {
  number: number;
  content: unknown;
  revision: number;
  published_at: string | null;
  updated_at: string;
  course_version_keys?: { keys: unknown } | { keys: unknown }[] | null;
};
type Row = { id: string; service_id: string | null; archived_at: string | null; course_versions: Version[] };

/** Who may change this course: NQSphere's, the platform code; a service's, its own people with theirs. */
export function mayEditCourse(me: CurrentUser | null, serviceId: string | null): boolean {
  if (serviceId === null) return hasAuth(me, COURSE_SCOPES.platform.manageCode);
  return me?.service?.id === serviceId && hasAuth(me, COURSE_SCOPES.service.manageCode);
}

const newest = (row: Row) => [...row.course_versions].sort((a, b) => b.number - a.number)[0];
const published = (row: Row) =>
  row.course_versions.filter((v) => v.published_at !== null).sort((a, b) => b.number - a.number)[0];

/** null: the tables could not be read (the SQL of the courses has not been run yet). */
export async function listForManage(scope: CourseScope): Promise<ManageRow[] | null> {
  const me = await getCurrentUser();
  const serviceId = scope === "platform" ? null : (me?.service?.id ?? null);
  if (scope === "service" && !serviceId) return [];
  const supabase = await createClient();
  const query = supabase
    .from("courses")
    .select("id, service_id, archived_at, course_versions(number, content, revision, published_at, updated_at)");
  const { data, error } = await (serviceId ? query.eq("service_id", serviceId) : query.is("service_id", null));
  if (error) {
    console.error("Could not read the courses:", error.message);
    return null;
  }
  return ((data ?? []) as Row[])
    .flatMap((row) => {
      const last = newest(row);
      if (!last) return [];
      const { content } = cleanCourse(last.content, {}, courseFolder(row.service_id, row.id));
      const live = published(row)?.number ?? 0;
      return [
        {
          id: row.id,
          title: content.title || "Untitled course",
          status: !live ? "draft" : last.published_at ? "published" : "changes",
          published: live,
          lessons: content.chapters.reduce((sum, c) => sum + c.lessons.length, 0),
          updatedAt: last.updated_at,
          archived: row.archived_at !== null,
        } satisfies ManageRow,
      ];
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export type EditableCourse = {
  courseId: string;
  folder: string;
  draft: CourseDraft;
  /** Goes with every save: if somebody else saved in between, the save is refused. */
  revision: number;
  /** The version being written: the draft's, or the next one. */
  version: number;
  published: number;
  hasDraft: boolean;
  urls: Record<string, string>;
  /** The policies a "Policy" block can link to; null: this course can't (NQSphere's, or a service without them). */
  policies: PolicyLinks | null;
  /** NQSphere's courses name a topic instead: the ones already used, to write them the same way. */
  topics: string[] | null;
  /** How often it has to be done again; null: never. Not part of a version: changing it changes every certificate. */
  renewalMonths: number | null;
};

export async function readForEdit(scope: CourseScope, courseId: string): Promise<EditableCourse | null> {
  if (!isCourseId(courseId)) return null;
  const me = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select(
      "id, service_id, archived_at, course_versions(number, content, revision, published_at, updated_at, course_version_keys(keys))",
    )
    .eq("id", courseId)
    .maybeSingle();
  if (error) throw new Error(`Could not read the course: ${error.message}`);
  const row = data as Row | null;
  if (!row || !mayEditCourse(me, row.service_id) || (row.service_id === null) !== (scope === "platform")) return null;
  const last = newest(row);
  if (!last) return null;
  const folder = courseFolder(row.service_id, row.id);
  const keys = Array.isArray(last.course_version_keys) ? last.course_version_keys[0] : last.course_version_keys;
  const draft = cleanCourse(last.content, keys?.keys, folder);
  const live = published(row)?.number ?? 0;
  const hasDraft = last.published_at === null;
  // Apart, so the editor still opens before its column exists.
  const { data: renewal } = await supabase.from("courses").select("renewal_months").eq("id", courseId).maybeSingle();
  return {
    renewalMonths: (renewal?.renewal_months as number | null | undefined) ?? null,
    courseId: row.id,
    folder,
    draft,
    revision: Math.max(...row.course_versions.map((v) => v.revision)),
    version: hasDraft ? last.number : last.number + 1,
    published: live,
    hasDraft,
    urls: await signPaths(folder, filePaths(draft.content)),
    policies: row.service_id ? await policyLinks() : null,
    topics: row.service_id ? null : await platformTopics(),
  };
}
