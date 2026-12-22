"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Check, Minus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Initials } from "@/components/children/children-screen";
import { AppPill } from "@/components/children/app-pill";
import { addPerson, findPeople, removePersonLink, updatePersonLink, type FoundPerson } from "@/lib/children/actions";
import type { PersonOfChild, Sibling } from "@/lib/children/read";
import { RELATIONSHIPS, relationshipLabel, TICKS, type ChildLink, type Relationship } from "@/lib/children/types";

/**
 * A mother or a father starts with everything ticked, so the coordinator only unticks the exceptions (Irene, 22/12/2026:
 * "no demos más trabajo a las coordinadoras"). Anybody else starts with nothing ticked.
 */
const ticksFor = (relationship: Relationship) => {
  const on = relationship === "mother" || relationship === "father";
  return { parent_guardian: on, emergency_contact: on, can_collect: on, medical_treatment: on, medication: on, outings: on };
};

const EMPTY_LINK: ChildLink = {
  relationship: "mother",
  relationshipOther: null,
  livesWith: false,
  mustNotCollect: false,
  mustNotCollectNote: null,
  seesChild: true,
  ...ticksFor("mother"),
};

/**
 * The people of a child (Reg 160; docs/base-ninos-padres.md, point 2): one row per adult, with what each one may do,
 * and the red rows of who must not collect. Who changes the child adds and changes them; the others only see them. An
 * assistant or a relief sees them too: who to call and who can collect (also who can't).
 */
export function PeoplePanel({
  childId,
  childName,
  people,
  canEdit,
  showApp,
  linkToPeople,
  siblings,
}: {
  childId: string;
  childName: string;
  people: PersonOfChild[];
  canEdit: boolean;
  /** The App column: not for an assistant or a relief. */
  showApp: boolean;
  /** The name opens the adult's file (who can open Parents). */
  linkToPeople: boolean;
  /** Brothers and sisters the person may change: "the same for Ruby". */
  siblings: Sibling[];
}) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<PersonOfChild | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const columns: ListColumn[] = [
    { key: "name", label: "Name" },
    { key: "phone", label: "Phone" },
    ...TICKS.map((t) => ({ key: t.key, label: t.short, align: "left" as const })),
    ...(showApp ? [{ key: "app", label: "App" }] : []),
  ];

  const rows: ListRow[] = people.map((p) => {
    const name = `${p.firstName} ${p.lastName}`.trim();
    const sub = [relationshipLabel(p.link), p.link.livesWith ? `lives with ${childName}` : ""].filter(Boolean).join(" · ");
    const nameShow = (
      <span className="flex items-center gap-2.5">
        <Initials name={name} size="sm" />
        <span className="min-w-0">
          {linkToPeople ? (
            <Link href={`/master-data/parents/${p.contactId}`} onClick={(e) => e.stopPropagation()} className="font-medium hover:underline">
              {name}
            </Link>
          ) : (
            <span className="font-medium">{name}</span>
          )}
          <span className="block text-xs text-nq-ink3">{sub}</span>
          {p.link.mustNotCollect && (
            <span className="mt-0.5 flex items-center gap-1 text-xs text-nq-bad">
              <Ban className="size-3.5" strokeWidth={1.75} />
              Must not collect {childName}.{p.link.mustNotCollectNote ? ` ${p.link.mustNotCollectNote}` : ""}
              {p.link.seesChild === false ? ` Can't see ${childName} in the app.` : ""}
            </span>
          )}
        </span>
      </span>
    );
    return {
      id: p.contactId,
      className: p.link.mustNotCollect ? "bg-nq-badbg/60" : undefined,
      onClick: canEdit ? () => setEditing(p) : undefined,
      cells: {
        name: { value: name, also: `${sub} ${p.link.mustNotCollect ? "must not collect" : ""}`, show: nameShow },
        phone: { value: p.phone, show: <span className="whitespace-nowrap">{p.phone || "—"}</span> },
        ...Object.fromEntries(
          TICKS.map((t) => [
            t.key,
            {
              value: p.link[t.key] ? "Yes" : "No",
              show: p.link[t.key] ? (
                <Check className="size-4 text-nq-ok" strokeWidth={2} aria-label="Yes" />
              ) : (
                <Minus className="size-4 text-nq-ink3" strokeWidth={1.75} aria-label="No" />
              ),
            },
          ]),
        ),
        app: { value: p.link.parent_guardian ? appValue(p) : null, show: p.link.parent_guardian ? <AppPill login={p.login} email={p.email} /> : <span className="text-nq-ink3">—</span> },
      },
    };
  });

  return (
    <>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <DataList
        id="people"
        columns={columns}
        rows={rows}
        empty={`Nobody yet. Add ${childName}'s parents, emergency contacts and who can collect.`}
        noun={["person", "people"]}
        search={people.length > 6}
        actions={
          canEdit && (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <UserPlus className="size-4" strokeWidth={1.75} />
              Add a person
            </Button>
          )
        }
      />
      <Modal open={adding} onClose={() => setAdding(false)} title={`Add a person to ${childName}`}>
        <AddPersonForm
          childId={childId}
          childName={childName}
          already={new Set(people.map((p) => p.contactId))}
          siblings={siblings}
          onDone={(message) => {
            setAdding(false);
            if (message) setNotice(message);
          }}
        />
      </Modal>
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `${editing.firstName} ${editing.lastName}`.trim() : ""}
      >
        {editing && (
          <EditLinkForm
            childId={childId}
            childName={childName}
            person={editing}
            onDone={(message) => {
              setEditing(null);
              if (message) setNotice(message);
            }}
          />
        )}
      </Modal>
    </>
  );
}

const appValue = (p: PersonOfChild) =>
  p.login.state === "in" ? "In the app" : p.login.state === "invited" ? "Invited" : p.email ? "Not invited" : "No email";

/** What an adult may do for the child: relationship, lives with, the six ticks and "must not collect". */
function LinkFields({ childName, link, onChange }: { childName: string; link: ChildLink; onChange: (l: ChildLink) => void }) {
  const set = (patch: Partial<ChildLink>) => onChange({ ...link, ...patch });
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${on ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line bg-white text-nq-ink2 hover:bg-nq-page"}`;
  return (
    <div className="space-y-3.5">
      <Field label={`Relationship to ${childName}`} htmlFor="l-rel">
        <div id="l-rel" className="flex flex-wrap gap-1.5">
          {RELATIONSHIPS.map((r) => (
            <button key={r.key} type="button" className={chip(link.relationship === r.key)} onClick={() => set({ relationship: r.key as Relationship })}>
              {r.label}
            </button>
          ))}
        </div>
        {link.relationship === "other" && (
          <Input
            value={link.relationshipOther ?? ""}
            onChange={(e) => set({ relationshipOther: e.target.value })}
            placeholder="Aunt, family friend, nanny..."
            className="mt-2"
            maxLength={60}
          />
        )}
      </Field>
      <Field label={`Lives with ${childName}`} htmlFor="l-lives">
        <div id="l-lives" className="flex gap-1.5">
          <button type="button" className={chip(link.livesWith)} onClick={() => set({ livesWith: true })}>
            Yes
          </button>
          <button type="button" className={chip(!link.livesWith)} onClick={() => set({ livesWith: false })}>
            No
          </button>
        </div>
      </Field>
      <div>
        <p className="mb-1.5 text-[13px] text-nq-ink2">What they may do for {childName}</p>
        <div className="space-y-1">
          {TICKS.map((t) => (
            <label key={t.key} className="flex cursor-pointer items-start gap-2.5 rounded-md px-1 py-1 hover:bg-nq-page">
              <input
                type="checkbox"
                checked={link[t.key]}
                disabled={t.key === "can_collect" && link.mustNotCollect}
                onChange={(e) => set({ [t.key]: e.target.checked } as Partial<ChildLink>)}
                className="mt-0.5 size-4"
              />
              <span className="text-sm">
                {t.label === "Can collect" ? `Can collect ${childName}` : t.label}
                <span className="block text-xs text-nq-ink3">{t.help}</span>
              </span>
            </label>
          ))}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-md px-1 py-1 hover:bg-nq-badbg/50">
            <input
              type="checkbox"
              checked={link.mustNotCollect}
              // Ticking it asks about the app again (no answer yet); unticking it gives the access back.
              onChange={(e) =>
                set({ mustNotCollect: e.target.checked, can_collect: e.target.checked ? false : link.can_collect, seesChild: e.target.checked ? null : true })
              }
              className="mt-0.5 size-4"
            />
            <span className="text-sm text-nq-bad">
              Must not collect {childName}
              <span className="block text-xs text-nq-ink3">A parent&apos;s request or a court order (the details go in Court Order).</span>
            </span>
          </label>
          {link.mustNotCollect && (
            <Input
              value={link.mustNotCollectNote ?? ""}
              onChange={(e) => set({ mustNotCollectNote: e.target.value })}
              placeholder="Why, or who asked (e.g. Kate asked on 03/03/2026)"
              maxLength={300}
            />
          )}
          {/* A court order may also forbid information about the child (Irene, 16/12/2026). Only parents use the app. */}
          {link.mustNotCollect && link.parent_guardian && (
            <div className="rounded-md border border-nq-line px-3 py-2">
              <p className="text-sm">Can they still see information about {childName} in the app?</p>
              <p className="mb-2 text-xs text-nq-ink3">
                No: {childName} disappears from their app (days, educator, chats and menus). Choose it if a court order says so.
              </p>
              <div className="flex gap-1.5">
                <button type="button" aria-pressed={link.seesChild === true} className={chip(link.seesChild === true)} onClick={() => set({ seesChild: true })}>
                  Yes
                </button>
                <button type="button" aria-pressed={link.seesChild === false} className={chip(link.seesChild === false)} onClick={() => set({ seesChild: false })}>
                  No
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AddPersonForm({
  childId,
  childName,
  already,
  siblings,
  onDone,
}: {
  childId: string;
  childName: string;
  already: Set<string>;
  siblings: Sibling[];
  onDone: (message: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundPerson[]>([]);
  const [chosen, setChosen] = useState<FoundPerson | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [person, setPerson] = useState({ firstName: "", lastName: "", phone: "", email: "" });
  const [link, setLink] = useState<ChildLink>(EMPTY_LINK);
  const [alsoFor, setAlsoFor] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const editable = siblings.filter((s) => s.editable);

  // Search while typing (name among the adults you see; anybody of the service by exact phone or email).
  useEffect(() => {
    if (chosen || isNew) return;
    const q = query.trim();
    const t = setTimeout(async () => setFound(q.length >= 2 ? await findPeople(q) : []), 250);
    return () => clearTimeout(t);
  }, [query, chosen, isNew]);

  function startNew() {
    const words = query.trim().split(/\s+/);
    const looksLikeName = query.trim() && !/[@\d]/.test(query);
    setPerson({
      firstName: looksLikeName ? words[0] ?? "" : "",
      lastName: looksLikeName ? words.slice(1).join(" ") : "",
      phone: /^[\d\s+()-]+$/.test(query.trim()) ? query.trim() : "",
      email: query.includes("@") ? query.trim() : "",
    });
    setIsNew(true);
  }

  const who = chosen || isNew;

  return (
    <div className="space-y-4">
      {!who && (
        <>
          <Field label="Who" htmlFor="p-search" hint="Type a name, a phone or an email: someone already in the service is used, not entered twice.">
            <Input id="p-search" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus placeholder="Name, phone or email" />
          </Field>
          {found.length > 0 && (
            <div className="space-y-1.5">
              {found.map((f) => {
                const name = `${f.firstName} ${f.lastName}`.trim();
                const inChild = already.has(f.id);
                return (
                  <div key={f.id} className="flex items-center gap-2.5 rounded-lg border border-nq-line px-3 py-2">
                    <Initials name={name} size="sm" />
                    <div className="min-w-0 flex-1 text-sm">
                      <span className="font-medium">{name}</span>
                      {f.phone && <span className="text-nq-ink2"> · {f.phone}</span>}
                      <span className="block text-xs text-nq-ink3">
                        {f.children ? `Already here: ${f.children}` : "Already in the service"}
                      </span>
                    </div>
                    {inChild ? (
                      <Pill>Already added</Pill>
                    ) : (
                      <Button size="sm" onClick={() => setChosen(f)}>
                        Use
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-sm text-nq-ink2">
            {found.length ? "Not them? " : ""}
            <button type="button" onClick={startNew} className="text-nq-acc hover:underline">
              Add a new person
            </button>
          </p>
        </>
      )}

      {chosen && (
        <div className="flex items-center gap-2.5 rounded-lg bg-nq-page px-3 py-2 text-sm">
          <Initials name={`${chosen.firstName} ${chosen.lastName}`} size="sm" />
          <span className="flex-1 font-medium">
            {`${chosen.firstName} ${chosen.lastName}`.trim()}
            {chosen.phone && <span className="font-normal text-nq-ink2"> · {chosen.phone}</span>}
          </span>
          <button type="button" onClick={() => setChosen(null)} className="text-xs text-nq-acc hover:underline">
            Change
          </button>
        </div>
      )}

      {isNew && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name" htmlFor="p-first">
              <Input id="p-first" value={person.firstName} onChange={(e) => setPerson({ ...person, firstName: e.target.value })} autoFocus />
            </Field>
            <Field label="Last name" htmlFor="p-last">
              <Input id="p-last" value={person.lastName} onChange={(e) => setPerson({ ...person, lastName: e.target.value })} />
            </Field>
            <Field label="Phone" htmlFor="p-phone">
              <Input id="p-phone" type="tel" value={person.phone} onChange={(e) => setPerson({ ...person, phone: e.target.value })} />
            </Field>
            <Field
              label={link.parent_guardian ? "Email (needed for a parent or guardian)" : "Email"}
              htmlFor="p-email"
              hint={link.parent_guardian ? "It is how they get into the app and receive notices." : undefined}
            >
              <Input id="p-email" type="email" required={link.parent_guardian} value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} />
            </Field>
          </div>
          <button type="button" onClick={() => setIsNew(false)} className="text-xs text-nq-acc hover:underline">
            Back to the search
          </button>
        </div>
      )}

      {who && (
        <LinkFields
          childName={childName}
          link={link}
          // Choosing another relationship in a new person sets its usual ticks again.
          onChange={(next) => setLink(next.relationship === link.relationship ? next : { ...next, ...ticksFor(next.relationship) })}
        />
      )}

      {who && editable.length > 0 && (
        <div className="rounded-lg bg-nq-page px-3 py-2.5 text-sm">
          <p className="mb-1 text-nq-ink2">The same for a brother or sister?</p>
          {editable.map((s) => (
            <label key={s.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={alsoFor.includes(s.id)}
                onChange={(e) => setAlsoFor(e.target.checked ? [...alsoFor, s.id] : alsoFor.filter((x) => x !== s.id))}
              />
              Yes, the same for {s.firstName}
            </label>
          ))}
        </div>
      )}

      <FormError message={problem ?? error} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => onDone(null)} disabled={pending}>
          Cancel
        </Button>
        {who && (
          <Button
            disabled={pending}
            onClick={() => {
              if (link.parent_guardian && chosen && !chosen.email) {
                setProblem(`${chosen.firstName} has no email. Add it in their file first: a parent or guardian needs one.`);
                return;
              }
              setProblem(null);
              run(() => addPerson({ childId, contactId: chosen?.id ?? null, person: chosen ? null : person, link, alsoFor }), (m) => onDone(m));
            }}
          >
            {pending ? "Adding..." : "Add"}
          </Button>
        )}
      </div>
    </div>
  );
}

export function EditLinkForm({
  childId,
  childName,
  person,
  inFile,
  onDone,
}: {
  childId: string;
  childName: string;
  person: PersonOfChild;
  /** Opened from the adult's own file: no link to it. */
  inFile?: boolean;
  onDone: (message: string | null) => void;
}) {
  const [link, setLink] = useState<ChildLink>(person.link);
  const [problem, setProblem] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-4">
      <p className="text-sm text-nq-ink2">
        {[person.phone, person.email].filter(Boolean).join(" · ") || "No phone or email."}{" "}
        {!inFile && (
          <Link href={`/master-data/parents/${person.contactId}`} className="text-nq-acc hover:underline">
            Open their file
          </Link>
        )}
      </p>
      <LinkFields childName={childName} link={link} onChange={setLink} />
      <FormError message={problem ?? error} />
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="text-nq-bad"
          disabled={pending}
          onClick={() => {
            if (window.confirm(`Take ${person.firstName} out of ${childName}'s people? They stay with their other children.`)) {
              run(() => removePersonLink(childId, person.contactId), (m) => onDone(m));
            }
          }}
        >
          Remove from {childName}
        </Button>
        <span className="flex-1" />
        <Button variant="outline" onClick={() => onDone(null)} disabled={pending}>
          Cancel
        </Button>
        <Button
          disabled={pending}
          onClick={() => {
            if (link.parent_guardian && !person.link.parent_guardian && !person.email) {
              setProblem(`${person.firstName} has no email. Add it in their file first: a parent or guardian needs one.`);
              return;
            }
            setProblem(null);
            run(() => updatePersonLink(childId, person.contactId, link), (m) => onDone(m));
          }}
        >
          {pending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
