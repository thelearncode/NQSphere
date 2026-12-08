// Training (Irene, 08/12/2026; docs/base-training.md): what the service asks for is one thing, how it is met another.
// "Active supervision" is met with OUR course or with a certificate from outside, and it lasts the same. Pure: used by
// My Training, Training, Courses and To do.

import { standingOf as courseStandingOf, STATUS, typeOf, type Enrolment } from "@/lib/courses/standing";
import { expiryFrom, standingOf, type DocException, type DocumentType, type TeamDocument } from "@/lib/documents/types";
import { itemUrgency, personItems, ruleOfType, type DocItem } from "@/lib/documents/view";

/** Our courses completed, as certificates of the training that asks for them. The enrolments of ONE person. */
export function courseRecords(types: DocumentType[], enrolments: Enrolment[]): TeamDocument[] {
  return types.flatMap((t) =>
    enrolments
      .filter((e) => t.courseId && e.courseId === t.courseId && e.completedOn)
      .map((e) => ({
        id: e.id,
        area: "training" as const,
        provider: null,
        course: { courseId: e.courseId, enrolmentId: e.id },
        personId: e.userId,
        typeId: t.id,
        name: null,
        number: null,
        issuedOn: e.completedOn,
        expiresOn:
          t.expiry === "period" && t.periodValue && t.periodUnit ? expiryFrom(e.completedOn!, t.periodValue, t.periodUnit) : null,
        files: [],
        status: "confirmed" as const,
        uploadedBy: null,
        uploadedByName: "",
        createdAt: `${e.completedOn}T12:00:00Z`,
        checkedByName: null,
        checkedAt: null,
        comment: null,
      })),
  );
}

export type CourseInfo = { id: string; title: string; renewalMonths: number | null };

/** The months a training with a fixed time lasts; null when it has none. */
export const periodMonths = (t: Pick<DocumentType, "expiry" | "periodValue" | "periodUnit">) =>
  t.expiry === "period" && t.periodValue ? t.periodValue * (t.periodUnit === "years" ? 12 : 1) : null;

type Tone = "neutral" | "accent" | "ok" | "warn" | "bad";

export type TrainingLine = {
  key: string;
  name: string;
  /**
   * asked: it is in What we ask for. other: a certificate uploaded on its own. course: one of our courses taken or
   * assigned, which the list does not ask of this person.
   */
  kind: "asked" | "other" | "course";
  /** asked and other: the line of the engine of Documents (rule and uploads). */
  item: DocItem | null;
  courseId: string | null;
  /** "Compulsory (role)", "Compulsory (assigned)", both, or "Optional". */
  type: string;
  status: { label: string; tone: Tone };
  doneOn: string | null;
  validUntil: string | null;
  due: string | null;
  how: "course" | "certificate" | null;
  /** The time of our course being taken now. */
  open: Enrolment | null;
  /** Our course completed that has a certificate to see. */
  certificate: string | null;
  percent: number;
  /** The person has something to do about it. */
  pending: boolean;
};

export type LinesInput = {
  /** The training list of the service, archived ones too (they name what was uploaded before). */
  types: DocumentType[];
  /** This person's uploads of training. */
  uploads: TeamDocument[];
  exceptions: DocException[];
  /** Every time this person took one of our courses. */
  enrolments: Enrolment[];
  courses: CourseInfo[];
  roles: string[];
  today: string;
};

/** Everything of one person: what is asked, what else they did and our courses. What is pending comes first. */
export function trainingLines({ types, uploads, exceptions, enrolments, courses, roles, today }: LinesInput): TrainingLine[] {
  const items = personItems(types, [...uploads, ...courseRecords(types, enrolments)], roles, exceptions, today);
  const lines: TrainingLine[] = items.map((item) => {
    const { rule, standing: s } = item;
    const rows = rule.courseId ? enrolments.filter((e) => e.courseId === rule.courseId) : [];
    const open = rows.find((e) => e.completedOn === null) ?? null;
    const shown = s.current ?? s.waiting;
    const byHand = Boolean(open?.assignedBy);
    const status: TrainingLine["status"] = s.waiting
      ? { label: "To check", tone: "accent" }
      : s.sentBack
        ? { label: "Sent back", tone: "bad" }
        : open?.dueOn && open.dueOn < today && s.state !== "valid"
          ? STATUS.overdue
          : byHand && s.state === "valid"
            ? open?.startedAt
              ? STATUS.progress
              : STATUS.assigned
            : s.state === "valid"
              ? { label: item.other && !shown?.expiresOn ? "Completed" : "Valid", tone: "ok" }
              : s.state === "soon"
                ? STATUS.expiring
                : s.state === "expired"
                  ? STATUS.expired
                  : open?.startedAt
                    ? STATUS.progress
                    : rule.required
                      ? { label: "Missing", tone: "bad" }
                      : { label: "Not done", tone: "neutral" };
    return {
      key: item.key,
      name: rule.name,
      kind: item.other ? "other" : "asked",
      item,
      // A course the service no longer has can't be asked; what was done with it still counts.
      courseId: courses.some((c) => c.id === rule.courseId) ? rule.courseId : null,
      type: typeOf({
        byRole: rule.required && !item.onlyHer,
        assigned: byHand || Boolean(rule.required && item.onlyHer),
      }),
      status,
      doneOn: shown?.issuedOn ?? null,
      validUntil: shown?.expiresOn ?? null,
      due: open?.dueOn ?? null,
      how: shown ? (shown.course ? "course" : "certificate") : null,
      open,
      certificate: s.current?.course?.enrolmentId ?? null,
      percent: open?.percent ?? 0,
      pending: itemUrgency(item) !== null || (byHand && !s.waiting),
    };
  });

  // Certificates of a training no longer asked of this person (archived, their role changed): done is done.
  const asked = new Set(items.map((i) => i.key));
  for (const t of types) {
    const own = uploads.filter((d) => d.typeId === t.id);
    if (asked.has(t.id) || !own.length) continue;
    const s = standingOf(own, today, t.askDaysBefore, true);
    const shown = s.current ?? s.waiting;
    lines.push({
      key: t.id,
      name: t.name,
      kind: "other",
      item: { key: t.id, rule: { ...ruleOfType(t, false), acceptsCertificate: false }, standing: s, other: true },
      courseId: null,
      type: "Optional",
      status: s.waiting
        ? { label: "To check", tone: "accent" }
        : s.sentBack
          ? { label: "Sent back", tone: "bad" }
          : s.state === "expired"
            ? STATUS.expired
            : { label: shown?.expiresOn ? "Valid" : "Completed", tone: "ok" },
      doneOn: shown?.issuedOn ?? null,
      validUntil: shown?.expiresOn ?? null,
      due: null,
      how: shown ? "certificate" : null,
      open: null,
      certificate: null,
      percent: 0,
      pending: false,
    });
  }

  // Our courses the list does not cover for this person.
  const covered = new Set(lines.map((l) => l.courseId).filter(Boolean));
  for (const courseId of new Set(enrolments.map((e) => e.courseId))) {
    if (covered.has(courseId)) continue;
    const course = courses.find((c) => c.id === courseId);
    const rows = enrolments.filter((e) => e.courseId === courseId);
    const linked = types.find((t) => t.courseId === courseId && !t.archived);
    const s = courseStandingOf(
      rows,
      linked ? periodMonths(linked) : (course?.renewalMonths ?? null),
      today,
      linked?.askDaysBefore,
    );
    if (!s.status) continue;
    const assigned = Boolean(s.open && (s.open.assignedBy || s.open.dueOn));
    lines.push({
      key: `course-${courseId}`,
      name: (s.open ?? s.last)?.title ?? course?.title ?? "",
      kind: "course",
      item: null,
      // An archived or unpublished course can't be opened again.
      courseId: course ? courseId : null,
      type: typeOf({ byRole: false, assigned }),
      status: STATUS[s.status],
      doneOn: s.last?.completedOn ?? null,
      validUntil: s.validUntil,
      due: s.open?.dueOn ?? null,
      how: s.last ? "course" : null,
      open: s.open,
      certificate: s.last?.id ?? null,
      percent: s.open?.percent ?? 0,
      pending: Boolean(course) && assigned,
    });
  }

  return lines.sort(
    (a, b) =>
      Number(b.pending) - Number(a.pending) ||
      Number(a.type === "Optional") - Number(b.type === "Optional") ||
      a.name.localeCompare(b.name),
  );
}
