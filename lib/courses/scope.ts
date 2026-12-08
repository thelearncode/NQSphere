import { AUTH } from "@/lib/auth/codes";

// A course belongs to a service or to NQSphere (the master's, to sell later). The same list and the same editor serve
// both (docs/base-cursos.md, point 9); this is all that changes between them. Pure: server and browser.

export type CourseScope = "service" | "platform";

export const COURSE_SCOPES = {
  service: { manageCode: AUTH.PEOPLE_COURSES_MANAGE, manageHref: "/people/courses/manage" },
  platform: { manageCode: AUTH.PLATFORM_COURSES_MANAGE, manageHref: "/platform/courses" },
} as const;

/** The folder of a course in the private bucket. The first folder is the service ("platform" for NQSphere's). */
export const courseFolder = (serviceId: string | null, courseId: string) => `${serviceId ?? "platform"}/courses/${courseId}/`;

export const isCourseId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
