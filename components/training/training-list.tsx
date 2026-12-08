"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, FileText, Plus } from "lucide-react";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/app-shell/modal";
import { Pill } from "@/components/app-shell/page-parts";
import { Field, FormError, Notice, selectClass } from "@/components/app-shell/form-parts";
import { useAction } from "@/components/app-shell/use-action";
import { UploadWindow, type Dates } from "@/components/documents/upload-window";
import { DocumentWindow, type ViewItem } from "@/components/documents/document-window";
import { CheckWindow, type CheckItem } from "@/components/documents/check-window";
import { formatDate } from "@/lib/date-format";
import { setDocumentException, withdrawDocument } from "@/lib/documents/actions";
import type { TeamDocument } from "@/lib/documents/types";
import type { DocRule } from "@/lib/documents/view";
import { assignCourse, unassignCourse } from "@/lib/courses/team-actions";
import type { TrainingLine } from "@/lib/training/lines";

export type TrainingPerson = { id: string; name: string; roleNames: string };
export type TrainingRow = { person: TrainingPerson; line: TrainingLine };

type Option = { value: string; label: string };
type Uploading = { person: TrainingPerson; rule: DocRule | null; choices?: DocRule[]; correct?: TeamDocument };

/**
 * The list of training (Irene, 08/12/2026; docs/base-training.md): what is asked and what was done, here or anywhere
 * else. The SAME list for My Training (one person, `mine`) and for All training of who follows the team.
 */
export function TrainingList({
  rows,
  mine,
  toCheck = [],
  links,
  dates,
  meId,
  serviceId,
  assign,
  ask,
}: {
  rows: TrainingRow[];
  /** My Training: the person looking. Absent = the team. */
  mine?: TrainingPerson;
  toCheck?: CheckItem[];
  links: Record<string, string>;
  dates: Dates;
  meId: string;
  serviceId: string;
  /** Who may give courses to people: which ones and to whom. */
  assign?: { courses: Option[]; people: TrainingPerson[] };
  /** Who changes What we ask for: asking or not one person (as in Documents). */
  ask?: { types: Option[]; people: TrainingPerson[] };
}) {
  const [uploading, setUploading] = useState<Uploading | null>(null);
  const [viewing, setViewing] = useState<{ person: TrainingPerson; item: ViewItem } | null>(null);
  const [checking, setChecking] = useState<CheckItem | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const fmt = (d: string) => formatDate(d, dates.dateFormat, dates.timeZone);
  const done = (message: string) => {
    setUploading(null);
    setChecking(null);
    setAssigning(false);
    setAsking(false);
    setNotice(message);
  };

  // "Add training": only what is asked of me; anything else is "Something else".
  const choices = mine
    ? rows.flatMap(({ line }) =>
        line.kind === "asked" && line.item?.rule.acceptsCertificate ? [line.item.rule] : [],
      )
    : [];

  function buttons({ person, line }: TrainingRow) {
    const out: React.ReactNode[] = [];
    const item = line.item;
    const standing = item?.standing;
    const waiting = standing?.waiting ?? null;
    const current = standing?.current ?? null;
    const accepts = Boolean(item?.rule.acceptsCertificate);
    const upload = (label: string, primary = false) => (
      <Button
        key="upload"
        size="sm"
        variant={primary ? "default" : "outline"}
        onClick={() => item && setUploading({ person, rule: item.rule })}
      >
        {label}
      </Button>
    );
    const view = (doc: TeamDocument, isWaiting: boolean) =>
      item && (
        <Button
          key="view"
          size="sm"
          variant="outline"
          onClick={() => setViewing({ person, item: { doc, personName: person.name, rule: item.rule, waiting: isWaiting } })}
        >
          View
        </Button>
      );

    if (mine && line.courseId && !waiting && (line.pending || line.open || !line.how)) {
      out.push(
        <Button key="course" asChild size="sm" variant={line.pending ? "default" : "outline"}>
          <Link href={`/people/courses/${line.courseId}`}>{line.open?.startedAt ? "Continue" : "Start course"}</Link>
        </Button>,
      );
    }
    if (waiting) {
      const check = toCheck.find((c) => c.doc.id === waiting.id);
      if (check) {
        out.push(
          <Button key="check" size="sm" onClick={() => setChecking(check)}>
            Check
          </Button>,
        );
      } else out.push(view(waiting, true));
      if (mine) {
        out.push(
          <Button
            key="withdraw"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(() => withdrawDocument(waiting.id), setNotice)}
          >
            Withdraw
          </Button>,
        );
      }
    } else if (item) {
      if (accepts) {
        if (standing?.sentBack) out.push(upload("Upload again", !line.courseId));
        else if (!current) out.push(upload("Upload certificate", Boolean(line.pending && !line.courseId)));
        else if (standing?.state !== "valid") out.push(upload("Upload the new one"));
      }
      if (current && !current.course) out.push(view(current, false));
    }
    if (line.certificate) {
      out.push(
        <Button key="certificate" asChild size="sm" variant="outline">
          <Link href={`/people/courses/certificate/${line.certificate}`}>Certificate</Link>
        </Button>,
      );
    }
    if (assign && line.open?.assignedBy) {
      const enrolment = line.open.id;
      out.push(
        <Button
          key="unassign"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => unassignCourse(enrolment), setNotice)}
        >
          Remove assignment
        </Button>,
      );
    }
    const typeId = item?.rule.typeId;
    if (ask && typeId && line.kind === "asked") {
      out.push(
        <Button
          key="stop"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() =>
            run(() => setDocumentException(person.id, typeId, item.onlyHer ? null : "skip", true, "training"), setNotice)
          }
        >
          Stop asking
        </Button>,
      );
    }
    return <span className="inline-flex flex-wrap justify-end gap-1.5">{out}</span>;
  }

  const date = (d: string | null) => ({
    value: d ?? "",
    text: d ? fmt(d) : "",
    also: d ? fmt(d) : undefined,
    show: d ? fmt(d) : <span className="text-nq-ink3">—</span>,
  });

  const listRows: ListRow[] = rows.map((row) => {
    const { person, line } = row;
    const sentBack = line.item?.standing.sentBack;
    const note = [
      line.due && line.status.label !== "Valid" ? `Due ${fmt(line.due)}` : null,
      line.percent > 0 && line.percent < 100 ? `${line.percent}%` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    const how = line.how === "course" ? "Our course" : line.how === "certificate" ? "Certificate" : null;
    return {
      id: `${person.id}:${line.key}`,
      cells: {
        person: {
          value: person.name,
          also: person.roleNames,
          show: <span className="font-medium">{person.name}</span>,
        },
        training: {
          value: line.name,
          also: sentBack?.comment ?? undefined,
          show: (
            <>
              <p className="font-medium">{line.name}</p>
              {sentBack?.comment && <p className="text-xs text-nq-bad">Sent back: {sentBack.comment}</p>}
            </>
          ),
        },
        type: {
          value: line.type,
          show: <span className={line.type === "Optional" ? "text-nq-ink3" : undefined}>{line.type}</span>,
        },
        status: {
          value: line.status.label,
          also: note || undefined,
          show: (
            <>
              <Pill tone={line.status.tone}>{line.status.label}</Pill>
              {note && <p className="mt-0.5 text-xs text-nq-ink3">{note}</p>}
            </>
          ),
        },
        done: date(line.doneOn),
        until: date(line.validUntil),
        how: {
          value: how,
          show: how ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-nq-ink2">
              {line.how === "course" ? (
                <BookOpen className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
              ) : (
                <FileText className="size-3.5 text-nq-ink3" strokeWidth={1.75} />
              )}
              {how}
            </span>
          ) : (
            <span className="text-nq-ink3">—</span>
          ),
        },
        buttons: { show: buttons(row) },
      },
    };
  });

  const columns: ListColumn[] = [
    ...(mine ? [] : [{ key: "person", label: "Person" }]),
    { key: "training", label: "Training" },
    { key: "type", label: "Type" },
    { key: "status", label: "Status" },
    { key: "done", label: "Done on", type: "date" },
    { key: "until", label: "Valid until", type: "date" },
    { key: "how", label: "How" },
    { key: "buttons", label: "", align: "right" },
  ];

  return (
    <div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <FormError message={assigning ? null : error} />
      <DataList
        id={mine ? "training" : "all"}
        columns={columns}
        rows={listRows}
        noun={["training", "trainings"]}
        empty={mine ? "Nothing yet. Add the training you have done." : "Nothing yet."}
        actions={
          <>
            {mine && (
              <Button size="sm" onClick={() => setUploading({ person: mine, rule: null, choices })}>
                <Plus strokeWidth={1.75} /> Add training
              </Button>
            )}
            {ask && (
              <Button size="sm" variant="outline" onClick={() => setAsking(true)}>
                Ask one person
              </Button>
            )}
            {assign && (
              <Button size="sm" onClick={() => setAssigning(true)}>
                <Plus strokeWidth={1.75} /> Assign a course
              </Button>
            )}
          </>
        }
      />

      <UploadWindow
        open={uploading !== null}
        onClose={() => setUploading(null)}
        onDone={done}
        area="training"
        rule={uploading?.rule ?? null}
        choices={uploading?.choices}
        correct={uploading?.correct ?? null}
        links={links}
        personId={uploading?.person.id ?? ""}
        personName={uploading?.person.name ?? ""}
        forMe={uploading?.person.id === meId}
        serviceId={serviceId}
        dates={dates}
      />
      <DocumentWindow
        item={viewing?.item ?? null}
        links={links}
        dates={dates}
        onClose={() => setViewing(null)}
        onCorrect={
          viewing && !viewing.item.waiting
            ? (i) => {
                setUploading({ person: viewing.person, rule: i.rule, correct: i.doc });
                setViewing(null);
              }
            : undefined
        }
        onUpload={
          viewing && !viewing.item.waiting && viewing.item.rule.acceptsCertificate
            ? (i) => {
                setUploading({ person: viewing.person, rule: i.rule });
                setViewing(null);
              }
            : undefined
        }
      />
      <CheckWindow item={checking} links={links} dates={dates} onClose={() => setChecking(null)} onDone={done} />
      {ask && (
        <Modal open={asking} onClose={() => setAsking(false)} title="Ask one person">
          <AskForm types={ask.types} people={ask.people} onDone={done} />
        </Modal>
      )}
      {assign && (
        <Modal open={assigning} onClose={() => setAssigning(false)} title="Assign a course">
          <AssignForm courses={assign.courses} people={assign.people} onDone={done} />
        </Modal>
      )}
    </div>
  );
}

/** One training for one person: whatever the roles ask. It also takes back a "Stop asking". */
function AskForm({ types, people, onDone }: { types: Option[]; people: TrainingPerson[]; onDone: (message: string) => void }) {
  const [person, setPerson] = useState("");
  const [type, setType] = useState("");
  const [required, setRequired] = useState(true);
  const { pending, error, run } = useAction();

  if (!types.length) return <p className="text-sm text-nq-ink2">Add the training to What we ask for first.</p>;
  const pick = (id: string, label: string, value: string, set: (v: string) => void, options: Option[]) => (
    <Field label={label} htmlFor={id}>
      <select id={id} className={selectClass} value={value} onChange={(e) => set(e.target.value)}>
        <option value="">Choose...</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
  return (
    <div className="space-y-4">
      {pick("ask-person", "Person *", person, setPerson, people.map((p) => ({ value: p.id, label: p.name })))}
      {pick("ask-type", "Training *", type, setType, types)}
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
        Required <span className="text-nq-ink3">(unticked: optional)</span>
      </label>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={pending || !person || !type}
          onClick={() => run(() => setDocumentException(person, type, "add", required, "training"), onDone)}
        >
          {pending ? "Saving..." : "Ask"}
        </Button>
      </div>
    </div>
  );
}

function AssignForm({
  courses,
  people,
  onDone,
}: {
  courses: Option[];
  people: TrainingPerson[];
  onDone: (message: string) => void;
}) {
  const [course, setCourse] = useState("");
  const [due, setDue] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const { pending, error, run } = useAction();
  const toggle = (id: string) =>
    setPicked((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (!courses.length) return <p className="text-sm text-nq-ink2">There are no published courses yet.</p>;
  return (
    <div className="space-y-4">
      <Field label="Course *" htmlFor="assign-course">
        <select id="assign-course" className={selectClass} value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">Choose...</option>
          {courses.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Due date (optional)" htmlFor="assign-due">
        <Input id="assign-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
      </Field>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[13px]">
          <p className="text-nq-ink2">Who *</p>
          <span className="flex gap-3">
            <button type="button" className="text-nq-acc" onClick={() => setPicked(new Set(people.map((p) => p.id)))}>
              All
            </button>
            <button type="button" className="text-nq-acc" onClick={() => setPicked(new Set())}>
              None
            </button>
          </span>
        </div>
        <div className="max-h-56 divide-y divide-nq-line overflow-y-auto rounded-lg border border-nq-line">
          {people.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center gap-2.5 px-3 py-1.5 text-[13px]">
              <input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
              <span className="flex-1">{p.name}</span>
              <span className="text-xs text-nq-ink3">{p.roleNames}</span>
            </label>
          ))}
        </div>
      </div>
      <p className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
        An assigned course is compulsory for that person: they get an email and it shows in their To do.
      </p>
      <FormError message={error} />
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={pending || !course || picked.size === 0}
          onClick={() => run(() => assignCourse(course, [...picked], due), onDone)}
        >
          {pending ? "Assigning..." : "Assign"}
        </Button>
      </div>
    </div>
  );
}
