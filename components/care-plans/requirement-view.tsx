"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Copy, History, Plus, Trash2 } from "lucide-react";
import { ChatButton } from "@/components/chat/chat-panel";
import { addNote, archivePlan, deletePlan, openPlanChat, signPlan } from "@/lib/care-plans/actions";
import { saveRequirement } from "@/lib/care-plans/requirement-actions";
import { changedFields, REPLACED_BY_COPY, type ChangedField } from "@/lib/care-plans/requirement";
import { isDue, STATE_LABELS, STATE_TONES, type PlanState, type PlanStatus } from "@/lib/care-plans/model";
import { setChildNeed } from "@/lib/children/actions";
import { formatDate } from "@/lib/date-format";
import type { Answers, FormContent, PlanSigner } from "@/lib/forms/types";
import { BackLink, Panel, Pill } from "@/components/app-shell/page-parts";
import { FormError, Notice, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { RemindButton } from "@/components/care-plans/requirement-buttons";
import type { RequirementSheetBasics } from "@/components/care-plans/requirement-new";
import { later, SignatureTable, type SignatureRow } from "@/components/care-plans/signature-table";
import { FormSheet } from "@/components/forms/form-sheet";
import { RenewalDate } from "@/components/care-plans/renewal-date";
import { RENEWAL_FIELD } from "@/lib/care-plans/model";
import { DataList } from "@/components/list/data-list";
import { SignatureBox } from "@/components/signature/signature-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// The sheet of one Parent Requirement (docs/base-parent-requirements.md; Irene, 16/12/2026; mockup
// nqsphere-care-parent-requirements.html): read, sign in your row, change and print. One page for the educator, the
// coordinator and the parent. The staff also have the History and Archive.

export type RequirementShown = {
  id: string;
  childId: string;
  childName: string;
  born: string | null;
  title: string;
  status: PlanStatus;
  state: PlanState;
  revision: number;
  currentRevision: number;
  access: "edit" | "view" | "parent" | "care";
  isParent: boolean;
  readOnly: boolean;
  parentName: string | null;
  educatorName: string | null;
  createdByName: string;
  created: string;
  sent: string;
  renewal: string | null;
  archivedReason: string | null;
  renewalId: string | null;
  changedByName: string | null;
  changeReason: string | null;
  /** Whose signature is next. */
  next: PlanSigner | null;
};

export type RequirementSignature = { role: PlanSigner; name: string; date: string; image: string | null };
export type RequirementEvent = { id: string; at: string; when: string; revision: number; who: string; what: string };

const first = (name: string | null, otherwise: string) => name?.split(" ")[0] ?? otherwise;

/** The words before, under the answer that changed (in yellow). */
function before(changes: ChangedField[]): Record<string, React.ReactNode> {
  return Object.fromEntries(
    changes.map((c) => [
      c.key,
      <p key={c.key} className="mt-1 rounded-md bg-nq-warnbg px-2 py-1 text-[13px]">
        <span className="font-medium text-nq-warn">Changed.</span> Before: <del className="text-nq-ink2">{c.before || "nothing"}</del>
      </p>,
    ]),
  );
}

export function RequirementView({
  href,
  kindKey,
  frameKind,
  plan,
  reading,
  frame,
  answers,
  links,
  changes,
  signers,
  signatures,
  events,
  versions,
  lastOfChild,
  sheet,
}: {
  href: string;
  kindKey: string;
  frameKind: string;
  plan: RequirementShown;
  /** Reading an old signed version: its number. */
  reading: number | null;
  frame: FormContent;
  answers: Answers;
  links: Record<string, string>;
  /** What is not as it was before the last change. */
  changes: ChangedField[];
  signers: PlanSigner[];
  signatures: RequirementSignature[];
  events: RequirementEvent[];
  versions: { revision: number; saved: string }[];
  lastOfChild: boolean;
  sheet: RequirementSheetBasics;
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [win, setWin] = useState<"history" | "archive" | "delete" | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const { pending, error, run } = useAction();

  const current = reading === null;
  const staff = plan.access === "edit" || plan.access === "view";
  const myRole: PlanSigner | null = plan.access === "view" ? "educator" : plan.access === "edit" ? "service" : plan.access === "parent" && plan.isParent ? "parent" : null;
  const open = current && plan.status !== "archived";
  const myTurn = open && plan.next !== null && plan.next === myRole;
  const parentTurn = myTurn && myRole === "parent";
  // Signed by everybody is never touched: a new copy (Irene, 23/12/2026; docs/base-documentos-firmados.md).
  const signed = plan.status === "signed";
  // Plan rules "Coordinator only": the educator reads and signs, nothing else (Irene, 23/12/2026).
  const writes = staff && !plan.readOnly;
  const canChange = open && !signed && (writes || parentTurn);
  // Who signs as they change it: the coordinator only writes it.
  const writer: PlanSigner | null = plan.access === "edit" ? null : myRole;
  const signedByOthers = signatures.some((s) => s.role !== writer);
  const askReason = staff && signedByOthers;

  const names: Record<PlanSigner, string> = {
    parent: plan.parentName ?? "The parent",
    educator: plan.educatorName ?? "The educator",
    service: "Coordinator",
  };
  const label = (role: PlanSigner) => {
    const signed = signatures.find((s) => s.role === role);
    const name = signed?.name ?? names[role];
    return role === "service" ? (signed ? `${name} (coordinator)` : name) : `${name} (${role})`;
  };
  const sendTo = writer === "parent" ? first(plan.educatorName, "the educator") : first(plan.parentName, "the parent");

  const signNow = () =>
    run(
      async () => {
        const result = await signPlan(kindKey, plan.id, image);
        return result.error !== undefined ? { error: result.error } : { ok: result.ok };
      },
      (message) => setNotice(message),
    );

  /** The signatures table: what was signed, and where this person signs. */
  const rows = (writing: boolean): SignatureRow[] => {
    // While changing it, the order of the new signatures: who writes signs first.
    const order: PlanSigner[] = writing
      ? [...(writer ? [writer] : []), ...(["parent", "educator", "service"] as PlanSigner[]).filter((r) => r !== writer && signers.includes(r))]
      : signers;
    return order.map((role): SignatureRow => {
      if (writing) {
        const who = label(role);
        if (role === writer) {
          return { who, note: "Sign to send it", cell: <SignatureBox onChange={setImage} label="Sign here with your finger or mouse" />, pad: true };
        }
        return { who, cell: later("Signs again after the change") };
      }
      const signed = signatures.find((s) => s.role === role);
      if (signed) {
        return {
          who: label(role),
          date: signed.date,
          cell: signed.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- a data URL
            <img src={signed.image} alt={`Signature of ${signed.name}`} className="h-14" />
          ) : (
            later("Signed")
          ),
        };
      }
      if (myTurn && role === myRole) {
        return {
          who: label(role),
          note: "Your turn",
          pad: true,
          cell: (
            <div className="space-y-2">
              <SignatureBox onChange={setImage} label="Sign here with your finger or mouse" />
              <FormError message={error} />
              <Button type="button" disabled={pending || !image} onClick={signNow}>
                {pending ? "Signing..." : "Sign"}
              </Button>
            </div>
          ),
        };
      }
      return { who: label(role), cell: later(plan.next === role ? `Sent ${plan.sent}, not signed yet` : "Signs after") };
    });
  };

  const facts: [string, string][] = [
    ["Child", plan.childName],
    ["Date of birth", plan.born ?? "—"],
    ["Parent", plan.parentName ?? "—"],
    ["Educator", plan.educatorName ?? "—"],
    ["Created", plan.created],
    ["Renewal", plan.renewal ?? "—"],
    ["Version", String(reading ?? plan.revision)],
  ];

  const archived = plan.status === "archived";

  return (
    <>
      <BackLink href={href} label="Parent Requirements" />
      <div className="mb-1 flex flex-wrap items-center gap-3 pr-28">
        <h1 className="text-2xl font-medium">
          {plan.childName} · {plan.title}
        </h1>
        <Pill tone={STATE_TONES[plan.state]}>{STATE_LABELS[plan.state]}</Pill>
      </div>
      <p className="mb-3 text-[13px] text-nq-ink2">Started by {plan.createdByName}</p>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {staff && plan.parentName && (
          <ChatButton open={() => openPlanChat(kindKey, plan.id)}>Chat with {first(plan.parentName, "the parent")}</ChatButton>
        )}
        {plan.access === "parent" && (
          <ChatButton open={() => openPlanChat(kindKey, plan.id)}>Chat with {first(plan.educatorName, "the educator")}</ChatButton>
        )}
        {staff && (
          <Button type="button" variant="outline" onClick={() => setWin("history")}>
            <History className="size-4" strokeWidth={1.75} /> History
          </Button>
        )}
        {writes && open && signed && (
          <Button asChild variant="outline">
            {plan.renewalId ? (
              <Link href={`${href}/${plan.renewalId}`}>Open the new copy</Link>
            ) : (
              <Link href={`${href}/new?renew=${plan.id}`}>
                <Copy className="size-4" strokeWidth={1.75} /> {isDue(plan.state) ? "Renew (new copy)" : "Make a new copy"}
              </Link>
            )}
          </Button>
        )}
        {writes && open && (
          <Button type="button" variant="outline" onClick={() => setWin("archive")}>
            <Archive className="size-4" strokeWidth={1.75} /> Archive
          </Button>
        )}
        {/* Never signed: it can be deleted; once signed it is only archived (Irene, 20/12/2026). */}
        {writes && open && (plan.status === "draft" || plan.status === "waiting") && plan.revision === 1 && signatures.length === 0 && (
          <Button type="button" variant="outline" onClick={() => setWin("delete")}>
            <Trash2 className="size-4" strokeWidth={1.75} /> Delete
          </Button>
        )}
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />

      {!current && (
        <Panel className="mb-4 flex flex-wrap items-center justify-between gap-2 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <span>You are reading version {reading}, as it was signed. It can&apos;t be changed.</span>
          <Link href={`${href}/${plan.id}`} className="font-medium text-nq-acc">
            Back to the current version
          </Link>
        </Panel>
      )}
      {archived && (
        <Panel className="mb-4 text-[13px] text-nq-ink2">Archived{plan.archivedReason ? `: ${plan.archivedReason}` : ""}.</Panel>
      )}

      {open && changes.length > 0 && (
        <Panel className="mb-4 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <span className="font-medium">{plan.changedByName ?? "Somebody"} changed it.</span> What changed is marked in yellow.
          {plan.changeReason && ` Why: ${plan.changeReason}`}
          {myTurn && " Read the change and sign again."}
        </Panel>
      )}
      {parentTurn && changes.length === 0 && (
        <Panel className="mb-4 border-nq-acc bg-nq-accbg text-[13px]">
          Read it. If something is not right, change it here and then sign. {first(plan.educatorName, "The educator")} will see what you changed.
        </Panel>
      )}
      {myTurn && !parentTurn && changes.length === 0 && (
        <Panel className="mb-4 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          Read it and sign in your row. If something is not clear, chat with {first(plan.parentName, "the parent")} first. If you change it,{" "}
          {first(plan.parentName, "the parent")} has to sign again.
        </Panel>
      )}
      {open && plan.next === "parent" && plan.access !== "parent" && (
        <Panel className="mb-4 flex flex-wrap items-center gap-3 border-nq-acc bg-nq-accbg text-[13px]">
          <span className="flex-1">
            Waiting for {first(plan.parentName, "the parent")} to sign. Sent on {plan.sent}.
          </span>
          {staff && <RemindButton planId={plan.id} name={first(plan.parentName, "")} />}
        </Panel>
      )}
      {open && plan.next === "educator" && plan.access === "edit" && (
        <Panel className="mb-4 flex flex-wrap items-center gap-3 border-nq-acc bg-nq-accbg text-[13px]">
          <span className="flex-1">
            Waiting for {first(plan.educatorName, "the educator")} to sign. Sent on {plan.sent}.
          </span>
          <RemindButton planId={plan.id} name={first(plan.educatorName, "")} />
        </Panel>
      )}
      {open && plan.access === "parent" && !plan.isParent && (
        <Panel className="mb-4 border-nq-acc bg-nq-accbg text-[13px]">
          This was sent to {plan.parentName}. You can read it and chat with {first(plan.educatorName, "the educator")}; only{" "}
          {first(plan.parentName, "that parent")} can change it and sign it.
        </Panel>
      )}
      {open && isDue(plan.state) && writes && (
        <Panel className="mb-4 flex flex-wrap items-center gap-3 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <span className="flex-1">
            {plan.state === "expired" ? "Expired on" : "Renewal on"} {plan.renewal}. Check with {first(plan.parentName, "the parent")} that it is still right.
          </span>
          {plan.renewalId ? (
            <Link href={`${href}/${plan.renewalId}`} className="font-medium text-nq-acc">
              Open the new copy
            </Link>
          ) : (
            <>
              <Button type="button" size="sm" variant="outline" onClick={() => setWin("archive")}>
                Not needed any more
              </Button>
              <Button asChild size="sm">
                <Link href={`${href}/new?renew=${plan.id}`}>Renew (new copy)</Link>
              </Button>
            </>
          )}
        </Panel>
      )}

      <div>
        <FormSheet
          kindKey={frameKind}
          title="Parent Requirement Acknowledgement"
          subtitle={sheet.serviceName}
          content={frame}
          answers={answers}
          links={links}
          ctx={{ today: sheet.today }}
          serviceId={sheet.serviceId}
          serviceName={sheet.serviceName}
          dateFormat={sheet.dateFormat}
          timeZone={sheet.timeZone}
          created={plan.created}
          // The renewal date is the educator's and the coordinator's to set.
          lockedFields={plan.access === "parent" ? [RENEWAL_FIELD] : undefined}
          canEdit={canChange}
          startEditing={parentTurn}
          editLabel={parentTurn ? "Change or sign" : "Change it"}
          extras={{
            ...before(changes),
            ...(open && writes && plan.status !== "signed"
              ? { [RENEWAL_FIELD]: <RenewalDate kindKey={kindKey} planId={plan.id} date={String(answers[RENEWAL_FIELD] ?? "")} /> }
              : {}),
          }}
          header={
            <dl className="grid gap-x-6 gap-y-3 border-b border-nq-line px-6 py-4 text-[13px] sm:grid-cols-3">
              {/* The dates are in their own box of the sheet (Irene, 22/12/2026). */}
              {facts.filter(([name]) => name !== "Created" && name !== "Renewal").map(([name, value]) => (
                <div key={name}>
                  <dt className="text-xs text-nq-ink3">{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          }
          signatures={(editing) => (
            <SignatureTable
              read={!editing}
              rows={
                !editing
                  ? rows(false)
                  : parentTurn
                    ? rows(false).map((r) => (r.note ? { ...r, cell: <SignatureBox onChange={setImage} label="Sign here with your finger or mouse" />, pad: true } : r))
                    : rows(true)
              }
            />
          )}
          beforeSave={
            (askReason || signedByOthers) && (
            <div className="space-y-3">
              {askReason && (
                <label className="nq-label">
                  Why do you change it? (it is written in History, and the other one reads it)
                  <textarea className={`${textareaClass} mt-1`} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
                </label>
              )}
              {signedByOthers && (
                <p className="text-xs text-nq-ink3">
                  {parentTurn ? "If you change something, t" : "T"}he other signatures are taken away (they stay in History) and have to be drawn again.
                </p>
              )}
            </div>
            )
          }
          saveLabel={parentTurn ? "Sign" : writer ? `Sign and send to ${sendTo}` : `Send to ${sendTo}`}
          onSave={async (draft) => {
            // The parent who changes nothing only signs.
            if (parentTurn && changedFields(frame, answers, draft as Answers).length === 0) return signPlan(kindKey, plan.id, image);
            return saveRequirement({ planId: plan.id, answers: draft, signature: image, reason });
          }}
          onSaved={(message) => setNotice(message)}
          printLines={facts}
          printSignatures={signers.map((role) => {
            const signed = signatures.find((s) => s.role === role);
            return { title: label(role), name: signed?.name ?? null, when: signed?.date ?? null, image: signed?.image ?? null };
          })}
        />
      </div>

      <Modal open={win === "history"} onClose={() => setWin(null)} title={`History · ${plan.childName} · ${plan.title}`} wide>
        <HistoryWindow
          href={href}
          kindKey={kindKey}
          planId={plan.id}
          parentName={plan.parentName}
          events={events}
          versions={versions}
          current={plan.currentRevision}
          sheet={sheet}
        />
      </Modal>
      <Modal open={win === "delete"} onClose={() => setWin(null)} title="Delete this acknowledgement?">
        <div className="space-y-3">
          <p className="text-[13px] text-nq-ink2">
            It was never signed. Deleting it removes it and its history for good, and the child will be missing it again until you make a new one. Once
            signed, it can only be archived.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setWin(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={() => run(() => deletePlan(kindKey, plan.id), () => router.push(href))}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
      <Modal open={win === "archive"} onClose={() => setWin(null)} title="Archive this acknowledgement?">
        <ArchiveForm
          kindKey={kindKey}
          planId={plan.id}
          childId={plan.childId}
          lastOfChild={lastOfChild}
          onClose={() => setWin(null)}
          onDone={(message) => {
            setWin(null);
            setNotice(message);
          }}
        />
      </Modal>
    </>
  );
}

function HistoryWindow({
  href,
  kindKey,
  planId,
  parentName,
  events,
  versions,
  current,
  sheet,
}: {
  href: string;
  kindKey: string;
  planId: string;
  parentName: string | null;
  events: RequirementEvent[];
  versions: { revision: number; saved: string }[];
  current: number;
  sheet: RequirementSheetBasics;
}) {
  const today = sheet.today;
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(today);
  const [withWhom, setWithWhom] = useState(parentName ?? "");
  const [text, setText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-4">
      <Notice message={notice} onClose={() => setNotice(null)} />
      {adding ? (
        <div className="space-y-3 rounded-[12px] border border-nq-line p-3">
          <p className="text-xs text-nq-ink3">A call, a visit or an email outside NQSphere. Only the staff see it.</p>
          <label className="nq-label">
            Date
            <Input type="date" className="mt-1 max-w-[180px]" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="nq-label">
            With (also someone who is not in the app)
            <Input className="mt-1" value={withWhom} maxLength={120} onChange={(e) => setWithWhom(e.target.value)} />
          </label>
          <label className="nq-label">
            What was said
            <textarea className={`${textareaClass} mt-1`} value={text} maxLength={350} onChange={(e) => setText(e.target.value)} />
          </label>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  async () => {
                    if (!withWhom.trim() || !text.trim()) return { error: "Write who you talked to and what was said." };
                    const day = date ? formatDate(date, sheet.dateFormat, sheet.timeZone) : formatDate(today, sheet.dateFormat, sheet.timeZone);
                    const result = await addNote(kindKey, planId, `${day} · with ${withWhom.trim()}: ${text.trim()}`);
                    return result.error !== undefined ? { error: result.error } : { ok: result.ok };
                  },
                  (message) => {
                    setNotice(message);
                    setText("");
                    setAdding(false);
                  },
                )
              }
            >
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="size-4" strokeWidth={1.75} /> Add a note
          </Button>
        </div>
      )}
      <DataList
        id="requirement-history"
        noun={["line", "lines"]}
        empty="Nothing yet."
        columns={[
          { key: "when", label: "When", type: "date" },
          { key: "version", label: "Version", type: "number" },
          { key: "who", label: "Who" },
          { key: "what", label: "What" },
        ]}
        rows={events.map((e) => ({
          id: e.id,
          cells: {
            when: { value: e.at, text: e.when, show: e.when },
            version: { value: e.revision },
            who: { value: e.who },
            what: { value: e.what },
          },
        }))}
      />
      {versions.length > 0 && (
        <p className="text-[13px] text-nq-ink2">
          Signed versions:{" "}
          {versions.map((v) => (
            <Link key={v.revision} href={`${href}/${planId}${v.revision === current ? "" : `?v=${v.revision}`}`} className="mr-3 text-nq-acc">
              Version {v.revision} ({v.saved})
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

const ARCHIVE_REASONS = ["No longer needed", "The child left the service", "Replaced by another one", REPLACED_BY_COPY, "Other"];

function ArchiveForm({
  kindKey,
  planId,
  childId,
  lastOfChild,
  onClose,
  onDone,
}: {
  kindKey: string;
  planId: string;
  childId: string;
  lastOfChild: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [reason, setReason] = useState(ARCHIVE_REASONS[0]);
  const [detail, setDetail] = useState("");
  const [untick, setUntick] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-nq-ink2">It stops counting for the child. It can still be read and printed in Archived.</p>
      <label className="nq-label">
        Why? (it is written on the document)
        <select className={`${selectClass} mt-1`} value={reason} onChange={(e) => setReason(e.target.value)}>
          {ARCHIVE_REASONS.filter((r) => r !== REPLACED_BY_COPY).map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <textarea className={textareaClass} placeholder="More detail (optional)" value={detail} maxLength={200} onChange={(e) => setDetail(e.target.value)} />
      {lastOfChild && (
        <label className="flex items-start gap-2 text-[13px]">
          <input type="checkbox" className="mt-0.5 size-4 accent-nq-acc" checked={untick} onChange={(e) => setUntick(e.target.checked)} />
          It is the child&apos;s last one: also untick &quot;Parent requirements&quot; on the child&apos;s file
        </label>
      )}
      <FormError message={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={pending}
          onClick={() =>
            run(
              async () => {
                const why = detail.trim() ? `${reason}: ${detail.trim()}` : reason;
                const result = await archivePlan(kindKey, planId, why);
                if (result.error !== undefined) return { error: result.error };
                if (lastOfChild && untick) {
                  const unticked = await setChildNeed(childId, "parent_requirements", false, why);
                  if (unticked.error !== undefined) return { ok: `Archived. The box on the child's file was not unticked: ${unticked.error}` };
                }
                return { ok: "Archived." };
              },
              onDone,
            )
          }
        >
          {pending ? "Saving..." : "Archive"}
        </Button>
      </div>
    </div>
  );
}
