import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { canAddChildren, readChildren, todayOf } from "@/lib/children/read";
import { openRows } from "@/lib/children/types";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { EducatorTop } from "@/components/people/educator-top";
import { ChildrenScreen } from "@/components/children/children-screen";
import { EntryTodo } from "@/components/todo/entry-todo";

// Master Data -> Children (docs/base-ninos-padres.md, Irene, 05/12/2026): the hub of the children. One list for every
// role, with the children each one sees (the database decides: public.child_access). The Service Admin and the
// coordinators add children; an educator sees hers; an assistant or a relief the children of the educators they work with.
async function ChildrenPage({ searchParams }: { searchParams: Promise<{ educator?: string }> }) {
  const me = await requireAuth(AUTH.MASTER_DATA_CHILDREN);
  const [all, educators, { educator }] = await Promise.all([readChildren(me), canAddChildren(me), searchParams]);
  // From the file of an educator (?educator=): the children she cares for today or from a later day.
  const rows = educator ? all.filter((r) => openRows(r.care, todayOf(me)).some((c) => c.educatorId === educator)) : all;
  const educatorIds = new Set(rows.flatMap((r) => r.care.map((c) => c.educatorId)));
  const onlyMine = educatorIds.size === 0 || (educatorIds.size === 1 && educatorIds.has(me.id));
  const onlyCare = rows.length > 0 && rows.every((r) => r.access === "care");

  return (
    <>
      {educator && <EducatorTop me={me} educatorId={educator} current="children" />}
      <PageTitle
        title="Children"
        subtitle={
          onlyCare
            ? "The children of the educators you work with."
            : onlyMine && !educators
              ? "The children you care for."
              : "The children, with their educator and their days."
        }
      />
      <EntryTodo entryKey="children" />
      <ChildrenScreen
        rows={rows}
        educators={educators}
        showEducator={!onlyMine}
        showApp={!onlyCare}
        dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me), today: todayOf(me) }}
      />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ educator?: string }> }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <ChildrenPage searchParams={searchParams} />
    </Suspense>
  );
}
