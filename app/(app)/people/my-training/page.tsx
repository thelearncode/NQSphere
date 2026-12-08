import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { documentLinks, trainingReady } from "@/lib/documents/read";
import { myTraining } from "@/lib/training/read";
import { PageLoading, PageTitle, Panel } from "@/components/app-shell/page-parts";
import { TrainingList } from "@/components/training/training-list";

// People -> My Training (Irene, 08/12/2026; docs/base-training.md): one list with everything the person has done, here
// or anywhere else, and what is still missing.
async function MyTrainingPage() {
  const me = await requireAuth(AUTH.PEOPLE_MY_TRAINING);
  if (!me.service) notFound();
  const title = <PageTitle title="My Training" subtitle="All the training you have done, here or anywhere else." />;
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
  const training = await myTraining();
  if (!training) notFound();
  const timeZone = timeZoneOf(me);
  const person = {
    id: training.person.id,
    name: training.person.name,
    roleNames: training.person.roleNames.join(", "),
  };
  return (
    <>
      {title}
      <TrainingList
        mine={person}
        rows={training.lines.map((line) => ({ person, line }))}
        links={await documentLinks(training.data.uploads)}
        dates={{
          dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy",
          timeZone,
          today: formatDate(new Date(), "yyyy-mm-dd", timeZone),
        }}
        meId={me.id}
        serviceId={me.service.id}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyTrainingPage />
    </Suspense>
  );
}
