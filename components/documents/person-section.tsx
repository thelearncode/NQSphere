import { AUTH } from "@/lib/auth/codes";
import { hasAuth, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";
import { documentLinks, readDocumentsOf, readExceptions, readPeople, readTypes } from "@/lib/documents/read";
import { exceptionView, personItems } from "@/lib/documents/view";
import { SectionLabel } from "@/components/app-shell/page-parts";
import { PersonDocuments } from "@/components/documents/person-documents";

/**
 * "Documents" in the file of a person of The Team: the same list she sees in My Documents. Only for herself and for who
 * can check her documents (public.can_check_documents_of: the Service Admin, her coordinators); they can upload for
 * her and check there. Nothing for anybody else. Who manages what we ask for (MASTER_DATA.DOCUMENTS.MANAGE) also asks
 * her for one more document or stops asking her for one, here (Irene, 05/12/2026).
 */
export async function PersonDocumentsSection({ personId, me }: { personId: string; me: CurrentUser }) {
  if (!me.service) return null;
  const forMe = personId === me.id;
  const supabase = await createClient();
  const { data: canCheck } = await supabase.rpc("can_check_documents_of", { p_person: personId });
  if (!forMe && canCheck !== true) return null;

  const timeZone = timeZoneOf(me);
  const today = formatDate(new Date(), "yyyy-mm-dd", timeZone);
  const [types, people, docs, exceptions] = await Promise.all([
    readTypes(me.service.id),
    readPeople(me.service.id, [personId]),
    readDocumentsOf([personId]),
    readExceptions([personId]),
  ]);
  const person = people[0];
  if (!person) return null;
  const items = personItems(types, docs, person.roles, exceptions, today);
  const shown = items.flatMap((i) => [i.standing.current, i.standing.waiting, i.standing.sentBack]).filter((d) => d !== null);
  // The same rule as the database (document_exceptions): MANAGE, and someone whose documents I can check.
  const canManage = hasAuth(me, AUTH.MASTER_DATA_DOCUMENTS_MANAGE) && canCheck === true;

  return (
    <>
      <SectionLabel label="Documents" note={forMe ? "Yours: change them in My Documents" : undefined} className="mt-7" />
      <PersonDocuments
        items={items}
        links={await documentLinks(shown)}
        personId={personId}
        personName={person.name}
        personRoles={person.roleNames.join(", ") + (person.relief ? " · relief" : "")}
        forMe={forMe}
        canCheck={canCheck === true && !forMe}
        serviceId={me.service.id}
        dates={{ dateFormat: me.profile?.dateFormat ?? "dd/mm/yyyy", timeZone, today }}
        exceptions={canManage ? exceptionView(types, person.roles, exceptions) : undefined}
      />
    </>
  );
}
