import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import { todayIn } from "@/lib/time-zones";
import { readEntries } from "@/lib/educator-log/read";
import { ClarifyButton } from "@/components/educator-log/clarify-button";
import { canSeeFollowUp } from "@/components/educator-log/follow-up";

/**
 * "Before you go in" (docs/base-notas-educadora.md; Irene 19/12/2026): at the start of a visit or an assessment, what she
 * wants to remember about the educator: the open To clarify and the current Situation (never the plain notes), then the
 * last contact. To clarify can be marked clarified right here, with the outcome. NOT CONNECTED YET: Compliance Visits,
 * Home Assessments and the other visits don't exist; each one puts this at the top of its "new" screen.
 */
export async function BeforeYouGoIn({ educatorId, educatorName, me }: { educatorId: string; educatorName: string; me: CurrentUser }) {
  if (!canSeeFollowUp(me)) return null;
  const entries = (await readEntries(educatorId)).filter((e) => !e.archivedAt);
  const zone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const today = todayIn(zone);
  const clarify = entries.filter((e) => e.kind === "clarify" && e.state === "open");
  const situations = entries.filter((e) => e.kind === "situation" && e.state === "current" && (!e.untilOn || e.untilOn >= today));
  const lastContact = entries.find((e) => ["email", "call", "meeting", "notice"].includes(e.kind));
  const lastVisit = entries.find((e) => e.kind === "link");
  if (!clarify.length && !situations.length && !lastContact && !lastVisit) return null;
  const first = educatorName.split(" ")[0];
  return (
    <section className="mb-4 rounded-[14px] border border-[#F0DC9A] bg-[#FFF6D6] px-5 py-4 text-[13px]">
      <p className="mb-2 flex items-center gap-2 font-medium">
        <Lightbulb className="size-4 text-nq-warn" strokeWidth={1.75} />
        Before you go in: your notes about {first}
      </p>
      {clarify.map((e) => (
        <div key={e.id} className="mb-2 rounded-lg bg-white/70 px-3 py-2">
          <p>
            <b className="font-medium">To clarify with her:</b> {e.title}
          </p>
          {e.body && <p className="text-nq-ink2">{e.body}</p>}
          <p className="mt-0.5 text-xs text-nq-ink3">
            {e.createdByName} · {formatDate(e.happenedOn, format, zone)}
          </p>
          <ClarifyButton entryId={e.id} />
        </div>
      ))}
      {situations.map((e) => (
        <p key={e.id} className="mb-2">
          <b className="font-medium">Situation:</b> {e.title}
          {e.body ? ` ${e.body}` : ""}
          <span className="ml-1 text-xs text-nq-ink3">
            {e.createdByName} · {formatDate(e.happenedOn, format, zone)}
          </span>
        </p>
      ))}
      <p className="text-xs text-nq-ink2">
        {lastContact ? `Last contact: ${lastContact.title} (${formatDate(lastContact.happenedOn, format, zone)}). ` : ""}
        {lastVisit ? `Last visit: ${lastVisit.linkLabel || lastVisit.title} (${formatDate(lastVisit.happenedOn, format, zone)}). ` : ""}
        <Link href={`/master-data/the-team/${educatorId}`} className="text-nq-acc hover:underline">
          See everything about {first}
        </Link>
      </p>
    </section>
  );
}
