// Policies (docs/base-policies.md). Pure types and rules, shared by the server and the screens.
// A policy (or an opening page of the manual) has versions. Each version keeps its own number, title and parts: one part
// per section of the service, with its title as it was, so renaming a section never changes what was published. At most
// one version is a draft (not published); the one in force is the last published whose date has arrived.

import { cleanDoc, isEmptyDoc, type RichDoc } from "@/lib/rich-text/doc";

export type PolicyKind = "policy" | "opening";

/** A section every policy of the service has (the skeleton). */
export type Section = { id: string; title: string; sortOrder: number };

/** What a version says in one section. Opening pages have one part with no section. */
export type Part = { s: string | null; t: string; d: RichDoc };

export type Version = {
  id: string;
  policyId: string;
  /** "publish": a version (a draft while publishedAt is null). "review": reviewed without changes. */
  kind: "publish" | "review";
  /** null while it is a draft, and in reviews. */
  version: number | null;
  number: string;
  title: string;
  effectiveDate: string | null;
  changeNote: string;
  askTeam: boolean;
  tellFamilies: boolean;
  publishedAt: string | null;
  createdByName: string;
  createdAt: string;
};

export type Policy = {
  id: string;
  serviceId: string;
  kind: PolicyKind;
  number: string;
  title: string;
  nextReview: string | null;
  sortOrder: number;
  archived: boolean;
};

export type Note = {
  id: string;
  policyId: string;
  note: string;
  status: "pending" | "done" | "dismissed";
  createdBy: string | null;
  createdByName: string;
  createdAt: string;
  resolvedVersion: number | null;
};

export const NUMBER_MAX = 12;
export const TITLE_MAX = 150;
export const SECTION_MAX = 80;
export const SECTIONS_MAX = 20;
export const NOTE_MAX = 1000;
export const CHANGE_MAX = 500;
/** Families are told at least this many days before a change that matters to them (as in riskcare). */
export const NOTICE_DAYS = 14;
/** A review shows in "To review" this many days before its date. */
export const REVIEW_SOON_DAYS = 30;

export const USUAL_SECTIONS = ["Required by", "Purpose", "Policy", "Procedures", "Related policies and procedures", "Supporting documents"];
export const USUAL_OPENING = ["Introduction", "Vision", "Philosophy", "Definitions"];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const isDate = (s: unknown): s is string =>
  typeof s === "string" && DATE.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addYear(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const next = new Date(Date.UTC(y + 1, m - 1, d));
  // 29 February: the 28th of the next year.
  if (next.getUTCMonth() !== m - 1) next.setUTCDate(0);
  return next.toISOString().slice(0, 10);
}

export type ReviewState = "overdue" | "soon" | "ok" | null;

export function reviewState(nextReview: string | null, today: string): ReviewState {
  if (!nextReview) return null;
  if (nextReview <= today) return "overdue";
  return nextReview <= addDays(today, REVIEW_SOON_DAYS) ? "soon" : "ok";
}

/**
 * The Amendments of a version as they are shown: the day it was published (the day of the review that caused the change)
 * and what changed (Irene, 21/12/2026). From version 2 only: the first one, often loaded from a Word, has no such day
 * and its text already carries its own dates. `write` puts a date the way the person reads it.
 */
export function amendmentsOf(v: Pick<Version, "version" | "changeNote" | "publishedAt">, write: (date: string) => string): string {
  const note = v.changeNote.trim();
  if (!note || v.version === null || v.version < 2 || !v.publishedAt) return note;
  return `Reviewed ${write(v.publishedAt)}: ${note}`;
}

export type ReviewReason = "Overdue" | "Due soon" | "Has notes" | "Draft open" | "AI review pending";

/**
 * Why a published policy is in To review. Also a draft not published and an AI review with suggestions nobody has looked
 * at (Irene, 10/12/2026). The tab and its count use this, so they always agree.
 */
export function reviewReasons(x: { review: ReviewState; notes: number; draft: boolean; aiPending: boolean }): ReviewReason[] {
  const out: ReviewReason[] = [];
  if (x.review === "overdue") out.push("Overdue");
  if (x.review === "soon") out.push("Due soon");
  if (x.notes) out.push("Has notes");
  if (x.draft) out.push("Draft open");
  if (x.aiPending) out.push("AI review pending");
  return out;
}

/** The versions of one policy: the draft, the one in force today and the one that is waiting for its day. */
export function standingOf(versions: Version[], today: string) {
  const published = versions
    .filter((v) => v.kind === "publish" && v.publishedAt !== null)
    .sort((a, b) => (b.version ?? 0) - (a.version ?? 0));
  const latest = published[0] ?? null;
  const inForce = published.find((v) => (v.effectiveDate ?? "") <= today) ?? null;
  const upcoming = latest && latest !== inForce ? latest : null;
  const draft = versions.find((v) => v.kind === "publish" && v.publishedAt === null) ?? null;
  return { draft, inForce, upcoming, latest };
}

/** "1.2" before "1.10"; without a number, by title, at the end. */
export function byNumber(a: { number: string; title: string }, b: { number: string; title: string }): number {
  if (!a.number !== !b.number) return a.number ? -1 : 1;
  return (
    a.number.localeCompare(b.number, undefined, { numeric: true }) || a.title.localeCompare(b.title, undefined, { numeric: true })
  );
}

export const labelOf = (p: { number: string; title: string }) => (p.number ? `${p.number} ${p.title}` : p.title);

/** The boxes to write a policy in: one per section of the service, with what is already written. */
export function sectionsToEdit(kind: PolicyKind, sections: Section[], written: Part[]): { s: string | null; t: string; d: RichDoc | null }[] {
  if (kind === "opening") return [{ s: null, t: "", d: written[0]?.d ?? null }];
  const boxes: { s: string | null; t: string; d: RichDoc | null }[] = sections.map((s) => ({
    s: s.id,
    t: s.title,
    d: written.find((p) => p.s === s.id)?.d ?? null,
  }));
  // Text in a section that is no longer in the skeleton is not lost: it stays at the end.
  for (const p of written) if (!sections.some((s) => s.id === p.s)) boxes.push({ s: p.s, t: p.t, d: p.d });
  return boxes;
}

/** The parts as they may be saved or drawn: known text only, one per section, empty ones left out. */
export function cleanParts(raw: unknown): Part[] {
  const out: Part[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(raw) ? raw.slice(0, SECTIONS_MAX + 5) : []) {
    const p = item as { s?: unknown; t?: unknown; d?: unknown };
    const s = typeof p?.s === "string" ? p.s : null;
    const t = typeof p?.t === "string" ? p.t.trim().slice(0, SECTION_MAX) : "";
    const key = s ?? t;
    if (seen.has(key)) continue;
    const { doc } = cleanDoc(p?.d, "no-pictures/", { document: true });
    if (isEmptyDoc(doc)) continue;
    seen.add(key);
    out.push({ s, t, d: doc });
  }
  return out;
}
