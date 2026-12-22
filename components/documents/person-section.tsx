import { cache } from "react";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";
import { documentLinks, readDocumentsOf, readExceptions, readPending, readPeople, readTypes } from "@/lib/documents/read";
import { exceptionView, personItems, type DocItem } from "@/lib/documents/view";
import { PersonDocuments } from "@/components/documents/person-documents";
import { FileSection } from "@/components/people/file-section";

/**
 * The documents of a person as her file shows them, read once per request (the section and the notices above it use
 * it). null: not herself and the person logged in can't check her documents (public.can_check_documents_of).
 */
export const readPersonDocuments = cache(async (personId: string, me: CurrentUser) => {
  if (!me.service) return null;
  const forMe = personId === me.id;
  const supabase = await createClient();
  const { data: canCheck } = await supabase.rpc("can_check_documents_of", { p_person: personId });
  if (!forMe && canCheck !== true) return null;

  const today = formatDate(new Date(), "yyyy-mm-dd", timeZoneOf(me));
  const [types, people, docs, exceptions, pending] = await Promise.all([
    readTypes(me.service.id),
    readPeople(me.service.id, [personId]),
    readDocumentsOf([personId]),
    readExceptions([personId]),
    readPending([personId]),
  ]);
  const person = people[0];
  if (!person) return null;
  const items = personItems(types, docs, person.roles, exceptions, today, pending, person.flags);
  return { forMe, canCheck: canCheck === true, today, types, person, exceptions, items };
});

/** How many of her documents ask for something: expired, to do (missing, expiring, sent back) and to check. */
export function documentCounts(items: DocItem[]) {
  const counts = { total: items.length, expired: 0, toDo: 0, waiting: 0 };
  for (const { rule, standing } of items) {
    if (standing.waiting) counts.waiting += 1;
    else if (standing.sentBack) counts.toDo += 1;
    else if (standing.state === "expired") counts.expired += 1;
    else if (standing.state === "soon" || (rule.required && standing.state !== "valid")) counts.toDo += 1;
  }
  return counts;
}

/**
 * "Documents" in the file of a person of The Team: the same list she sees in My Documents. Only for herself and for who
 * can check her documents (the Service Admin, her coordinators); they can upload for her and check there. Nothing for
 * anybody else. Who manages what we ask for (MASTER_DATA.DOCUMENTS.MANAGE) also asks her for one more document or stops
 * asking her for one, here (Irene, 05/12/2026).
 */
export async function PersonDocumentsSection({ personId, me }: { personId: string; me: CurrentUser }) {
  const read = await readPersonDocuments(personId, me);
  if (!read || !me.service) return null;
  const { forMe, canCheck, today, types, person, exceptions, items } = read;
  const shown = items.flatMap((i) => [i.standing.current, i.standing.waiting, i.standing.sentBack]).filter((d) => d !== null);
  // The same rule as the database (document_exceptions): MANAGE, and someone whose documents I can check.
  const canManage = hasAuth(me, AUTH.MASTER_DATA_DOCUMENTS_MANAGE) && canCheck;
  const counts = documentCounts(items);

  return (
    <FileSection
      id="documents"
      title="Documents"
      summary={
        <span className="flex flex-wrap items-center gap-1.5">
          {counts.total} {counts.total === 1 ? "document" : "documents"}
          {counts.expired > 0 && <Count tone="bad">{counts.expired} expired</Count>}
          {counts.toDo > 0 && <Count tone="warn">{counts.toDo} to do</Count>}
          {counts.waiting > 0 && <Count tone="warn">{counts.waiting} to check</Count>}
          {forMe && <span className="text-nq-ink3">· yours: change them in My Documents</span>}
        </span>
      }
    >
      <div className="rounded-[14px] border border-nq-line bg-white px-5 py-4">
        <PersonDocuments
          items={items}
          links={await documentLinks(shown)}
          personId={personId}
          personName={person.name}
          personRoles={person.roleNames.join(", ") + (person.relief ? " · relief" : "")}
          forMe={forMe}
          canCheck={canCheck && !forMe}
          serviceId={me.service.id}
          dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone: timeZoneOf(me), today }}
          exceptions={canManage ? exceptionView(types, person.roles, exceptions, person.flags) : undefined}
          focus
        />
      </div>
    </FileSection>
  );
}

function Count({ tone, children }: { tone: "bad" | "warn"; children: React.ReactNode }) {
  return (
    <span
      className={
        tone === "bad"
          ? "rounded-full bg-nq-badbg px-2 py-0.5 text-xs font-medium text-nq-bad"
          : "rounded-full bg-nq-warnbg px-2 py-0.5 text-xs font-medium text-nq-warn"
      }
    >
      {children}
    </span>
  );
}
