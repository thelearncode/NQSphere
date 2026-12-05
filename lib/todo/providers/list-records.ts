import "server-only";
import { formatDate } from "@/lib/date-format";
import { isEmpty, recordName } from "@/lib/forms/answers";
import { ADULT_AGE, ageOn, birthdayAt, daysBetween, expiryOf, expiryState, expiryText, WARN_DAYS } from "@/lib/forms/dates";
import { effectiveForm, storedAnswers } from "@/lib/forms/read";
import { recordKind } from "@/lib/forms/records";
import type { Answers, FieldDef, FormContent } from "@/lib/forms/types";
import type { TodoContext, TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the dates of the masters that are a list per person (docs/base-transport.md point 4 and
// docs/base-other-adults.md point 6; Irene, 05/12/2026: "Sí, construye"). ONE source for all of them, from their designs,
// without code per master:
//   - A date question that expires ("Does it expire?"): orange 30 days before, red once expired.
//   - Questions shown only at 18 or older (a WWC) that are required and not answered: orange 30 days before the
//     birthday, red once 18.
// The owner: one row per thing, with Open. Her coordinators and who manages the team: only what is red, ONE row per
// educator and master, which opens it in her file. Her assistant and her reliefs: nothing (they don't see
// her records). Archived records never warn.

type Spec = { kind: string; entryKey: string; path: string; label: string };

/** The masters that are a list. Transport has two (vehicles and car seats) on one screen: one row per educator. */
const LISTS: Spec[] = [
  { kind: "animals", entryKey: "animals", path: "animals", label: "Animals" },
  { kind: "other_adults", entryKey: "other-adults", path: "other-adults", label: "Other Adults" },
  { kind: "digital_devices", entryKey: "digital-devices", path: "digital-devices", label: "Digital Devices" },
  { kind: "vehicles", entryKey: "transport", path: "transport", label: "Transport" },
  { kind: "car_seats", entryKey: "transport", path: "transport", label: "Transport" },
];

type Issue = { urgency: "red" | "orange"; title: string; detail: string; due: string };

/** The questions of a design that can warn: the dates that expire, and the required ones only shown at 18 or older. */
function warners(content: FormContent) {
  const fields = content.sections.flatMap((s) => s.fields);
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const expiring = fields.filter((f) => f.type === "date" && f.expires);
  const forAdults = new Map<string, FieldDef[]>();
  for (const f of fields) {
    const target = f.showIf && byKey.get(f.showIf.field);
    if (f.required && target?.type === "date" && f.showIf?.equals === "18_or_older") {
      forAdults.set(target.key, [...(forAdults.get(target.key) ?? []), f]);
    }
  }
  return { expiring, forAdults, byKey };
}

function issuesOf(
  answers: Answers,
  name: string,
  w: ReturnType<typeof warners>,
  today: string,
  fmt: (d: string) => string,
): Issue[] {
  const issues: Issue[] = [];
  for (const [birthKey, needed] of w.forAdults) {
    const birth = answers[birthKey];
    if (typeof birth !== "string") continue;
    const age = ageOn(birth, today);
    const at = birthdayAt(birth, ADULT_AGE);
    const missing = needed.filter((f) => isEmpty(answers[f.key])).map((f) => f.label);
    if (age === null || !at || missing.length === 0) continue;
    if (age >= ADULT_AGE) {
      issues.push({ urgency: "red", title: `${name} is ${ADULT_AGE} or older: details missing`, detail: `Add: ${missing.join(", ")}`, due: at });
    } else if (daysBetween(today, at) <= WARN_DAYS) {
      issues.push({ urgency: "orange", title: `${name} turns ${ADULT_AGE} on ${fmt(at)}`, detail: `Add: ${missing.join(", ")}`, due: at });
    }
  }
  for (const f of w.expiring) {
    const expiry = expiryOf(f, answers[f.key]);
    // A question for adults that is not shown yet (under 18) does not warn.
    const cond = f.showIf;
    if (!expiry || (cond && cond.equals === "18_or_older" && typeof answers[cond.field] === "string" && (ageOn(answers[cond.field] as string, today) ?? 0) < ADULT_AGE)) continue;
    const st = expiryState(expiry, today);
    if (st.state === "ok") continue;
    issues.push({
      urgency: st.state === "expired" ? "red" : "orange",
      title: `${name}: ${f.label} ${st.state === "expired" ? "expired" : "expires soon"}`,
      detail: `${fmt(expiry)} · ${expiryText(st)}`,
      due: expiry,
    });
  }
  return issues;
}

type Row = { id: string; owner: string; answers: unknown };

async function readRows(ctx: TodoContext, spec: Spec, mine: boolean) {
  const rk = recordKind(spec.kind);
  const service = ctx.user.service;
  if (!rk?.list || !service) return null;
  const form = await effectiveForm(spec.kind, service.id);
  const w = warners(form.content);
  if (w.expiring.length === 0 && w.forAdults.size === 0) return null;
  const owner = rk.list.ownerColumn;
  let query = ctx.supabase.from(rk.table).select(`id, owner:${owner}, answers`).is("archived_at", null);
  query = mine ? query.eq(owner, ctx.user.id) : query.neq(owner, ctx.user.id);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as unknown as Row[], w, shape: rk.list };
}

const fmtOf = (ctx: TodoContext) => (d: string) => formatDate(d, ctx.user.profile.dateFormat ?? "dd/mm/yyyy", ctx.timeZone);

/** Her own records: one row per thing. */
function mineTodo(spec: Spec): TodoProvider {
  return {
    key: `dates-${spec.kind}`,
    entryKey: spec.entryKey,
    async load(ctx) {
      const read = await readRows(ctx, spec, true);
      if (!read) return [];
      const fmt = fmtOf(ctx);
      return read.rows.flatMap((r) => {
        const answers = storedAnswers(r.answers);
        const name = recordName(answers, read.shape.nameKey, read.shape.lastNameKey) || "(no name)";
        return issuesOf(answers, name, read.w, ctx.today, fmt).map(
          (issue, n): TodoItem => ({
            id: `dates-${spec.kind}:${r.id}:${n}`,
            urgency: issue.urgency,
            title: issue.title,
            detail: issue.detail,
            action: "Open",
            href: `/master-data/${spec.path}?open=${r.id}`,
            due: issue.due,
          }),
        );
      });
    },
  };
}

/**
 * Her coordinators and who manages the team: only what is red, one row per educator and master. Only educators the
 * person logged in may change (public.team_record_access = edit): not who only sees them.
 */
export const teamDatesTodo: TodoProvider = {
  key: "team-dates",
  entryKey: "the-team",
  async load(ctx) {
    const fmt = fmtOf(ctx);
    const reads = await Promise.all(LISTS.map(async (spec) => ({ spec, read: await readRows(ctx, spec, false) })));
    const red = new Map<string, { spec: Spec; owner: string; n: number; due: string; adults: boolean }>();
    for (const { spec, read } of reads) {
      if (!read) continue;
      for (const r of read.rows) {
        const answers = storedAnswers(r.answers);
        const issues = issuesOf(answers, "", read.w, ctx.today, fmt).filter((i) => i.urgency === "red");
        if (issues.length === 0) continue;
        // By screen, not by kind: vehicles and car seats of one educator are one row (docs/base-transport.md, point 4).
        const k = `${spec.path}:${r.owner}`;
        const cur = red.get(k) ?? { spec, owner: r.owner, n: 0, due: issues[0].due, adults: false };
        cur.adults ||= read.w.forAdults.size > 0;
        cur.n += issues.length;
        cur.due = issues.reduce((d, i) => (i.due < d ? i.due : d), cur.due);
        red.set(k, cur);
      }
    }
    if (red.size === 0) return [];
    const owners = [...new Set([...red.values()].map((v) => v.owner))];
    const [names, access] = await Promise.all([
      ctx.supabase.from("app_users").select("id, full_name").in("id", owners),
      Promise.all(owners.map(async (o) => [o, (await ctx.supabase.rpc("team_record_access", { p_person: o })).data] as const)),
    ]);
    const nameOf = new Map((names.data ?? []).map((u) => [u.id as string, u.full_name as string]));
    const canEdit = new Set(access.filter(([, a]) => a === "edit").map(([o]) => o));
    return [...red.values()]
      .filter((v) => canEdit.has(v.owner))
      .map(
        (v): TodoItem => ({
          id: `team-dates:${v.spec.path}:${v.owner}`,
          urgency: "red",
          title: `${nameOf.get(v.owner) ?? "An educator"}: ${v.n} ${v.n === 1 ? "thing" : "things"} expired in ${v.spec.label}`,
          // "Missing at 18" only where a question waits for 18 (Other Adults), not for Transport or Animals.
          detail: v.adults ? `Expired, or missing at ${ADULT_AGE}: open her ${v.spec.label}` : `Expired: open her ${v.spec.label}`,
          action: "Open",
          href: `/master-data/the-team/${v.owner}/${v.spec.path}`,
          due: v.due,
        }),
      );
  },
};

export const myDatesTodos: TodoProvider[] = LISTS.map(mineTodo);
