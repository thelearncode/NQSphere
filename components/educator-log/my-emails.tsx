import { Mail } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { readEntries } from "@/lib/educator-log/read";
import { Panel, SectionLabel } from "@/components/app-shell/page-parts";

/**
 * "Emails from my coordinators" in My profile (docs/base-notas-educadora.md): the emails a coordinator sent her from the
 * app. It is all she sees of the log: the notes, calls and meetings are for coordinators (RLS only gives her these).
 * Nothing when she has none. The white card takes the whole width of the page (Irene, 20/12/2026).
 */
export async function MyEmails({ me }: { me: CurrentUser }) {
  if (!me.service) return null;
  const emails = (await readEntries(me.id)).filter((e) => e.kind === "email" && !e.archivedAt && e.createdBy !== me.id);
  if (!emails.length) return null;
  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return (
    <div>
      <SectionLabel label="Emails from my coordinators" note={emails.length} className="mt-7" />
      <Panel className="space-y-2.5">
        {emails.map((e) => (
          <div key={e.id} className="rounded-xl border border-nq-line px-3.5 py-3">
            <p className="flex justify-between text-xs text-nq-ink3">
              <span className="flex items-center gap-1">
                <Mail className="size-3.5" strokeWidth={1.75} />
                Email · {e.createdByName}
              </span>
              <span>{formatDate(e.happenedOn, format, zone)}</span>
            </p>
            <p className="mt-1 font-medium">{e.title}</p>
            <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-[13px] text-nq-ink2">{e.body}</p>
          </div>
        ))}
      </Panel>
    </div>
  );
}
