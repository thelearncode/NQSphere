import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { documentLinks, readDocumentsOf, readExceptions, readPending, readPeople, readTypes } from "@/lib/documents/read";
import { personItems } from "@/lib/documents/view";
import { PageLoading, PageTitle } from "@/components/app-shell/page-parts";
import { PersonDocuments } from "@/components/documents/person-documents";

// Master Data -> My Documents (Irene, 04/12/2026: it moves from People to Master Data; documents are Basic). The same
// screen for every role: what the service asks of me, and my other documents. docs/base-documentos.md.
async function MyDocumentsPage() {
  const me = await requireAuth(AUTH.MASTER_DATA_MY_DOCUMENTS);
  if (!me.service) notFound();
  const timeZone = timeZoneOf(me);
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZone);
  const [types, people, docs, exceptions, pending] = await Promise.all([
    readTypes(me.service.id),
    readPeople(me.service.id, [me.id]),
    readDocumentsOf([me.id]),
    readExceptions([me.id]),
    readPending([me.id]),
  ]);
  const self = people[0] ?? { roles: [], roleNames: [], flags: [] };
  const items = personItems(types, docs, self.roles, exceptions, today, pending, self.flags);
  const shown = items.flatMap((i) => [i.standing.current, i.standing.waiting, i.standing.sentBack]).filter((d) => d !== null);

  return (
    <>
      <PageTitle
        title="My Documents"
        subtitle={`What ${me.service.name} asks you to keep up to date. Upload a photo or a PDF; it will be checked.`}
      />
      <PersonDocuments
        items={items}
        links={await documentLinks(shown)}
        personId={me.id}
        personName={me.profile?.fullName ?? ""}
        personRoles={self.roleNames.join(", ")}
        forMe
        canCheck={false}
        serviceId={me.service.id}
        dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today }}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <MyDocumentsPage />
    </Suspense>
  );
}
