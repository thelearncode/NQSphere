import Link from "next/link";
import { Ban, Check, Minus } from "lucide-react";
import { timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/date-format";
import type { ContactFile } from "@/lib/children/read";
import { relationshipLabel, TICKS } from "@/lib/children/types";
import { BackLink, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { FormSheet } from "@/components/forms/form-sheet";
import { sheetProps } from "@/components/forms/record-sheet";
import { AppPill } from "@/components/children/app-pill";
import { ChangeEmail } from "@/components/people/change-email";
import { Initials } from "@/components/children/children-screen";
import { ArchiveButton } from "@/components/children/archive-button";
import { InviteContactButton } from "@/components/children/invite-buttons";
import { EditLinkButton } from "@/components/children/edit-link-button";

/**
 * The file of an adult (docs/base-ninos-padres.md): their children, each one with what they may do for that child,
 * their Parent Registration Form (Forms) and the app. A parent of two children is one person. What they may do for a
 * child is changed here or from the child's file (Irene, 16/12/2026).
 */
export function ParentFileView({ person, me }: { person: ContactFile; me: CurrentUser }) {
  const name = `${person.firstName} ${person.lastName}`.trim();
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const f = (d: string) => formatDate(d, dateFormat, timeZoneOf(me));
  const edit = person.access === "edit";
  const canInvite = edit && person.isParent && Boolean(person.email) && person.login.state !== "in";

  return (
    <>
      <BackLink href="/master-data/parents" label="Parents" />
      <div className="mb-[26px] flex items-center gap-4 pr-28">
        <Initials name={name} size="lg" />
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-medium">
            {name}
            {person.isParent && <AppPill login={person.login} email={person.email} />}
            {person.archived && <Pill>Archived</Pill>}
          </h1>
          <p className="mt-0.5 text-nq-ink2">
            {[person.email, person.phone].filter(Boolean).join(" · ") || "No phone or email"}
            {/* With a login, the email is also how they log in: it changes with a link, not in the form (Irene, 19/12/2026). */}
            {edit && person.isParent && person.login.state !== "none" && person.email && (
              <>
                {" · "}
                <ChangeEmail
                  target={{ contactId: person.id }}
                  current={person.email}
                  entered={person.login.state === "in"}
                />
              </>
            )}
          </p>
        </div>
        {edit && (
          <div className="ml-auto">
            <ArchiveButton kind="contact" id={person.id} name={name} archived={person.archived} />
          </div>
        )}
      </div>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <SectionLabel
            label={person.children.length === 1 ? "Their child" : "Their children"}
            note={edit ? "Pencil: change what they may do for that child (also from each child's file)" : undefined}
          />
          <Panel className="overflow-x-auto px-0 py-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-nq-line text-left text-xs text-nq-ink3">
                  <th className="px-4 py-2.5 font-normal">Child</th>
                  <th className="px-2 py-2.5 font-normal">Relationship</th>
                  {TICKS.map((t) => (
                    <th key={t.key} className="px-2 py-2.5 font-normal" title={t.label}>
                      {t.short}
                    </th>
                  ))}
                  {edit && <th className="w-10 px-2 py-2.5" aria-label="Change" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-nq-line">
                {person.children.length === 0 && (
                  <tr>
                    <td colSpan={2 + TICKS.length + (edit ? 1 : 0)} className="px-4 py-3 text-nq-ink3">
                      No children.
                    </td>
                  </tr>
                )}
                {person.children.map((c) => (
                  <tr key={c.childId} className={c.link.mustNotCollect ? "bg-nq-badbg/60" : undefined}>
                    <td className="px-4 py-2.5">
                      <Link href={`/master-data/children/${c.childId}`} className="font-medium text-nq-acc hover:underline">
                        {`${c.firstName} ${c.lastName}`.trim()}
                      </Link>
                      {c.link.mustNotCollect && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-nq-bad">
                          <Ban className="size-3.5" strokeWidth={1.75} /> Must not collect{c.link.seesChild === false ? " · no app access" : ""}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-nq-ink2">
                      {relationshipLabel(c.link)}
                      {c.link.livesWith ? " · lives with" : ""}
                    </td>
                    {TICKS.map((t) => (
                      <td key={t.key} className="px-2 py-2.5">
                        {c.link[t.key] ? (
                          <Check className="size-4 text-nq-ok" strokeWidth={2} aria-label="Yes" />
                        ) : (
                          <Minus className="size-4 text-nq-ink3" strokeWidth={1.75} aria-label="No" />
                        )}
                      </td>
                    ))}
                    {edit && (
                      <td className="px-2 py-2.5 text-right">
                        <EditLinkButton
                          childId={c.childId}
                          childName={c.firstName}
                          person={{
                            contactId: person.id,
                            firstName: person.firstName,
                            lastName: person.lastName,
                            phone: person.phone,
                            email: person.email,
                            login: person.login,
                            link: c.link,
                          }}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          {person.form && (
            <>
              <SectionLabel label="Parent Registration Form" className="mt-7" />
              <FormSheet {...sheetProps("contact", person.id, person.form, me, ["Adult", name])} />
            </>
          )}
        </div>

        <div className="min-w-0">
          <SectionLabel label="The app" />
          <Panel className="space-y-3 text-sm">
            {!person.isParent ? (
              <p className="text-nq-ink3">Only a parent or guardian is invited to the app.</p>
            ) : person.login.state === "in" ? (
              <p>In the app since {f(person.login.since)}.</p>
            ) : person.login.state === "invited" ? (
              <p>Invited on {f(person.login.since)}, not accepted yet.</p>
            ) : !person.email ? (
              <p className="text-nq-ink2">No email. Add it in the Parent Registration Form to invite them.</p>
            ) : (
              <p className="text-nq-ink2">Not in the app yet. They get an email to set a password.</p>
            )}
            {canInvite && <InviteContactButton contactId={person.id} invited={person.login.state === "invited"} />}
          </Panel>
          <p className="mt-2 text-xs text-nq-ink3">Added {f(person.createdAt)}.</p>
        </div>
      </div>
    </>
  );
}
