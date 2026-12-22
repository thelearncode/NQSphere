// What the screens of Documents get from the server: plain data, built from the list and the uploads
// (lib/documents/types.ts). Pure: used by the pages, the person file and To do.

import {
  isAskedOf,
  isRequiredOf,
  standingOf,
  urgencyOf,
  WARN_DAYS,
  type Area,
  type DocException,
  type DocStanding,
  type DocumentType,
  type ExpiryMode,
  type PendingDoc,
  type PeriodUnit,
  type TeamDocument,
} from "@/lib/documents/types";

/** The rule of a document, as the upload and check windows need it. Other documents: no rule, number allowed. */
export type DocRule = {
  typeId: string | null;
  area: Area;
  courseId: string | null;
  acceptsCertificate: boolean;
  /** Days before the expiry when it counts as about to expire. */
  warnDays: number;
  name: string;
  help: string;
  required: boolean;
  expiry: ExpiryMode;
  periodValue: number | null;
  periodUnit: PeriodUnit | null;
  askNumber: boolean;
  /** Details from an Excel while the file is still to come: shown as "Card to upload" and written in the upload window. */
  pending?: { number: string | null; expiresOn: string | null };
};

/** The rule of a type for one person: required or optional depends on her roles (or on how she was asked). */
export const ruleOfType = (t: DocumentType, required: boolean): DocRule => ({
  typeId: t.id,
  area: t.area,
  courseId: t.courseId,
  acceptsCertificate: !t.courseId || t.acceptsCertificate,
  warnDays: t.area === "training" ? t.askDaysBefore : WARN_DAYS,
  name: t.name,
  help: t.help,
  required,
  expiry: t.expiry,
  periodValue: t.periodValue,
  periodUnit: t.periodUnit,
  askNumber: t.askNumber,
});

export const ruleOfOther = (name: string, area: Area = "document"): DocRule => ({
  typeId: null,
  area,
  courseId: null,
  acceptsCertificate: true,
  warnDays: WARN_DAYS,
  name,
  help: "",
  required: false,
  expiry: "none",
  periodValue: null,
  periodUnit: null,
  askNumber: true,
});

/**
 * One line of a person's documents: a document asked for, or one other document. `onlyHer`: asked of her one by one
 * (an exception "add"), not by her roles.
 */
export type DocItem = { key: string; rule: DocRule; standing: DocStanding; other: boolean; onlyHer?: boolean };

/**
 * The documents of a person: what the service asks of her (by her roles and her exceptions, in the order of the list),
 * then her other documents. Documents she uploaded of a type no longer asked (archived, her role changed, an exception)
 * are left out here; they stay in the database.
 */
export function personItems(
  types: DocumentType[],
  docs: TeamDocument[],
  roles: string[],
  exceptions: DocException[],
  today: string,
  pending: PendingDoc[] = [],
  /** The conditions she meets (her professional details): for the documents asked only if. */
  flags: string[] = [],
): DocItem[] {
  const byType = new Map(exceptions.map((e) => [e.typeId, e]));
  const asked = types
    .filter((t) => isAskedOf(t, roles, byType.get(t.id)?.kind, flags))
    .map((t) => ({
      onlyHer: byType.get(t.id)?.kind === "add",
      key: t.id,
      rule: withPending(ruleOfType(t, isRequiredOf(t, roles, byType.get(t.id))), pending.find((p) => p.typeId === t.id)),
      standing: standingOf(
        docs.filter((d) => d.typeId === t.id),
        today,
        ruleOfType(t, false).warnDays,
        t.area === "training",
      ),
      other: false,
    }));
  const others = otherGroups(docs).map((group) => {
    const standing = standingOf(group, today);
    const name = (standing.current ?? standing.history[0]).name ?? "Document";
    return { key: group[0].id, rule: ruleOfOther(name, group[0].area), standing, other: true };
  });
  return [...asked, ...others];
}

/** Adds the details waiting for their file (only while the person has nothing confirmed for it). */
function withPending(rule: DocRule, pending: PendingDoc | undefined): DocRule {
  return pending ? { ...rule, pending: { number: pending.number, expiresOn: pending.expiresOn } } : rule;
}

/**
 * The other documents of a person, each with its corrections (the uploads that share its files: Correct details,
 * Irene, 05/12/2026). Oldest first inside a group; the key of the line is its first upload.
 */
export function otherGroups(docs: TeamDocument[]): TeamDocument[][] {
  const groups: TeamDocument[][] = [];
  const sorted = docs.filter((d) => d.typeId === null).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const d of sorted) {
    const paths = new Set(d.files.map((f) => f.path));
    const group = groups.find((g) => g.some((x) => x.files.some((f) => paths.has(f.path))));
    if (group) group.push(d);
    else groups.push([d]);
  }
  return groups;
}

/** What a document needs from its person, as To do says it. */
export const itemUrgency = (i: DocItem) => urgencyOf(i.standing, i.rule.required);

/** A cell of "By person". */
export type Cell = "valid" | "soon" | "bad" | "waiting" | "optional" | "na";

export function cellOf(item: DocItem | undefined): Cell {
  if (!item) return "na";
  const s = item.standing;
  if (s.waiting) return "waiting";
  if (s.sentBack) return "bad";
  if (s.state === "valid") return "valid";
  if (s.state === "soon") return "soon";
  if (s.state === "expired") return item.rule.required ? "bad" : "soon";
  return item.rule.required ? "bad" : "optional";
}

/** For who manages the exceptions of a person: what is not asked of her one by one, and what can be added. */
export type ExceptionView = {
  /** Asked by her roles, but not of her. */
  skipped: { typeId: string; name: string; byName: string; createdAt: string }[];
  /** Documents of the list she is not asked for now: can be asked of her one by one. */
  canAdd: { typeId: string; name: string }[];
};

export function exceptionView(
  types: DocumentType[],
  roles: string[],
  exceptions: DocException[],
  flags: string[] = [],
): ExceptionView {
  const active = types.filter((t) => !t.archived);
  const byType = new Map(exceptions.map((e) => [e.typeId, e]));
  return {
    skipped: active
      .filter((t) => byType.get(t.id)?.kind === "skip")
      .map((t) => ({ typeId: t.id, name: t.name, byName: byType.get(t.id)!.byName, createdAt: byType.get(t.id)!.createdAt })),
    canAdd: active
      .filter((t) => !isAskedOf(t, roles, byType.get(t.id)?.kind, flags) && byType.get(t.id)?.kind !== "skip")
      .map((t) => ({ typeId: t.id, name: t.name })),
  };
}

