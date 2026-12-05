import { Suspense } from "react";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import { readAnswersOf } from "@/lib/forms/records";
import type { AddressAnswer } from "@/lib/forms/types";
import { peopleForLinks } from "@/lib/team/links";
import { BackLink, PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { LinksMatrix, type MatrixEducator } from "@/components/team/links-matrix";

// The Team -> "Who works with whom": every educator with every coordinator (or assistant), in one table, for who
// manages the team (Irene, 05/12/2026: it replaces the window "Assign", which needed a lot of scroll with 10
// coordinators and 100 educators). The suburb of her home helps to find and pick educators by area.
async function TeamLinksPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_THE_TEAM_MANAGE);
  if (!me.service) return null;
  const supabase = await createClient();
  const [people, links] = await Promise.all([
    peopleForLinks(me.service.id),
    supabase.from("team_links").select("kind, member_id, educator_id").in("kind", ["coordinator", "assistant"]),
  ]);
  if (links.error) throw new Error(`Could not read who works with whom: ${links.error.message}`);
  const homes = await readAnswersOf(
    "home",
    people.educators.map((e) => e.value),
  );
  const educators: MatrixEducator[] = people.educators.map((e) => {
    const address = homes.get(e.value)?.address as AddressAnswer | undefined;
    return { id: e.value, name: e.label, suburb: address?.suburb ?? "" };
  });

  return (
    <>
      <BackLink href="/master-data/the-team" label="The Team" />
      <PageTitle title="Who works with whom" subtitle="Each row is an educator (or an assistant, in Coordinators of assistants). Tick who works with her: it saves at once." />
      <LinksMatrix
        educators={educators}
        assistants={people.assistant.map((a) => ({ id: a.value, name: a.label, suburb: "" }))}
        people={{ coordinator: people.coordinator, assistant: people.assistant }}
        initial={links.data.map((l) => `${l.kind}|${l.member_id}|${l.educator_id}`)}
      />
      <p className="mt-3 text-xs text-nq-ink3">
        A relief educator has dates: set it in the file of the educator, in &quot;Her team&quot;.
      </p>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TeamLinksPage />
    </Suspense>
  );
}
