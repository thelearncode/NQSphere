import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import {
  documentLinks,
  peopleICheck,
  readDocumentsOf,
  readExceptions,
  readTypes,
  readWaiting,
  teamRoleOptions,
} from "@/lib/documents/read";
import { isRequiredOf, standingOf } from "@/lib/documents/types";
import { cellOf, otherGroups, personItems, ruleOfOther, ruleOfType } from "@/lib/documents/view";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { DocumentsScreen, type PersonRow, type Tab } from "@/components/documents/documents-screen";
import type { CheckItem } from "@/components/documents/check-window";
import type { TypeProblems } from "@/components/documents/types-list";

// Master Data -> Documents (Irene, 04-05/12/2026; docs/base-documentos.md): what the service asks of its team, what
// waits to be checked and where each person stands. The Service Admin (SERVICE.ALL_DATA) sees the whole team; a
// coordinator, the educators she coordinates. "What we ask for" only with MASTER_DATA.DOCUMENTS.MANAGE.
async function DocumentsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireAuth(AUTH.MASTER_DATA_DOCUMENTS);
  if (!me.service) notFound();
  const serviceId = me.service.id;
  const { tab } = await searchParams;
  const canManage = hasAuth(me, AUTH.MASTER_DATA_DOCUMENTS_MANAGE);
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZone);

  const [types, people, roles, waitingAll, base] = await Promise.all([
    readTypes(serviceId, true),
    peopleICheck(me),
    teamRoleOptions(),
    readWaiting(serviceId),
    canManage ? readTypes(null) : [],
  ]);
  const ids = people.map((p) => p.id);
  const [docs, exceptions] = await Promise.all([readDocumentsOf(ids), readExceptions(ids)]);
  const active = types.filter((t) => !t.archived);
  const byId = new Map(types.map((t) => [t.id, t]));
  const personById = new Map(people.map((p) => [p.id, p]));

  // To check: only the people I look after (my own uploads are checked by somebody else).
  const waiting = waitingAll.filter((d) => personById.has(d.personId));
  const toCheck: CheckItem[] = waiting.map((d) => {
    const p = personById.get(d.personId)!;
    const t = d.typeId ? byId.get(d.typeId) : undefined;
    // The confirmed one it replaces; an other document has one only if this is a correction of it.
    const before = standingOf(
      t
        ? docs.filter((x) => x.personId === d.personId && x.typeId === t.id)
        : (otherGroups(docs.filter((x) => x.personId === d.personId)).find((g) => g.some((x) => x.id === d.id)) ?? []),
      today,
    ).current;
    return {
      doc: d,
      personName: p.name,
      personRoles: p.roleNames.join(", ") + (p.relief ? " · relief" : ""),
      rule: t
        ? ruleOfType(
            t,
            isRequiredOf(
              t,
              p.roles,
              exceptions.find((e) => e.personId === p.id && e.typeId === t.id),
            ),
          )
        : ruleOfOther(d.name ?? "Document"),
      before,
    };
  });

  // By person, and what is missing or expired per document (What we ask for).
  const problems: TypeProblems = {};
  const rows: PersonRow[] = people.map((p) => {
    const items = personItems(
      active,
      docs.filter((d) => d.personId === p.id),
      p.roles,
      exceptions.filter((e) => e.personId === p.id),
      today,
      [],
      p.flags,
    );
    const cells: PersonRow["cells"] = {};
    const acts: PersonRow["acts"] = {};
    for (const item of items) {
      if (item.other) continue;
      const cell = cellOf(item);
      cells[item.key] = cell;
      acts[item.key] = { rule: item.rule, current: item.standing.current, waiting: item.standing.waiting };
      const pr = (problems[item.key] ??= { bad: [], soon: 0 });
      if (cell === "bad") pr.bad.push(p.name);
      if (cell === "soon") pr.soon += 1;
    }
    return {
      id: p.id,
      name: p.name,
      roleNames: p.roleNames.join(", ") + (p.relief ? " · relief" : ""),
      roles: p.roles,
      cells,
      acts,
      fix: Object.values(cells).includes("bad"),
    };
  });

  const present = new Set(people.flatMap((p) => p.roles));
  // The same rule as public.copy_base_document_types: copied before, or a document with the same name already there.
  const copied = new Set(types.map((t) => t.baseId).filter(Boolean));
  const names = new Set(types.map((t) => t.name.trim().toLowerCase()));
  const initialTab: Tab = tab === "people" || tab === "what" ? tab : "check";

  return (
    <>
      <PageTitle
        title="Documents"
        subtitle={
          hasAuth(me, AUTH.SERVICE_ALL_DATA)
            ? "What your service asks each person of the team to keep up to date, and what is waiting to be checked."
            : "The documents of your educators."
        }
      />
      <DocumentsScreen
        initialTab={initialTab}
        toCheck={toCheck}
        links={await documentLinks([
          ...waiting,
          ...rows.flatMap((r) => Object.values(r.acts).flatMap((a) => (a.current ? [a.current] : []))),
        ])}
        people={rows}
        columns={active.map((t) => ({ id: t.id, name: t.name }))}
        roleFilters={roles.filter((r) => present.has(r.value))}
        types={types}
        roles={roles}
        canManage={canManage}
        problems={problems}
        baseToCopy={base.filter((b) => !copied.has(b.id) && !names.has(b.name.trim().toLowerCase()))}
        canOpenTeam={hasAuth(me, AUTH.MASTER_DATA_THE_TEAM)}
        dates={{ dateFormat, timeZone, today }}
        meId={me.id}
        serviceId={serviceId}
      />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DocumentsPage searchParams={searchParams} />
    </Suspense>
  );
}
