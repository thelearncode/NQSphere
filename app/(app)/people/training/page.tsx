import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { documentLinks, peopleICheck, readTypes, readWaiting, teamRoleOptions, trainingReady } from "@/lib/documents/read";
import { isRequiredOf, standingOf } from "@/lib/documents/types";
import { cellOf, otherGroups, ruleOfOther, ruleOfType } from "@/lib/documents/view";
import { linesOf, readTraining } from "@/lib/training/read";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { DocumentsScreen, type PersonRow, type Tab } from "@/components/documents/documents-screen";
import type { CheckItem } from "@/components/documents/check-window";
import type { TypeProblems } from "@/components/documents/types-list";
import { TrainingList } from "@/components/training/training-list";

// People -> Training (Irene, 08/12/2026; docs/base-training.md): what the team has done and what is still missing. The
// screen of Documents with one more tab, All training. The Service Admin sees the whole team; a coordinator, her
// educators. "What we ask for" only with PEOPLE.TRAINING.MANAGE.
async function TrainingPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireAuth(AUTH.PEOPLE_TRAINING);
  if (!me.service) notFound();
  const serviceId = me.service.id;
  const { tab } = await searchParams;
  const title = (
    <PageTitle
      title="Training"
      subtitle={
        hasAuth(me, AUTH.SERVICE_ALL_DATA)
          ? "What your team has done and what is still missing."
          : "What your educators have done and what is still missing."
      }
    />
  );
  if (!(await trainingReady())) {
    return (
      <>
        {title}
        <Panel className="max-w-xl">
          <p className="text-sm text-nq-ink2">Training is not ready yet: run its SQL in Supabase.</p>
        </Panel>
      </>
    );
  }
  const canManage = hasAuth(me, AUTH.PEOPLE_TRAINING_MANAGE);
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZone);

  const [people, roles, waitingAll] = await Promise.all([
    peopleICheck(me),
    teamRoleOptions(),
    readWaiting(serviceId, "training"),
  ]);
  const data = await readTraining(serviceId, people.map((p) => p.id));
  // The NQSphere list of training: what this service does not have yet.
  const base = canManage ? await readTypes(null, false, "training") : [];
  const copied = new Set(data.types.map((t) => t.baseId).filter(Boolean));
  const names = new Set(data.types.map((t) => t.name.trim().toLowerCase()));
  const baseToCopy = base.filter((t) => !copied.has(t.id) && !names.has(t.name.trim().toLowerCase()));
  const active = data.types.filter((t) => !t.archived);
  const byId = new Map(data.types.map((t) => [t.id, t]));
  const personById = new Map(people.map((p) => [p.id, p]));
  const roleNames = (p: (typeof people)[number]) => p.roleNames.join(", ") + (p.relief ? " · relief" : "");

  // To check: only the people I look after (my own uploads are checked by somebody else).
  const waiting = waitingAll.filter((d) => personById.has(d.personId));
  const toCheck: CheckItem[] = waiting.map((d) => {
    const p = personById.get(d.personId)!;
    const t = d.typeId ? byId.get(d.typeId) : undefined;
    const hers = data.uploads.filter((x) => x.personId === d.personId);
    const before = standingOf(
      t ? hers.filter((x) => x.typeId === t.id) : (otherGroups(hers).find((g) => g.some((x) => x.id === d.id)) ?? []),
      today,
      undefined,
      true,
    ).current;
    const exception = t ? data.exceptions.find((e) => e.personId === p.id && e.typeId === t.id) : undefined;
    return {
      doc: d,
      personName: p.name,
      personRoles: roleNames(p),
      rule: t ? ruleOfType(t, isRequiredOf(t, p.roles, exception)) : ruleOfOther(d.name ?? "Training", "training"),
      before,
    };
  });

  // By person (the grid), All training (the list) and what is missing or expired per training (What we ask for).
  const problems: TypeProblems = {};
  const all = people.map((p) => ({
    person: { id: p.id, name: p.name, roleNames: roleNames(p) },
    roles: p.roles,
    lines: linesOf(data, p, today),
  }));
  const rows: PersonRow[] = all.map(({ person, roles: hers, lines }) => {
    const cells: PersonRow["cells"] = {};
    const acts: PersonRow["acts"] = {};
    for (const { item, kind } of lines) {
      if (!item || kind !== "asked") continue;
      const cell = cellOf(item);
      cells[item.key] = cell;
      acts[item.key] = { rule: item.rule, current: item.standing.current, waiting: item.standing.waiting };
      const pr = (problems[item.key] ??= { bad: [], soon: 0 });
      if (cell === "bad") pr.bad.push(person.name);
      if (cell === "soon") pr.soon += 1;
    }
    return { ...person, roles: hers, cells, acts, fix: Object.values(cells).includes("bad") };
  });

  const present = new Set(people.flatMap((p) => p.roles));
  const dates = { dateFormat, timeZone, today };
  const links = await documentLinks(data.uploads);
  const courses = data.courses.map((c) => ({ value: c.id, label: c.title }));
  const initialTab: Tab = tab === "people" || tab === "all" || tab === "what" ? tab : "check";

  return (
    <>
      {title}
      <DocumentsScreen
        area="training"
        courses={courses}
        all={
          <TrainingList
            rows={all.flatMap(({ person, lines }) => lines.map((line) => ({ person, line })))}
            toCheck={toCheck}
            links={links}
            dates={dates}
            meId={me.id}
            serviceId={serviceId}
            assign={hasAuth(me, AUTH.PEOPLE_COURSES_ASSIGN) ? { courses, people: all.map((a) => a.person) } : undefined}
            ask={
              canManage
                ? { types: active.map((t) => ({ value: t.id, label: t.name })), people: all.map((a) => a.person) }
                : undefined
            }
          />
        }
        initialTab={initialTab}
        toCheck={toCheck}
        links={links}
        people={rows}
        columns={active.map((t) => ({ id: t.id, name: t.name }))}
        roleFilters={roles.filter((r) => present.has(r.value))}
        types={data.types}
        roles={roles}
        canManage={canManage}
        problems={problems}
        baseToCopy={baseToCopy}
        canOpenTeam={false}
        dates={dates}
        meId={me.id}
        serviceId={serviceId}
      />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <TrainingPage searchParams={searchParams} />
    </Suspense>
  );
}
