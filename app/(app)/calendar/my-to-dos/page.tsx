import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { MyTasks, type MyTaskRow } from "@/components/educator-log/my-tasks";
import { signPaths } from "@/lib/files/sign";
import { readMyTasks } from "@/lib/educator-log/read";
import { logFolder } from "@/lib/educator-log/types";

// My to dos: what a coordinator asked me to do, to mark it done (with a photo when it was asked for). Reached from To do
// and the Calendar (docs/base-notas-educadora.md). Anyone with a Calendar can have one, so it needs no menu of its own.

async function MyToDosPage() {
  const me = await requireAuth(AUTH.CALENDAR);
  if (!me.service) notFound();
  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const today = todayIn(zone);
  const tasks = await readMyTasks(me.id);
  const urls = await signPaths(logFolder(me.service.id), tasks.flatMap((t) => t.photos.map((p) => p.path)));
  const rows: MyTaskRow[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    details: t.details,
    setBy: t.sourceLabel || t.createdByName,
    due: t.due,
    dueText: t.due ? formatDate(t.due, format, zone) : "",
    late: !t.doneAt && t.due !== null && t.due < today,
    evidence: t.evidence,
    done: t.doneAt !== null,
    outcome: t.doneComment,
    doneText: t.doneAt ? `Done ${formatDate(t.doneAt.slice(0, 10), format, zone)}` : "",
    photos: t.photos.map((p) => ({ url: urls[p.path] ?? "", name: p.name, type: p.type })).filter((p) => p.url),
  }));
  return (
    <>
      <BackLink href="/calendar" label="Calendar" />
      <PageTitle title="My to dos" subtitle="What your coordinators asked you to do" />
      <MyTasks rows={rows} serviceId={me.service.id} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyToDosPage />
    </Suspense>
  );
}
