import "server-only";
import { formatDate } from "@/lib/date-format";
import { recordName } from "@/lib/forms/answers";
import { ADULT_AGE, daysBetween, expiryState, expiryText, WARN_DAYS } from "@/lib/forms/dates";
import { DATED_LISTS, readDatedRows, recordDates, type ListSpec, type Warners } from "@/lib/forms/list-dates";
import { storedAnswers } from "@/lib/forms/read";
import type { Answers } from "@/lib/forms/types";
import type { TodoContext, TodoProvider } from "@/lib/todo/provider";
import type { TodoItem } from "@/lib/todo/types";

// To do of the dates of the masters that are a list per person (docs/base-transport.md point 4 and
// docs/base-other-adults.md point 6; Irene, 05/12/2026: "Sí, construye"). ONE source for all of them, from their designs,
// without code per master. The dates come from lib/forms/list-dates.ts, the same that Calendar shows:
//   - A date question that expires ("Does it expire?"): orange 30 days before, red once expired.
//   - Questions shown only at 18 or older (a WWC) that are required and not answered: orange 30 days before the
//     birthday, red once 18.
// The owner: one row per thing, with Open. Her coordinators and who manages the team: only what is red (car seats also
// what is orange: Irene, 23/12/2026), ONE row per educator and master, which opens it in her file. Her assistant and her
// reliefs: nothing (they don't see her records). Archived records never warn.

type Issue = { urgency: "red" | "orange"; title: string; detail: string; due: string };

function issuesOf(answers: Answers, name: string, w: Warners, today: string, fmt: (d: string) => string): Issue[] {
  return recordDates(answers, w, today).flatMap((d): Issue[] => {
    if (d.kind === "adult") {
      const detail = `Add: ${d.missing.join(", ")}`;
      if (d.age >= ADULT_AGE) {
        return [{ urgency: "red", title: `${name} is ${ADULT_AGE} or older: details missing`, detail, due: d.date }];
      }
      if (daysBetween(today, d.date) <= WARN_DAYS) {
        return [{ urgency: "orange", title: `${name} turns ${ADULT_AGE} on ${fmt(d.date)}`, detail, due: d.date }];
      }
      return [];
    }
    const st = expiryState(d.date, today);
    if (st.state === "ok") return [];
    return [
      {
        urgency: st.state === "expired" ? "red" : "orange",
        title: `${name}: ${d.label} ${st.state === "expired" ? "expired" : "expires soon"}`,
        detail: `${fmt(d.date)} · ${expiryText(st)}`,
        due: d.date,
      },
    ];
  });
}

const fmtOf = (ctx: TodoContext) => (d: string) => formatDate(d, ctx.user.profile.dateFormat ?? "dd/mm/yyyy", ctx.timeZone);

/** Her own records: one row per thing. */
function mineTodo(spec: ListSpec): TodoProvider {
  return {
    key: `dates-${spec.kind}`,
    entryKey: spec.entryKey,
    forPerson: { how: "as-her", href: (item, p) => item.href.replace("/master-data/", `/master-data/the-team/${p.id}/`) },
    async load(ctx) {
      const read = await readDatedRows(ctx, spec, true);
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

function teamTitle(expired: number, soon: number, noun: [string, string], label: string): string {
  const gone = `${expired} ${expired === 1 ? "thing" : "things"} expired in ${label}`;
  const coming = `${soon} ${soon === 1 ? `${noun[0]} expires` : `${noun[1]} expire`} soon`;
  if (!soon) return gone;
  return expired ? `${gone}, ${coming}` : coming;
}

// "Missing at 18" only where a question waits for 18 (Other Adults), not for Transport or Animals.
function teamDetail(expired: number, soon: number, adults: boolean): string {
  if (!soon) return adults ? `Expired, or missing at ${ADULT_AGE}` : "Expired";
  return expired ? "Expired or expiring soon" : "Expires soon";
}

/**
 * Her coordinators and who manages the team: what is red (and the orange of the lists with `teamSoon`), one row per
 * educator and master. Only educators the person logged in may change (public.team_record_access = edit): not who only
 * sees them.
 */
export const teamDatesTodo: TodoProvider = {
  key: "team-dates",
  entryKey: "the-team",
  watches: true,
  async load(ctx) {
    const fmt = fmtOf(ctx);
    const reads = await Promise.all(DATED_LISTS.map(async (spec) => ({ spec, read: await readDatedRows(ctx, spec, false) })));
    type Row = { spec: ListSpec; owner: string; expired: number; soon: number; noun: [string, string]; due: string; adults: boolean };
    const rows = new Map<string, Row>();
    for (const { spec, read } of reads) {
      if (!read) continue;
      for (const r of read.rows) {
        const answers = storedAnswers(r.answers);
        const issues = issuesOf(answers, "", read.w, ctx.today, fmt).filter((i) => i.urgency === "red" || spec.teamSoon);
        if (issues.length === 0) continue;
        // By screen, not by kind: vehicles and car seats of one educator are one row (docs/base-transport.md, point 4).
        const k = `${spec.path}:${r.owner}`;
        const cur = rows.get(k) ?? { spec, owner: r.owner, expired: 0, soon: 0, noun: ["thing", "things"], due: issues[0].due, adults: false };
        const soon = issues.filter((i) => i.urgency === "orange").length;
        cur.adults ||= read.w.forAdults.size > 0;
        cur.expired += issues.length - soon;
        cur.soon += soon;
        if (soon && spec.teamSoon) cur.noun = spec.teamSoon;
        cur.due = issues.reduce((d, i) => (i.due < d ? i.due : d), cur.due);
        rows.set(k, cur);
      }
    }
    if (rows.size === 0) return [];
    const owners = [...new Set([...rows.values()].map((v) => v.owner))];
    const [names, access] = await Promise.all([
      ctx.supabase.from("app_users").select("id, full_name").in("id", owners),
      Promise.all(owners.map(async (o) => [o, (await ctx.supabase.rpc("team_record_access", { p_person: o })).data] as const)),
    ]);
    const nameOf = new Map((names.data ?? []).map((u) => [u.id as string, u.full_name as string]));
    const canEdit = new Set(access.filter(([, a]) => a === "edit").map(([o]) => o));
    return [...rows.values()]
      .filter((v) => canEdit.has(v.owner))
      .map(
        (v): TodoItem => ({
          id: `team-dates:${v.spec.path}:${v.owner}`,
          urgency: v.expired ? "red" : "orange",
          title: `${nameOf.get(v.owner) ?? "An educator"}: ${teamTitle(v.expired, v.soon, v.noun, v.spec.label)}`,
          detail: `${teamDetail(v.expired, v.soon, v.adults)}: open her ${v.spec.label}`,
          action: "Open",
          href: `/master-data/the-team/${v.owner}/${v.spec.path}`,
          due: v.due,
          // The educator has to renew it; her coordinator follows it (Service overview).
          scope: "watch",
        }),
      );
  },
};

export const myDatesTodos: TodoProvider[] = DATED_LISTS.map(mineTodo);
