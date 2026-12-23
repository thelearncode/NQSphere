"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Circle, CircleDot, Compass, Siren } from "lucide-react";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { planKind } from "@/lib/care-plans/kinds";
import { ChatButton } from "@/components/chat/chat-panel";
import { addNote, archivePlan, askApproval, copyPlan, decideApproval, deletePlan, openPlanChat, parentEdit, remindParent, returnPlan, savePlan, sendPlan, signPlan, takeBackApproval, updateDesign, withdrawPlan } from "@/lib/care-plans/actions";
import { RENEWAL_FIELD, type ApprovalState } from "@/lib/care-plans/model";
import {
  quickItems,
  SIGNATURES_SECTION,
  MEDICATION_SECTION, parentEditsKind, parentSections, staffSections,
  isDue,
  STATE_LABELS,
  STATE_TONES,
  type LifeStep,
  type PlanState,
  type PlanStatus,
} from "@/lib/care-plans/model";
import type { PlanSigner } from "@/lib/forms/types";
import type { Answers, FormContent } from "@/lib/forms/types";
import { BackLink, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { FormError, Notice, textareaClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { FormSheet, type SheetHandle } from "@/components/forms/form-sheet";
import { RenewalDate } from "@/components/care-plans/renewal-date";
import { DataList } from "@/components/list/data-list";
import { Suggestions, type SuggestTarget } from "@/components/care-plans/suggestions";
import type { Suggestion } from "@/lib/care-plans/read";
import { SignatureBox } from "@/components/signature/signature-box";
import { later, SignatureTable, type SignatureRow } from "@/components/care-plans/signature-table";
import { OpenedMark, OrderFiles, WhoOpened } from "@/components/care-plans/order-extras";
import type { StoredFile } from "@/lib/files/upload";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The page of one plan (docs/base-medical-condition.md, NQSphere; mockup nqsphere-care-medical-conditions.html): the
// life strip, the five parts, the sheet, the signatures and the history. The same page for every kind of plan and for
// every role: the staff prepare and send it, the parent fills in their part and signs, the educator and the service sign.

export type PlanSheetBasics = { serviceId: string; dateFormat: DateFormat; timeZone: string; today: string; serviceName: string };

export type SignatureShown = { id: string; role: PlanSigner; name: string; at: string; revision: number; image?: string };
export type EventShown = { id: string; revision: number; text: string; byName: string; at: string };
export type VersionShown = { revision: number; savedAt: string; savedBy: string; changed: string; signedBy: string };

const ROLE_LABELS: Record<PlanSigner, string> = { parent: "Parent", educator: "Educator", service: "Service" };

function Strip({ steps, createHref }: { steps: LifeStep[]; /** Where the staff create the Medication form (only once the plan was sent). */ createHref?: string }) {
  return (
    <ol className="mb-4 flex flex-wrap gap-2">
      {steps.map((s) => (
        <li
          key={s.key}
          className={cn(
            "flex min-w-[150px] flex-1 items-start gap-2 rounded-[12px] border px-3 py-2 text-[13px]",
            s.state === "done" && "border-nq-ok/30 bg-nq-okbg",
            s.state === "now" && "border-nq-acc bg-nq-accbg",
            s.state === "todo" && "border-nq-warn/40 bg-nq-warnbg",
            s.state === "wait" && "border-nq-line bg-white text-nq-ink3",
          )}
        >
          {s.state === "done" ? (
            <Check className="mt-0.5 size-4 shrink-0 text-nq-ok" strokeWidth={2} />
          ) : s.state === "now" ? (
            <CircleDot className="mt-0.5 size-4 shrink-0 text-nq-acc" strokeWidth={1.75} />
          ) : s.state === "todo" ? (
            <CircleDot className="mt-0.5 size-4 shrink-0 text-nq-warn" strokeWidth={1.75} />
          ) : (
            <Circle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          )}
          <span>
            <span className="block font-medium">{s.title}</span>
            {s.who && <span className="block text-xs">{s.who}</span>}
            {s.detail && <span className="block text-xs">{s.detail}</span>}
            {createHref && s.key === "med_signed" && s.state === "todo" && (
              <Link href={createHref} className="mt-1 block text-xs font-medium text-nq-acc underline">
                Create the Medication form
              </Link>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** A window that asks for a reason (take it back, archive). */
function ReasonWindow({
  open,
  title,
  question,
  button,
  onClose,
  onDone,
}: {
  open: boolean;
  title: string;
  question: string;
  button: string;
  onClose: () => void;
  onDone: (reason: string) => Promise<{ ok?: string; error?: string }>;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <ReasonForm question={question} button={button} onClose={onClose} onDone={onDone} />
    </Modal>
  );
}

function ReasonForm({
  question,
  button,
  onClose,
  onDone,
}: {
  question: string;
  button: string;
  onClose: () => void;
  onDone: (reason: string) => Promise<{ ok?: string; error?: string }>;
}) {
  const [reason, setReason] = useState("");
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-3">
      <label className="nq-label">{question}</label>
      <textarea className={textareaClass} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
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
                const result = await onDone(reason);
                return result.error !== undefined ? { error: result.error } : { ok: result.ok ?? "" };
              },
              () => onClose(),
            )
          }
        >
          {pending ? "Saving..." : button}
        </Button>
      </div>
    </div>
  );
}

// At the end of the plan, not in a window: whoever's turn it is reads it and signs there (Irene, 22/12/2026). `signing`
// lives in the screen: saving what a parent changed draws the sheet again, and an error must not be lost with it.
function SignForm({ sentence, blocked, signing, onReturn, onSign }: { sentence: string; blocked?: string; signing: ReturnType<typeof useAction>; onReturn?: () => void; onSign: (image: string | null) => Promise<{ ok?: string; error?: string }> }) {
  const [image, setImage] = useState<string | null>(null);
  const { pending, error, run } = signing;
  return (
    <div className="space-y-3">
      <p className="whitespace-pre-line text-sm leading-relaxed">{sentence}</p>
      <div className="w-full sm:w-[340px]">
        <SignatureBox onChange={setImage} label="Sign here with your finger or mouse" />
      </div>
      {blocked && <p className="text-[13px] font-medium text-nq-warn">{blocked}</p>}
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        {onReturn && (
          <Button type="button" variant="outline" disabled={pending} onClick={onReturn}>
            Return with a comment
          </Button>
        )}
        <Button
          type="button"
          disabled={pending || !image || Boolean(blocked)}
          onClick={() =>
            run(
              async () => {
                const result = await onSign(image);
                return result.error !== undefined ? { error: result.error } : { ok: result.ok ?? "" };
              },
              () => {},
            )
          }
        >
          {pending ? "Signing..." : "Sign and save"}
        </Button>
      </div>
    </div>
  );
}

/**
 * The coordinator decides what the educator wrote (Plan rules; Irene, 19/12/2026). Approving sends it to the signatures at
 * once; where the service signs, she draws her signature here too (hers is the first one). "Request changes" returns it
 * to the educator with a comment.
 */
function ApproveWindow({
  open,
  signs,
  sentence,
  onClose,
  onDecide,
}: {
  open: boolean;
  signs: boolean;
  sentence: string;
  onClose: () => void;
  onDecide: (decision: "approved" | "changes_requested", comment: string, image: string | null) => Promise<{ ok?: string; error?: string }>;
}) {
  return (
    <Modal open={open} onClose={onClose} title={signs ? "Approve and sign the plan" : "Approve the plan"} reading={signs}>
      <ApproveForm signs={signs} sentence={sentence} onClose={onClose} onDecide={onDecide} />
    </Modal>
  );
}

function ApproveForm({ signs, sentence, onClose, onDecide }: { signs: boolean; sentence: string; onClose: () => void; onDecide: (decision: "approved" | "changes_requested", comment: string, image: string | null) => Promise<{ ok?: string; error?: string }> }) {
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const { pending, error, run } = useAction();
  const decide = (decision: "approved" | "changes_requested") =>
    run(
      async () => {
        const result = await onDecide(decision, comment, image);
        return result.error !== undefined ? { error: result.error } : { ok: result.ok ?? "" };
      },
      () => onClose(),
    );
  return (
    <div className="space-y-3">
      {asking ? (
        <>
          <label className="nq-label">What does the educator have to change? She reads it and writes to you again.</label>
          <textarea className={textareaClass} value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} />
        </>
      ) : (
        <>
          <p className="text-[13px] text-nq-ink2">
            {signs
              ? "Approving sends the plan to the signatures, and your signature is the first one."
              : "Approving sends the plan to the signatures."}
          </p>
          {signs && (
            <>
              <p className="whitespace-pre-line text-sm leading-relaxed">{sentence}</p>
              <SignatureBox onChange={setImage} label="Sign here with your finger or mouse" />
            </>
          )}
        </>
      )}
      <FormError message={error} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        {asking ? (
          <>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setAsking(false)}>
              Back
            </Button>
            <Button type="button" disabled={pending || !comment.trim()} onClick={() => decide("changes_requested")}>
              {pending ? "Saving..." : "Send it back"}
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setAsking(true)}>
              Request changes
            </Button>
            <Button type="button" disabled={pending || (signs && !image)} onClick={() => decide("approved")}>
              {pending ? "Saving..." : signs ? "Approve and sign" : "Approve"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function PlanView({
  kindKey,
  frameKind,
  backHref,
  backLabel,
  planId,
  childName,
  born,
  title,
  templateName,
  status,
  state,
  revision,
  renewalId,
  frame,
  answers,
  parentReturn,
  parentChanged,
  steps,
  links,
  sheet,
  access,
  isParent,
  myRole,
  signatures,
  events,
  versions,
  changes,
  changedNote,
  reading,
  updatedAt,
  createdByName,
  created,
  dates,
  archivedReason,
  parentName,
  medication,
  medicationHref,
  mayMedicate = true,
  suggestions,
  targets,
  confidential,
  warning,
  opened,
  orderFiles,
  freshRows,
  newDesign,
  approval,
  readOnly,
}: {
  /** The kind of plan (what the actions get). */
  kindKey: string;
  /** The kind of its frame, a form of the engine (the folder of its files). */
  frameKind: string;
  backHref: string;
  backLabel: string;
  planId: string;
  childName: string;
  born: string | null;
  title: string;
  templateName: string | null;
  status: PlanStatus;
  state: PlanState;
  revision: number;
  /** The copy already open to replace this signed plan. */
  renewalId: string | null;
  frame: FormContent;
  answers: Answers;
  /** The parent returned the plan with this comment and it was not sent again yet. */
  parentReturn: string | null;
  /** What the parent changed before signing. */
  parentChanged: string | null;
  steps: LifeStep[];
  links: Record<string, string>;
  sheet: PlanSheetBasics;
  /** edit = coordinator or admin, view = educator, parent. */
  access: "edit" | "view" | "parent" | "care";
  /** The parent logged in is the one the plan goes to. */
  isParent: boolean;
  myRole: PlanSigner | null;
  signatures: SignatureShown[];
  events: EventShown[];
  versions: VersionShown[];
  /** What changed since the last signed version. */
  changes: string[];
  /** Who changed it after somebody had signed, and why; null = the changes are since the last signed version. */
  changedNote: string | null;
  /** Reading an old version: its number. */
  reading: number | null;
  updatedAt: string;
  createdByName: string;
  /** "Created … · Renewal …", for the top of the plan (Irene, 22/12/2026). */
  created: string;
  dates: string;
  archivedReason: string | null;
  parentName: string | null;
  /** null = the plan does not say the child takes medication. */
  medication: { id: string; medicine: string; signed: boolean; received: boolean }[] | null;
  /** Request a Medication form for this plan (Medication opens with the child, the condition and "Only if needed"). */
  medicationHref: string;
  /** false = a parent without "Can authorise medication". */
  mayMedicate?: boolean;
  suggestions: Suggestion[];
  /** The rows an educator can suggest a change in. */
  targets: SuggestTarget[];
  /** Only the staff who care for the child read it (Court Order). */
  confidential: boolean;
  /** Court Order: the plan does not agree with the child's People (shown to the staff). */
  warning?: string | null;
  /** Court Order: who opened it (only for the coordinator). */
  opened?: { id: string; at: string; when: string; byName: string; role: string; what: string }[] | null;
  /** Court Order: the copies of the order, managed here once the plan was sent. */
  orderFiles?: { folder: string; files: StoredFile[] } | null;
  /** Ids of the rows new or changed since the last signed version (in yellow). */
  freshRows: string[];
  /** The service published a newer design than the one this draft keeps. */
  newDesign: boolean;
  /** "asked" = with the coordinator for approval (Plan rules). */
  approval: ApprovalState;
  /** The educator of a "Coordinator only" plan: she reads and signs it. */
  readOnly: boolean;
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [win, setWin] = useState<"return" | "withdraw" | "archive" | "note" | "reopen" | "approve" | "delete" | "medication" | null>(null);
  const { pending, error, run } = useAction();
  const signing = useAction();
  const staff = access === "edit" || access === "view";
  // Plan rules "Coordinator only": the educator reads and signs, nothing else (Irene, 23/12/2026).
  const writes = staff && !readOnly;
  const current = reading === null;
  // Court Order: the photo of the person who must not collect, in the "At pick-up" box.
  const photos = (Array.isArray(answers.person_photo) ? (answers.person_photo as { path?: string }[]) : [])
    .map((f) => f.path)
    .filter((p): p is string => typeof p === "string" && Boolean(links[p]));
  const draft = status === "draft" && current;
  // What the educator writes goes to the coordinator first (Plan rules): she asks, waits, or is asked to change it.
  const needsApproval = frame.plan?.approval === true;
  const withCoordinator = draft && needsApproval && approval === "asked";
  const coordinatorSigns = frame.plan?.signers[0] === "service";
  const changesAsked = draft && access === "view" && needsApproval && approval === null && events[0]?.text.startsWith("Changes requested:");
  const quick = quickItems(frame, answers);
  // Support Plans: the Quick guide is not an emergency (Irene, 16/12/2026).
  const calm = Boolean(planKind(kindKey)?.calmGuide);
  const GuideIcon = calm ? Compass : Siren;
  // The signatures are not a part to fill in: they come with the signing.
  const content: FormContent = { ...frame, sections: frame.sections.filter((s) => s.key !== SIGNATURES_SECTION) };
  const staffCanWrite = writes && draft && !(withCoordinator && access === "view");
  const signNow = current && status === "waiting" && myRole !== null && (myRole !== "parent" || isParent) && steps.some((s) => s.key === `sign_${myRole}` && s.state === "now");
  // What is read before signing: the texts of the Signatures part and its sentence to agree with.
  const sentence =
    (frame.sections.find((s) => s.key === SIGNATURES_SECTION)?.fields ?? [])
      .filter((f) => f.type === "info" || f.type === "agree")
      .map((f) => f.label)
      .join("\n\n") || "I have read the whole plan and I agree to it";
  const signers = frame.plan?.signers ?? (["parent", "educator", "service"] as PlanSigner[]);
  const parentsTurn = current && status === "waiting" && steps.some((s) => s.key === "sign_parent" && s.state === "now");
  const parentSigns = signNow && myRole === "parent";
  // While it is their turn to sign, the parent may change the general information and what is about their child.
  // Not once somebody has signed (the educator who changed it signs first): the parent signs it or returns it.
  const parentEdits = parentSigns && parentEditsKind(kindKey) && signatures.length === 0;
  const formHandle = useRef<SheetHandle>(null);
  // The parent and the educator open and tick these parts before they can sign (Irene, 22/12/2026).
  const [readParts, setReadParts] = useState<string[]>([]);
  const toRead = signNow && (myRole === "parent" || myRole === "educator") ? frame.sections.filter((s) => s.key === "communication" || s.key === "risk") : [];
  const notRead = toRead.filter((s) => !readParts.includes(s.key));
  // The parent returned it: the staff read the comment first (Irene, 20/12/2026).
  const returnedByParent = draft && staff && parentReturn !== null;
  // In a panel on the right: the plan stays on screen (chat-panel.tsx).
  const openChatButton = (label: string) => <ChatButton open={() => openPlanChat(kindKey, planId)}>{label}</ChatButton>;
  const day = (iso: string) => formatDate(iso, sheet.dateFormat, sheet.timeZone);
  const dayTime = (iso: string) => formatDateTime(iso, sheet.dateFormat, sheet.timeZone);
  const act = (fn: () => Promise<{ ok?: string; error?: string }>) =>
    run(async () => {
      const result = await fn();
      return result.error !== undefined ? { error: result.error } : { ok: result.ok ?? "" };
    }, (message) => setNotice(message));

  // The copy opens at once: the signed plan stays as it is.
  const makeCopy = async (reason: string) => {
    const result = await copyPlan(kindKey, planId, reason);
    if (result.error === undefined) router.push(`${backHref}/${result.id}`);
    return result;
  };

  // Who writes a Medication form: the educator, and a parent who can authorise medication.
  const canForm = access === "view" || (access === "parent" && mayMedicate);
  // The Medication forms of the plan sit inside its "Medication" part, with where the medicine is kept (Irene, 22/12/2026).
  const medicationForms =
    medication && current && status !== "archived" ? (
      status === "draft" ? (
        <p className="text-[13px] text-nq-ink3">The Medication form is created once the plan is sent to the parent.</p>
      ) : (
        <DataList
            id="plan-medication"
            actions={
              canForm ? (
                <Button asChild size="sm">
                  <Link href={medicationHref}>Create Medication form</Link>
                </Button>
              ) : undefined
            }
            noun={["form", "forms"]}
            empty="No Medication form yet. The plan stays open until the form is signed and the medicine is received."
            columns={[
              { key: "medicine", label: "Medicine" },
              { key: "signed", label: "Form signed" },
              { key: "received", label: "Medicine received" },
              { key: "open", label: "" },
            ]}
            rows={medication.map((m) => ({
              id: m.id,
              cells: {
                medicine: { value: m.medicine },
                signed: { value: m.signed ? "Yes" : "No" },
                received: { value: m.received ? "Yes" : "No" },
                open: {
                  value: "",
                  show: (
                    <Link href={`/care/medication/${m.id}?from=plan`} className="text-nq-acc">
                      Open
                    </Link>
                  ),
                },
              },
            }))}
          />
      )
    ) : null;

  return (
    <>
      <BackLink href={backHref} label={backLabel} />
      <div className="mb-4 flex flex-wrap items-center gap-3 pr-28">
        <h1 className="text-2xl font-medium">
          {childName} · {title}
        </h1>
        <Pill tone={STATE_TONES[state]}>{STATE_LABELS[state]}</Pill>
        {confidential && <Pill tone="bad">Confidential</Pill>}
        <span className="text-[13px] text-nq-ink3">Version {reading ?? revision}</span>
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      {confidential && <OpenedMark kindKey={kindKey} planId={planId} />}
      {warning && current && (
        <Panel className="mb-4 border-nq-bad/30 bg-nq-badbg text-[13px] text-nq-bad">{warning}</Panel>
      )}

      {reading !== null && (
        <Panel className="mb-4 flex flex-wrap items-center justify-between gap-2 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <span>You are reading version {reading}, saved as it was signed. It can&apos;t be changed.</span>
          <Link href={`${backHref}/${planId}`} className="font-medium text-nq-acc">
            Back to the current version
          </Link>
        </Panel>
      )}
      {status === "archived" && (
        <Panel className="mb-4 text-[13px] text-nq-ink2">Archived{archivedReason ? `: ${archivedReason}` : ""}.</Panel>
      )}

      {current && status !== "archived" && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {/* One button when the staff decide it is done (Irene, 20/12/2026): the server says what is missing, if anything. */}
          {writes && status === "draft" && !needsApproval && (
            <Button type="button" disabled={pending} onClick={() => act(() => sendPlan(kindKey, planId))}>
              {coordinatorSigns || frame.plan?.signers[0] !== "parent" ? "Send for signatures" : "Send to the parent"}
            </Button>
          )}
          {access === "view" && writes && draft && needsApproval && !withCoordinator && (
            <Button type="button" disabled={pending} onClick={() => act(() => askApproval(kindKey, planId))}>
              Send for approval
            </Button>
          )}
          {writes && withCoordinator && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => act(() => takeBackApproval(kindKey, planId))}>
              Take it back
            </Button>
          )}
          {access === "edit" && withCoordinator && (
            <Button type="button" disabled={pending} onClick={() => setWin("approve")}>
              {coordinatorSigns ? "Approve and sign" : "Approve"}
            </Button>
          )}
          {writes && status === "waiting" && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => setWin("withdraw")}>
              Take back to draft
            </Button>
          )}
          {/* A signed plan is never touched: copy it (Irene, 23/12/2026). */}
          {writes && status === "signed" &&
            (renewalId ? (
              <Button asChild variant="outline">
                <Link href={`${backHref}/${renewalId}`}>Open the new copy</Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" disabled={pending} onClick={() => (confidential ? setWin("reopen") : act(() => makeCopy("")))}>
                {isDue(state) ? "Renew (new copy)" : "Make a new copy"}
              </Button>
            ))}
          {access === "edit" && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => setWin("archive")}>
              Archive
            </Button>
          )}
          {/* Never signed (in any version): it can be deleted; a signed one is only archived (Irene, 20/12/2026). */}
          {access === "edit" && (status === "draft" || status === "waiting") && revision === 1 && signatures.length === 0 && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => setWin("delete")}>
              Delete
            </Button>
          )}
          {staff && parentName && openChatButton(`Chat with ${parentName.split(" ")[0]}`)}
          {access === "parent" && openChatButton("Chat with the educators")}
          {staff && ((parentName && parentsTurn) || (confidential && status === "waiting" && steps.some((s) => s.key === "sign_educator" && s.state === "now"))) && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => act(() => remindParent(kindKey, planId))}>
              Remind {parentName && parentsTurn ? parentName.split(" ")[0] : "the educator"}
            </Button>
          )}
          {writes && draft && newDesign && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => act(() => updateDesign(kindKey, planId))}>
              Update to the current design
            </Button>
          )}
          {withCoordinator && access === "view" && writes && <span className="text-[13px] text-nq-ink3">With the coordinator for approval. Take it back if you need to change it.</span>}
        </div>
      )}
      <FormError message={error} />

      {access === "care" && (
        <Panel className="mb-4 text-[13px] text-nq-ink2">
          <span className="font-medium text-nq-ink">Read only.</span> You see the whole plan of the children you work with. You do not sign or change it.
        </Panel>
      )}

      {changesAsked && (
        <Panel className="mb-4 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <span className="font-medium">The coordinator asks for changes:</span> {events[0].text.replace("Changes requested:", "").trim()}
        </Panel>
      )}
      {returnedByParent && (
        <Panel className="mb-4 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <span className="font-medium">The parent returned the plan:</span> {parentReturn}
          <span className="block text-nq-ink3">Change what they ask and send it again: everything starts again.</span>
        </Panel>
      )}
      {staff && status === "waiting" && current && parentChanged && (
        <Panel className="mb-4 border-nq-acc bg-nq-accbg text-[13px]">
          <span className="font-medium">The parent changed:</span> {parentChanged}.{" "}
          <span className="block text-nq-ink3">Read it before you sign. If something is not right, {writes ? "take it back to draft" : "tell the coordinator"}.</span>
        </Panel>
      )}
      {parentSigns && (
        <Panel className="mb-4 border-nq-acc bg-nq-accbg text-[13px]">
          <span className="font-medium">Your turn:</span> read the whole plan below.{" "}
          {parentEdits && "You can change the general information and what is about your child (press Save); the rest you can only read. "}
          If it is all right, sign it at the end. If not, return it with a comment and the educators will change it.
        </Panel>
      )}

      {/* The plan says the child takes medication: whoever reads it (the parent too: to review, to sign...) is told that a
          Medication form is needed and goes to it. The form is linked to this plan, and the form links back (Irene, 20/12/2026). */}
      {medication && current && status !== "archived" && status !== "draft" && access !== "care" && ((access !== "edit" && medication.length === 0) || medication.some((m) => !m.signed)) && (
        <Panel className="mb-4 border-nq-acc bg-nq-accbg text-[13px]">
          <span className="font-medium">Medication:</span>{" "}
          {medication.length === 0 ? (
            <>
              this plan says {childName} takes medication, so a Medication form is needed.{" "}
              {access === "parent" && !mayMedicate
                ? "You are not set as able to authorise medication for this child: ask the service."
                : "The educator or the parent can create it."}
              {!(access === "parent" && !mayMedicate) && (
              <div className="mt-2">
                <Button asChild size="sm">
                  <Link href={medicationHref}>Create Medication form</Link>
                </Button>
              </div>
              )}
            </>
          ) : (
            <>
              the Medication form for {medication.filter((m) => !m.signed).map((m) => m.medicine).join(", ")} is not signed yet.{" "}
              <div className="mt-2">
                <Button asChild size="sm">
                  <Link href={`/care/medication/${medication.find((m) => !m.signed)!.id}?from=plan`}>Open Medication form</Link>
                </Button>
              </div>
            </>
          )}
        </Panel>
      )}

      {changes.length > 0 && current && (
        <Panel className="mb-4 border-nq-warn/40 bg-nq-warnbg text-[13px]">
          <p className="mb-1 font-medium">{changedNote === null ? "What changed since the last signed version" : "What changed since it was signed: please sign it again"}</p>
          {changedNote && <p className="mb-1 text-nq-ink2">{changedNote}</p>}
          <ul className="list-disc pl-5">
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </Panel>
      )}

      {quick.length > 0 && (
        <div className={cn("mb-4 rounded-[14px] border px-5 py-3 text-[13px]", calm ? "border-nq-acc/30 bg-nq-accbg" : "border-nq-bad/30 bg-nq-badbg")}>
          <p className={cn("mb-1 flex items-center gap-1.5 font-medium", calm ? "text-nq-acc" : "text-nq-bad")}>
            <GuideIcon className="size-4" strokeWidth={1.75} /> {frame.plan?.quickTitle ?? "In an emergency"}
          </p>
          {quick.map((q) => (
            <p key={q.key} className="whitespace-pre-line">
              <span className="font-medium">{q.label}:</span> {q.text}
            </p>
          ))}
          {confidential && photos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {photos.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element -- a signed link of the private bucket
                <img key={p} src={links[p]} alt="The person who must not collect" className="h-24 rounded-md border border-nq-line object-cover" />
              ))}
            </div>
          )}
        </div>
      )}

      {current && staff && (
        <>
          <SectionLabel label="Life of the plan" />
          <Strip steps={steps} createHref={status !== "draft" && access === "view" ? medicationHref : undefined} />
        </>
      )}

      <div>
        <FormSheet
          // New answers from the server: the sheet starts again from them.
          key={`${planId}:${reading ?? "now"}:${updatedAt}`}
          kindKey={frameKind}
          title={title}
          subtitle={`${childName}${born ? ` · born ${born}` : ""}`}
          note={`Started by ${createdByName}${templateName ? ` from the ${templateName} template` : " blank"}${parentName ? ` · goes to ${parentName}` : ""}. ${dates}`}
          content={content}
          answers={answers}
          links={links}
          ctx={{ today: sheet.today }}
          serviceId={sheet.serviceId}
          serviceName={sheet.serviceName}
          created={created}
          sectionExtras={{ [MEDICATION_SECTION]: medicationForms }}
          extras={
            writes && current && (status === "draft" || status === "waiting")
              ? { [RENEWAL_FIELD]: <RenewalDate kindKey={kindKey} planId={planId} date={String(answers[RENEWAL_FIELD] ?? "")} /> }
              : undefined
          }
          dateFormat={sheet.dateFormat}
          timeZone={sheet.timeZone}
          handle={formHandle}
          canEdit={staffCanWrite || parentEdits}
          // Editable as soon as the person comes in (no "Edit" first), unless there is nothing for them to change (Irene, 20/12/2026).
          startEditing={staffCanWrite || parentEdits}
          editSections={parentEdits ? parentSections(frame) : staffSections(frame)}
          // Who gets the plan is decided by the service.
          lockedFields={parentEdits ? ["parents"] : undefined}
          lockedNote={parentEdits ? "read only" : undefined}
          saveWithHandle={parentEdits}
          saveAtEnd
          saveBeforeLeaving
          mustRead={
            toRead.length
              ? {
                  keys: toRead.map((s) => s.key),
                  read: readParts,
                  onRead: (key, on) => setReadParts((all) => (on ? [...all, key] : all.filter((k) => k !== key))),
                }
              : undefined
          }
          freshRows={freshRows}
          printLines={[["Child", childName], ["Created", created], ["Version", String(reading ?? revision)]]}
          printSignatures={signers.map((role) => {
            const sig = signatures.find((s) => s.role === role && s.revision === (reading ?? revision));
            return { title: ROLE_LABELS[role], name: sig?.name ?? null, when: sig ? day(sig.at) : null, image: sig?.image ?? null };
          })}
          signatures={(editing) => (
            <div className="space-y-4">
              <SignatureTable
                read={!editing}
                rows={signers.map((role): SignatureRow => {
                  const sig = signatures.find((s) => s.role === role && s.revision === (reading ?? revision));
                  return {
                    who: ROLE_LABELS[role],
                    cell: !sig ? (
                      later(status === "draft" ? "Not sent yet" : "Waiting")
                    ) : sig.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a data URL
                      <img src={sig.image} alt={`Signature of ${sig.name}`} className="h-14" />
                    ) : (
                      later("Signed")
                    ),
                    date: sig ? `${sig.name} · ${day(sig.at)}` : undefined,
                  };
                })}
              />
              {signNow && (
                <SignForm
                  signing={signing}
                  sentence={sentence}
                  blocked={notRead.length ? `Before signing, open and read: ${notRead.map((s) => s.title).join(", ")}.` : undefined}
                  onReturn={parentSigns ? () => setWin("return") : undefined}
                  onSign={async (image) => {
                    // What the parent changed and did not save yet is saved first: they sign what they see.
                    const saved = parentEdits ? await formHandle.current?.saveIfEditing() : null;
                    if (saved && saved.error !== undefined) return saved;
                    const result = await signPlan(kindKey, planId, image);
                    if (result.error === undefined) {
                      setNotice(result.ok);
                      // Signed, and the Medication form is still pending: say it now, with the way to it (Irene, 22/12/2026).
                      const pendingForm = medication && (medication.length === 0 || medication.some((m) => !m.signed));
                      if (pendingForm && ((myRole === "parent" && mayMedicate) || access === "view")) setWin("medication");
                      // Nothing else to do here: back to the list, so it does not look unfinished (Irene, 22/12/2026).
                      else router.push(backHref);
                    }
                    return result;
                  }}
                />
              )}
            </div>
          )}
          onSave={(draft) => (parentEdits ? parentEdit(kindKey, planId, draft) : savePlan(kindKey, planId, draft))}
          onSaved={(message) => setNotice(message)}
        />
      </div>

      {writes && current && orderFiles && status === "waiting" && (
        <OrderFiles kindKey={kindKey} planId={planId} folder={orderFiles.folder} files={orderFiles.files} links={links} />
      )}

      {/* The parent sees when it was sent to them and who signed (Irene, 22/12/2026). */}
      {access === "parent" && isParent && events.length > 0 && (
        <div className="mt-6">
          <SectionLabel label="History" />
          <DataList
            id="plan-parent-history"
            noun={["line", "lines"]}
            empty="Nothing yet."
            columns={[
              { key: "when", label: "When", type: "date" },
              { key: "version", label: "Version", type: "number" },
              { key: "what", label: "What happened" },
            ]}
            rows={events.map((e) => ({
              id: e.id,
              cells: {
                when: { value: e.at.slice(0, 10), text: dayTime(e.at), show: dayTime(e.at) },
                version: { value: e.revision },
                what: { value: e.text },
              },
            }))}
          />
        </div>
      )}

      {opened && current && <WhoOpened rows={opened} />}

      {staff && current && (
        <Suggestions
          kindKey={kindKey}
          planId={planId}
          canSuggest={access === "view" && status !== "archived"}
          canDecide={access === "edit" && (status === "draft" || status === "signed")}
          targets={targets}
          suggestions={suggestions}
          day={day}
        />
      )}

      {staff && (
        <div className="mt-6 space-y-6">
          <div>
            <SectionLabel label="Versions" note="Each one is saved as it was signed" />
            <DataList
              id="plan-versions"
              noun={["version", "versions"]}
              empty="No version was signed yet."
              columns={[
                { key: "version", label: "Version", type: "number" },
                { key: "saved", label: "Signed by everybody", type: "date" },
                { key: "changed", label: "What changed" },
                { key: "signed", label: "Signed by" },
                { key: "open", label: "" },
              ]}
              rows={versions.map((v) => ({
                id: String(v.revision),
                cells: {
                  version: { value: v.revision },
                  saved: { value: v.savedAt.slice(0, 10), text: day(v.savedAt), show: day(v.savedAt) },
                  changed: { value: v.changed },
                  signed: { value: v.signedBy || v.savedBy },
                  open: {
                    value: "",
                    show: (
                      <Link href={`${backHref}/${planId}?v=${v.revision}`} className="text-nq-acc">
                        Read
                      </Link>
                    ),
                  },
                },
              }))}
            />
          </div>
          <div>
            <SectionLabel
              label="History"
              note={
                <button type="button" className="text-nq-acc" onClick={() => setWin("note")}>
                  Add a note
                </button>
              }
            />
            <DataList
              id="plan-history"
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
                  when: { value: e.at.slice(0, 10), text: dayTime(e.at), show: dayTime(e.at) },
                  version: { value: e.revision },
                  who: { value: e.byName },
                  what: { value: e.text },
                },
              }))}
            />
          </div>
        </div>
      )}

      <ApproveWindow
        open={win === "approve"}
        signs={coordinatorSigns}
        sentence={sentence}
        onClose={() => setWin(null)}
        onDecide={async (decision, comment, image) => {
          const result = await decideApproval(kindKey, planId, decision, comment, image);
          if (result.error === undefined) setNotice(result.ok);
          return result;
        }}
      />
      <ReasonWindow
        open={win === "withdraw"}
        title="Take back to draft"
        question="Why do you take it back? The signatures of this version are withdrawn."
        button="Take it back"
        onClose={() => setWin(null)}
        onDone={async (reason) => {
          const result = await withdrawPlan(kindKey, planId, reason);
          if (result.error === undefined) setNotice(result.ok);
          return result;
        }}
      />
      <ReasonWindow
        open={win === "note"}
        title="Add a note"
        question="A call, a visit, an email outside the app: what happened? Only the staff read it."
        button="Add the note"
        onClose={() => setWin(null)}
        onDone={async (text) => {
          const result = await addNote(kindKey, planId, text);
          if (result.error === undefined) setNotice(result.ok);
          return result;
        }}
      />
      <ReasonWindow
        open={win === "reopen"}
        title="Make a new copy"
        question="Why do you change it? It is kept in the history, and the copy is signed again."
        button="Make the copy"
        onClose={() => setWin(null)}
        onDone={async (reason) => {
          return makeCopy(reason);
        }}
      />
      <Modal open={win === "medication"} onClose={() => router.push(backHref)} title="Signed. One more step">
        <p className="text-sm">
          {medication?.length
            ? `The Medication form for ${medication.filter((m) => !m.signed).map((m) => m.medicine).join(", ")} is not signed yet. The medicine can't be given without it.`
            : `This plan says ${childName} takes medication, so it needs a Medication form. The medicine can't be given without it.`}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.push(backHref)}>
            Later
          </Button>
          <Button asChild>
            <Link href={medication?.length ? `/care/medication/${medication.find((m) => !m.signed)?.id}?from=plan` : medicationHref}>
              {medication?.length ? "Open Medication form" : "Create Medication form"}
            </Link>
          </Button>
        </div>
      </Modal>

      <Modal open={win === "delete"} onClose={() => setWin(null)} title="Delete the plan">
        <div className="space-y-3">
          <p className="text-[13px] text-nq-ink2">
            This plan was never signed. Deleting it removes it and its history for good, and {childName} will be missing a plan again until you
            make a new one. Medication forms linked to it stay, without the link. A signed plan can only be archived.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setWin(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => deletePlan(kindKey, planId), () => router.push(backHref))}
            >
              Delete the plan
            </Button>
          </div>
        </div>
      </Modal>
      <ReasonWindow
        open={win === "return"}
        title="Return the plan"
        question="What is not right? The educators read your comment, change the plan and send it to you again."
        button="Return the plan"
        onClose={() => setWin(null)}
        onDone={async (comment) => {
          const result = await returnPlan(kindKey, planId, comment);
          if (result.error === undefined) setNotice(result.ok);
          return result;
        }}
      />
      <ReasonWindow
        open={win === "archive"}
        title="Archive the plan"
        question="Why do you archive it?"
        button="Archive"
        onClose={() => setWin(null)}
        onDone={async (reason) => {
          const result = await archivePlan(kindKey, planId, reason);
          if (result.error === undefined) setNotice(result.ok);
          return result;
        }}
      />
    </>
  );
}
