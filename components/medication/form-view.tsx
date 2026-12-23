"use client";

import { useState } from "react";
import Link from "next/link";
import { ChatButton } from "@/components/chat/chat-panel";
import { openMyChat } from "@/lib/chat/actions";
import { useRouter } from "next/navigation";
import { Copy, HeartPulse, Package, Pencil, Phone, Pill as PillIcon, Printer, Send, Signature, Square } from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { answerText, visibleKeys } from "@/lib/forms/answers";
import { printHtml, type PrintInput } from "@/lib/forms/print-html";
import type { Answers, FormContent } from "@/lib/forms/types";
import { saveMedication, signMedication, stopMedication } from "@/lib/medication/actions";
import {
  archivedWhy,
  authorisationText,
  boxState,
  momentContent,
  outcomeLabel,
  periodText,
  statusOf,
  statusShown,
  STATUS_LABELS,
  todayState,
  whenText,
} from "@/lib/medication/model";
import type { MedicationForm, Person } from "@/lib/medication/read";
import { Modal } from "@/components/app-shell/modal";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { BackLink, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { useAction } from "@/components/app-shell/use-action";
import { FormSheet } from "@/components/forms/form-sheet";
import { printDocument } from "@/components/forms/print-document";
import { DataList } from "@/components/list/data-list";
import {
  AskWindow,
  AuthoriseBox,
  DoseWindow,
  HomeWindow,
  ReceiveWindow,
  SignWindow,
  VerbalWindow,
  type SheetBasics,
} from "@/components/medication/windows";
import { Button } from "@/components/ui/button";

// The page of one medication form (docs/base-medication.md, NQSphere): the same paper for every role, what can be done
// with it now, what was received and each dose. The database checks again who may do what.

export type FormOpen = "sign" | "ask" | "receive" | "dose" | "home" | null;

export function MedicationView({
  form,
  copyId,
  design,
  links,
  people,
  signatures,
  sheet,
  now,
  serviceName,
  born,
  allowVerbal,
  open: openAtStart,
  fromPlan = false,
}: {
  form: MedicationForm;
  /** A new copy of this form that is still open; null = none. */
  copyId: string | null;
  design: FormContent;
  links: Record<string, string>;
  people: Person[];
  signatures: Record<string, string>;
  sheet: SheetBasics;
  now: string;
  serviceName: string;
  born: string | null;
  /** The service accepts a verbal authorisation in an emergency (the wheel of Medication). */
  allowVerbal: boolean;
  open: FormOpen;
  /** Opened from the plan it belongs to: the back link and the signature return there. */
  fromPlan?: boolean;
}) {
  const router = useRouter();
  const backToPlan = fromPlan ? form.carePlan : null;
  const [open, setOpen] = useState<FormOpen | "here" | "verbal" | "change" | "stop">(openAtStart);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const { pending, error, run } = useAction();

  const day = (d: string) => formatDate(d, sheet.dateFormat, sheet.timeZone);
  const s = form.schedule;
  const status = statusOf(form, sheet.today);
  const box = boxState(form, sheet.today);
  const state = todayState(form, sheet.today, now, day);
  const archived = status === "archived";
  // A signed form is not changed: it is archived, or a new copy is made (Irene, 23/12/2026).
  const locked = Boolean(form.signedDay) || archived;
  const shown = statusShown(form, sheet.today);
  const carer = form.role === "carer";
  const parent = form.role === "parent";
  const unsigned = !form.signedDay && !archived;
  const authorisers = people.filter((p) => p.canAuthorise);
  const me = authorisers.filter((p) => p.isMe);
  const askable = authorisers.filter((p) => p.inApp && !p.isMe);
  // A parent who changes the form signs it again in the same Save (as when they write it).
  const signer = parent ? (me[0] ?? null) : null;
  const received = form.receipts.at(-1);
  const firstName = form.childName.split(" ")[0];
  const homeDose = form.home.find((h) => h.day === sheet.today);
  const lastHome = homeDose ? `today ${homeDose.time} (${homeDose.byName})` : s.lastHome || "not noted";
  const sentenceFor = (signer: string) => authorisationText({ signer, child: firstName, service: serviceName, schedule: s, day });

  const formContent = momentContent(design, "form");
  // The paper: what the parent signs, with the sentence they sign at the end.
  const paper: FormContent = {
    v: 1,
    sections: [
      ...formContent.sections,
      {
        key: "authorisation",
        title: "Parent authorisation",
        fields: [{ key: "authorisation_text", type: "info", label: sentenceFor(form.signedName ?? "the parent or carer") }],
      },
    ],
  };
  const ctx = { today: sheet.today };
  const signedLine = form.signedAt
    ? `Signed by ${form.signedName} on ${formatDateTime(form.signedAt, sheet.dateFormat, sheet.timeZone)}${form.signedDeviceOf ? ` · in person, on ${form.signedDeviceOf}'s device` : ""}.`
    : null;

  const close = () => {
    setOpen(null);
    window.history.replaceState(null, "", window.location.pathname);
  };
  const done = (message: string) => {
    close();
    setNotice(message);
  };

  // What was received and each dose, as lists on screen and tables on paper.
  const receiptContent = momentContent(design, "receipt", form.answers);
  const doseContent = momentContent(design, "dose", form.answers);
  const doseFields = doseContent.sections.flatMap((x) => x.fields).filter((f) => !["info", "files", "photos"].includes(f.type));
  const checksOf = (a: Answers) =>
    receiptContent.sections
      .flatMap((x) => x.fields)
      .filter((f) => !["info", "photos", "files"].includes(f.type) && f.key !== "box_expiry" && visibleKeys(receiptContent, a, ctx).has(f.key))
      .map((f) => {
        const value = answerText(f, a[f.key]);
        return value ? `${f.label}: ${value}` : "";
      })
      .filter(Boolean)
      .join(" · ");

  function print() {
    const lines: [string, string][] = [
      ["Child", born ? `${form.childName}, born ${day(born)}` : form.childName],
      ["Medicine", s.medicine],
      ["Period", periodText(s, day)],
      ["Educator", form.educators.join(", ") || "—"],
      ["Status", STATUS_LABELS[status]],
      ["Printed", formatDate(new Date(), sheet.dateFormat, sheet.timeZone)],
    ];
    const base = { serviceName, lines, ctx, dateFormat: sheet.dateFormat, timeZone: sheet.timeZone };
    const sheets: PrintInput[] = [
      {
        ...base,
        title: "Medication Authority Form",
        content: paper,
        answers: form.answers,
        links,
        signatures: [
          {
            title: "Parent authorisation",
            name: form.signedName,
            when: form.signedAt ? formatDateTime(form.signedAt, sheet.dateFormat, sheet.timeZone) : null,
            image: signatures.form ?? null,
          },
        ],
      },
    ];
    if (form.receipts.length || form.doseRows.length) {
      sheets.push({
        ...base,
        title: "Medication record",
        content: paper,
        answers: {},
        table: {
          headers: ["Day", "Time", "Outcome", "Dose", "How", ...doseFields.map((f) => f.label), "By"],
          rows: form.doseRows.map((d) => [
            day(d.day),
            d.time,
            outcomeLabel(d.outcome) + (d.reason ? `: ${d.reason}` : ""),
            d.dose ?? "",
            d.method ?? "",
            ...doseFields.map((f) => answerText(f, d.answers[f.key])),
            d.byName,
          ]),
          note: form.receipts
            .map((r) => `Received ${formatDateTime(r.at, sheet.dateFormat, sheet.timeZone)} by ${r.byName}, brought by ${r.broughtBy}, expiry ${day(r.boxExpiry)}.`)
            .join(" "),
        },
      });
    }
    printDocument(printHtml(sheets, "Medication Authority Form"));
  }

  const strip =
    status === "archived"
      ? { tone: "neutral", text: `Archived: ${archivedWhy(form).toLowerCase()}.` }
      : status === "signed"
        ? { tone: "ok", text: signedLine! }
        : status === "verbal"
          ? {
              tone: "warn",
              text: `Verbal authorisation from ${form.verbal!.name}, by phone${form.verbal!.calledOn ? ` on ${form.verbal!.calledOn}` : ""} at ${form.verbal!.calledAt}: ${form.verbal!.agreed} (recorded by ${form.verbal!.recordedBy}). Still to be signed.`,
            }
          : { tone: "warn", text: "Waiting for signatures. It can't be given until a parent signs." };

  return (
    <>
      <BackLink href={backToPlan?.href ?? "/care/medication"} label={backToPlan?.label ?? "Medication"} />
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 pr-28">
        <div>
          <h1 className="text-2xl font-medium">
            {form.childName} · {s.medicine}
          </h1>
          <p className="mt-1 text-nq-ink2">
            {whenText(s)} · {periodText(s, day)}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            <Pill tone={shown.tone}>{shown.label}</Pill>
            {!archived && (
              <Pill tone={box.state === "none" || box.state === "expired" ? "bad" : box.state === "soon" ? "warn" : "ok"}>
                {box.state === "none"
                  ? "Not received"
                  : box.state === "expired"
                    ? "Box expired"
                    : box.state === "soon"
                      ? `Expires in ${box.days} days`
                      : "Received"}
              </Pill>
            )}
            {!archived && state.key !== "none" && <Pill tone={state.tone}>{state.text}</Pill>}
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {form.carePlan && (
          <Button asChild size="sm" variant="outline">
            <Link href={form.carePlan.href}>
              <HeartPulse className="size-4" strokeWidth={1.75} /> {form.carePlan.label}
            </Link>
          </Button>
        )}
        {unsigned && parent && me.length > 0 && (
          <Button size="sm" onClick={() => setOpen("sign")}>
            <Signature className="size-4" strokeWidth={1.75} /> Sign
          </Button>
        )}
        {unsigned && parent && (
          <ChatButton open={openMyChat}>Something is wrong? Chat with the educators</ChatButton>
        )}
        {!archived && carer && (form.signedDay || form.verbalDay) && (
          <Button
            size="sm"
            disabled={box.state === "none" || box.state === "expired"}
            title={
              box.state === "none"
                ? "Receive the medicine first."
                : box.state === "expired"
                  ? "The box has expired: receive a new one."
                  : undefined
            }
            onClick={() => setOpen("dose")}
          >
            <PillIcon className="size-4" strokeWidth={1.75} /> Record a dose
          </Button>
        )}
        {!archived && carer && (
          <Button size="sm" variant="outline" onClick={() => setOpen("receive")}>
            <Package className="size-4" strokeWidth={1.75} /> {form.receipts.length ? "Receive a new box" : "Receive"}
          </Button>
        )}
        {unsigned && carer && (
          <>
            <Button size="sm" variant="outline" onClick={() => setOpen("here")}>
              <Signature className="size-4" strokeWidth={1.75} /> The parent signs here now
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOpen("ask")}>
              <Send className="size-4" strokeWidth={1.75} /> {form.askedContactId ? "Remind" : "Send to sign"}
            </Button>
            {allowVerbal && !form.verbal && (
              <Button size="sm" variant="outline" onClick={() => setOpen("verbal")}>
                <Phone className="size-4" strokeWidth={1.75} /> Verbal authorisation
              </Button>
            )}
          </>
        )}
        {!archived && (carer || parent) && (
          <>
            <Button size="sm" variant="outline" onClick={() => setOpen("home")}>
              Last dose at home
            </Button>
            {!locked && (
              <Button size="sm" variant="outline" onClick={() => (form.doseRows.length ? setOpen("change") : setEditing(true))}>
                <Pencil className="size-4" strokeWidth={1.75} /> Change
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setOpen("stop")}>
              <Square className="size-4" strokeWidth={1.75} /> Archive
            </Button>
          </>
        )}
        {locked && (carer || parent) && !copyId && (
          <Button size="sm" variant="outline" onClick={() => setOpen("change")}>
            <Copy className="size-4" strokeWidth={1.75} /> Make a new copy
          </Button>
        )}
        {copyId && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/care/medication/${copyId}`}>
              <Copy className="size-4" strokeWidth={1.75} /> Open the new copy
            </Link>
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={print}>
          <Printer className="size-4" strokeWidth={1.75} /> Print / Download PDF
        </Button>
      </div>

      <p
        className={`mb-4 rounded-lg px-3.5 py-2.5 text-sm ${shown.tone === "bad" ? "bg-nq-badbg text-nq-bad" : strip.tone === "ok" ? "bg-nq-okbg text-nq-ok" : strip.tone === "warn" ? "bg-nq-warnbg text-nq-warn" : "bg-nq-page text-nq-ink2"}`}
      >
        {strip.text}
        {!archived && received
          ? ` Received on ${formatDateTime(received.at, sheet.dateFormat, sheet.timeZone)} by ${received.byName}.`
          : ""}
        {shown.tone === "bad" ? ` ${shown.label}: it can't be given.` : ""}
      </p>
      {form.home.length > 0 && !archived && (
        <p className="mb-4 text-[13px] text-nq-ink2">
          Last dose at home: {day(form.home[0].day)} at {form.home[0].time} · {form.home[0].byName}
        </p>
      )}

      <div>
        {editing ? (
          <FormSheet
            kindKey="medication"
            title="Medication Authority Form"
            subtitle={form.childName}
            note={
              archived
                ? "A new copy: change what is needed (the dates too) and save. It is signed before it can be given."
                : form.signedDay
                  ? "A new copy: the signed form stays valid until this one is signed."
                  : undefined
            }
            content={formContent}
            answers={form.answers}
            links={links}
            ctx={ctx}
            serviceId={sheet.serviceId}
            dateFormat={sheet.dateFormat}
            timeZone={sheet.timeZone}
            canEdit
            startEditing
            noPrint
            saveLabel={signer ? "Save and sign" : "Save"}
            beforeSave={signer && <AuthoriseBox signer={signer} childName={form.childName} onChange={setImage} />}
            onSave={async (draft) => {
              if (signer && !image) return { error: "Sign the form before saving." };
              const result = await saveMedication(form.id, form.childId, draft);
              if (result.error !== undefined || !result.id) return result;
              // Saved. If the signature fails, the form is there and can be signed from its page.
              const signed = signer && result.needsSignature ? await signMedication(result.id, signer.contactId, image) : null;
              const toSign = signed && signed.error !== undefined ? "?do=sign" : "";
              setEditing(false);
              if (result.id !== form.id || toSign) router.push(`/care/medication/${result.id}${toSign}`);
              else setNotice(locked ? "Nothing was changed, so no copy was made." : signed ? "Saved and signed." : result.ok);
              return result;
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <FormSheet
            kindKey="medication"
            title="Medication Authority Form"
            subtitle={`${form.childName}${born ? ` · born ${day(born)}` : ""}`}
            note={`Written by ${form.createdByName}.`}
            content={paper}
            answers={form.answers}
            links={links}
            ctx={ctx}
            serviceId={sheet.serviceId}
            dateFormat={sheet.dateFormat}
            timeZone={sheet.timeZone}
            canEdit={false}
            noPrint
          />
        )}
        {signatures.form && !editing && (
          <div className="mt-3 rounded-[14px] border border-nq-line bg-white px-6 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- a data URL */}
            <img src={signatures.form} alt={`Signature of ${form.signedName}`} className="h-16" />
            <p className="text-xs text-nq-ink3">{signedLine}</p>
          </div>
        )}
      </div>

      <SectionLabel label="Medication received" className="mt-6" />
      <DataList
        id="receipts"
        noun={["box", "boxes"]}
        empty="Not received yet."
        columns={[
          { key: "at", label: "Received" },
          { key: "by", label: "By" },
          { key: "brought", label: "Brought by" },
          { key: "expiry", label: "Expiry on the box", type: "date" },
          { key: "checks", label: "Checks" },
        ]}
        rows={form.receipts.map((r) => ({
          id: r.id,
          cells: {
            at: { value: formatDateTime(r.at, sheet.dateFormat, sheet.timeZone) },
            by: { value: r.byName },
            brought: { value: r.broughtBy },
            expiry: { value: r.boxExpiry, text: day(r.boxExpiry), show: day(r.boxExpiry) },
            checks: { value: checksOf(r.answers) },
          },
        }))}
      />

      <SectionLabel label="Doses" note="Given, refused or not given: one row each." className="mt-6" />
      <DataList
        id="doses"
        noun={["dose", "doses"]}
        empty="No doses recorded yet."
        columns={[
          { key: "day", label: "Day", type: "date" },
          { key: "time", label: "Time" },
          { key: "outcome", label: "Outcome" },
          { key: "dose", label: "Dose" },
          { key: "method", label: "How" },
          ...doseFields.map((f) => ({ key: f.key, label: f.label })),
          { key: "by", label: "By" },
          { key: "signature", label: "" },
        ]}
        rows={form.doseRows.map((d) => ({
          id: d.id,
          cells: {
            day: { value: d.day, text: day(d.day), show: day(d.day) },
            time: { value: d.time },
            outcome: {
              value: outcomeLabel(d.outcome),
              show: (
                <span>
                  <Pill tone={d.outcome === "given" ? "ok" : d.outcome === "refused" ? "warn" : "neutral"}>{outcomeLabel(d.outcome)}</Pill>
                  {d.reason && <span className="ml-1.5 text-nq-ink3">{d.reason}</span>}
                </span>
              ),
              also: d.reason ?? "",
            },
            dose: { value: d.dose },
            method: { value: d.method },
            ...Object.fromEntries(doseFields.map((f) => [f.key, { value: answerText(f, d.answers[f.key]) }])),
            by: { value: d.byName },
            signature: {
              show: signatures[d.id] ? (
                // eslint-disable-next-line @next/next/no-img-element -- a data URL
                <img src={signatures[d.id]} alt={`Signature of ${d.byName}`} className="h-8" />
              ) : null,
            },
          },
        }))}
      />
      {form.replacesId && (
        <p className="mt-4 text-[13px]">
          <Link href={`/care/medication/${form.replacesId}`} className="text-nq-acc hover:underline">
            See the form it replaces
          </Link>
        </p>
      )}

      <SignWindow
        open={open === "sign" || open === "here"}
        mode={open === "here" ? "here" : "me"}
        formId={form.id}
        signers={open === "here" ? authorisers : me}
        sentence={Object.fromEntries(authorisers.map((p) => [p.contactId, sentenceFor(p.name)]))}
        onClose={close}
        // Opened from its plan: once signed, back to the plan.
        onDone={(...args: Parameters<typeof done>) => {
          done(...args);
          if (backToPlan) router.push(backToPlan.href);
        }}
      />
      <AskWindow open={open === "ask"} formId={form.id} signers={askable} askedContactId={form.askedContactId} onClose={close} onDone={done} />
      <VerbalWindow open={open === "verbal"} formId={form.id} parents={authorisers} today={sheet.today} now={now} onClose={close} onDone={done} />
      <ReceiveWindow
        open={open === "receive" && carer && !archived}
        formId={form.id}
        content={receiptContent}
        people={people}
        initial={s.expiry ? { box_expiry: s.expiry } : {}}
        sheet={sheet}
        onClose={close}
        // Opened from its plan: once received, back to the plan.
        onDone={(...args: Parameters<typeof done>) => {
          done(...args);
          if (backToPlan) router.push(backToPlan.href);
        }}
      />
      <DoseWindow
        open={open === "dose" && carer && !archived && Boolean(form.signedDay || form.verbalDay)}
        formId={form.id}
        childName={form.childName}
        schedule={s}
        content={doseContent}
        lastHome={lastHome}
        givenToday={form.doses.filter((d) => d.day === sheet.today && d.outcome === "given").length}
        now={now}
        sheet={sheet}
        onClose={close}
        onDone={done}
      />
      <HomeWindow open={open === "home"} formId={form.id} today={sheet.today} now={now} onClose={close} onDone={done} />
      <Modal open={open === "change"} onClose={close} title={locked ? "Make a new copy" : "Change this form"}>
        <p className="text-sm leading-relaxed">
          {archived ? (
            <>This form is archived and is not changed: <b>a new copy</b> is made with what you save, to be signed again.</>
          ) : locked ? (
            <>
              A signed form is not changed: <b>a new copy</b> is made with what you save. This one <b>stays valid until the copy is
              signed</b>, and then it is archived.
            </>
          ) : (
            <>
              Doses were already recorded with this form, so it is not changed: when you save, <b>it closes today</b> (its doses
              stay as they are) and <b>a copy with your change</b> is opened. The parent signs the copy before the next dose.
            </>
          )}
        </p>
        <div className="flex justify-end gap-2 pt-3">
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              close();
              setEditing(true);
            }}
          >
            {locked ? "Make the copy" : "Change it"}
          </Button>
        </div>
      </Modal>
      <Modal open={open === "stop"} onClose={close} title="Archive this form">
        <p className="text-sm leading-relaxed">The medicine is no longer given. The form and its doses are kept, archived.</p>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-3">
          <Button type="button" variant="outline" disabled={pending} onClick={close}>
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={() => run(() => stopMedication(form.id), done)}>
            {pending ? "Saving..." : "Archive it"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
