"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { BackLink } from "@/components/app-shell/back-link";
import { FormError, Notice } from "@/components/app-shell/form-parts";
import { Gauge } from "@/components/app-shell/gauge";
import { Modal } from "@/components/app-shell/modal";
import { Panel, Pill } from "@/components/app-shell/page-parts";
import { useUnsavedChanges } from "@/components/forms/use-unsaved";
import { Known, RaFields, RaFiles, RaRatio, type ViewContext } from "@/components/risk/ra-fields";
import { RaRiskPlan } from "@/components/risk/ra-risk-plan";
import { RaSignatures } from "@/components/risk/ra-signatures";
import { RaRoute, RaTransport } from "@/components/risk/ra-trip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, type DateFormat } from "@/lib/date-format";
import { uploadToFolder } from "@/lib/files/upload";
import { newRowId } from "@/lib/forms/table";
import { MAX_FILES_PER_FIELD, PHOTO_TYPES, type AnswerValue, type FileAnswer } from "@/lib/forms/types";
import { archiveAssessment, confirmRestraints, copyAssessment, saveAssessment } from "@/lib/risk/actions";
import { fieldsOf, mapName, photosName } from "@/lib/risk/fields";
import { libraryTemplate, plain, BASE_TEMPLATE } from "@/lib/risk/library";
import { blockersOf, isExcursion, personalisation, ratioOf, sameDoc, stateOf } from "@/lib/risk/model";
import type { RaFile } from "@/lib/risk/read";
import { KID_KEYS, raType, SECTION_LABELS, type RaDoc, type SectionKey } from "@/lib/risk/types";
import { cn } from "@/lib/utils";

// One risk assessment (docs/base-risk-assessments.md; Irene, 23/12/2026): the same screen for every type and role, one
// tab per section of the type, ending in the two signatures. What is being written is kept here until Save.

const PILL = { bad: "bad", warn: "warn", acc: "accent", ok: "ok", grey: "neutral" } as const;

export function RaEditor({ file, serviceId, dateFormat, timeZone, today }: { file: RaFile; serviceId: string; dateFormat: DateFormat; timeZone: string; today: string }) {
  const router = useRouter();
  const type = raType(file.typeKey)!;
  const [draft, setDraft] = useState(file.doc);
  const [title, setTitle] = useState(file.title);
  const [seen, setSeen] = useState(file.version);
  const [tab, setTab] = useState<SectionKey>("details");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [modal, setModal] = useState<"missing" | "archive" | null>(null);
  const [reason, setReason] = useState("");
  const [newCheck, setNewCheck] = useState("");

  // What was saved (or changed elsewhere) comes back from the server: the screen starts again from it.
  if (file.version !== seen) {
    setSeen(file.version);
    setDraft(file.doc);
    setTitle(file.title);
  }

  const canEdit = file.canEdit;
  const dirty = canEdit && (title.trim() !== file.title || !sameDoc(draft, file.doc));
  const update = (change: (d: RaDoc) => RaDoc) => setDraft(change);
  const setAnswer = (key: string, value: AnswerValue | undefined) => update((d) => ({ ...d, answers: { ...d.answers, [key]: value as AnswerValue } }));
  const view: ViewContext = { canEdit, links: { ...file.links, ...local }, dateFormat, timeZone, uploading: uploading > 0 };

  const save = async () => {
    setError(null);
    setNotice(null);
    const result = await saveAssessment(file.id, file.version, { title, doc: draft });
    if (result.error !== undefined) {
      setError(result.error);
      return false;
    }
    setNotice(result.ok);
    return true;
  };
  const saveNow = () => startTransition(async () => void (await save()));
  useUnsavedChanges(dirty, save);

  const upload = async (kind: "map" | "photos", list: FileList | null) => {
    if (!list?.length) return;
    if (draft.files[kind].length + list.length > MAX_FILES_PER_FIELD) return setError(`At most ${MAX_FILES_PER_FIELD} files.`);
    setError(null);
    setUploading((n) => n + 1);
    for (const original of Array.from(list)) {
      if (kind === "photos" && !PHOTO_TYPES.includes(original.type)) {
        setError(`"${original.name}" is not a photo (JPEG, PNG or WebP).`);
        continue;
      }
      const stored = await uploadToFolder(`${serviceId}/risk-assessments/`, original);
      if ("error" in stored) {
        setError(stored.error);
        continue;
      }
      if (original.type.startsWith("image/")) {
        const url = URL.createObjectURL(original);
        setLocal((l) => ({ ...l, [stored.path]: url }));
      }
      setDraft((d) => ({ ...d, files: { ...d.files, [kind]: [...d.files[kind], stored] } }));
    }
    setUploading((n) => n - 1);
  };
  const setFiles = (kind: "map" | "photos") => (files: FileAnswer[]) => update((d) => ({ ...d, files: { ...d.files, [kind]: files } }));

  const kidKeys = KID_KEYS.filter((k) => file.educator.kids[k].length > 0);
  const gauge = personalisation(file.typeKey, file.templateKey, draft, kidKeys, file.educator.childNames);
  const blockers =
    file.status === "draft"
      ? blockersOf({
          type: file.typeKey,
          templateKey: file.templateKey,
          doc: draft,
          role: file.signAs ?? "educator",
          restraintsOk: Boolean(file.restraints),
          kids: kidKeys,
          childNames: file.educator.childNames,
        })
      : [];
  const blocked = new Set(blockers.map((b) => b.section));
  const state = stateOf({ status: file.status, type: file.typeKey, expiresOn: file.expiresOn, signed: file.signatures.map((s) => s.role) }, today, file.signAs);
  const template = libraryTemplate(file.templateKey ?? BASE_TEMPLATE[file.typeKey]);
  const day = (d: string) => formatDate(d, dateFormat, timeZone);
  const trip = isExcursion(file.typeKey) || file.typeKey === "transport";
  const map = mapName(file.typeKey);

  const copy = () =>
    startTransition(async () => {
      const result = await copyAssessment(file.id);
      if (result.error !== undefined) setError(result.error);
      else if (result.id) router.push(`/safety/risk-assessments/${result.id}`);
    });
  const archive = () =>
    startTransition(async () => {
      const result = await archiveAssessment(file.id, reason);
      if (result.error !== undefined) setError(result.error);
      else setNotice(result.ok);
      setModal(null);
    });
  const confirm = (checked: boolean) =>
    startTransition(async () => {
      const result = await confirmRestraints(file.id, checked);
      if (result.error !== undefined) setError(result.error);
    });

  const saveButton = canEdit && (
    <Button type="button" onClick={saveNow} disabled={!dirty || pending || uploading > 0}>
      {pending ? "Saving…" : "Save"}
    </Button>
  );

  const section = () => {
    switch (tab) {
      case "details":
        return (
          <div className="space-y-4">
            <RaFields fields={fieldsOf(file.typeKey, "details")} answers={draft.answers} onChange={setAnswer} view={view} full={["activities", "adults"]} after={{ adults: <RaRatio answers={draft.answers} /> }}>
              <Known label="Educator" value={file.doc.answers.educator_name as string} />
              <Known label={trip ? "Educator's address (where the trip starts)" : "Address"} value={file.doc.answers.educator_address as string} empty="Not in My Home yet" wide />
            </RaFields>
            {map && !trip && <RaFiles kind="files" label={map} files={draft.files.map} onChange={setFiles("map")} onUpload={(f) => upload("map", f)} view={view} />}
            <RaFiles kind="photos" label={photosName(file.typeKey)} files={draft.files.photos} onChange={setFiles("photos")} onUpload={(f) => upload("photos", f)} view={view} />
          </div>
        );
      case "route":
        return <RaRoute doc={draft} update={update} view={view} address={(file.doc.answers.educator_address as string) ?? ""} onUpload={(f) => upload("map", f)} mapLabel={map ?? "Route map"} />;
      case "transport":
        return <RaTransport type={file.typeKey} file={file} doc={draft} update={update} view={view} dirty={dirty} today={today} onConfirm={confirm} confirming={pending} />;
      case "supervision":
        return (
          <div className="space-y-4">
            <p className="text-[13px] text-nq-ink2">
              Ratio: {ratioOf(draft.answers).text || "not worked out yet"} · Children at most: {String(draft.answers.children_max ?? "not said")} (from Details)
            </p>
            <RaFields fields={fieldsOf(file.typeKey, "supervision")} answers={draft.answers} onChange={setAnswer} view={view} full={["zones", "headcounts", "steps"]} />
          </div>
        );
      case "devices":
        return (
          <div className="space-y-2">
            {file.educator.devices.length === 0 ? (
              <p className="text-[13px] text-nq-ink3">No devices in the register.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-nq-line">
                <table className="w-full min-w-[520px] text-[13px]">
                  <thead className="bg-nq-page text-left text-nq-ink3">
                    <tr>
                      {["Name", "Type", "Brand and model", "Serial number"].map((h) => (
                        <th key={h} className="px-3 py-1.5 font-normal">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {file.educator.devices.map((d) => (
                      <tr key={d.id} className="border-t border-nq-line">
                        <td className="px-3 py-1.5">{d.name}</td>
                        <td className="px-3 py-1.5">{d.type}</td>
                        <td className="px-3 py-1.5">{d.model}</td>
                        <td className="px-3 py-1.5">{d.serial}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-nq-ink3">Read from Master Data → Digital Devices: it is not copied here.</p>
          </div>
        );
      case "floor":
      case "contacts":
      case "sleep":
      case "animals":
      case "night":
      case "temperature":
        return (
          <RaFields
            fields={fieldsOf(file.typeKey, tab)}
            answers={draft.answers}
            onChange={setAnswer}
            view={view}
            full={["areas", "rehearsals", "sleep_areas", "animals", "rooms", "readings", "local_other", "two_phones"]}
          />
        );
      case "risk":
        return <RaRiskPlan type={file.typeKey} templateKey={file.templateKey} doc={draft} update={update} canEdit={canEdit} educator={file.educator} />;
      case "checklist":
        return (
          <div className="space-y-4">
            <ul className="space-y-2">
              {draft.checklist.map((c) => (
                <li key={c.id} className="flex items-start gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    id={`check-${c.id}`}
                    checked={c.on}
                    disabled={!canEdit}
                    onChange={(e) => update((d) => ({ ...d, checklist: d.checklist.map((x) => (x.id === c.id ? { ...x, on: e.target.checked } : x)) }))}
                    className="mt-0.5 size-4 shrink-0 accent-nq-acc"
                  />
                  <label htmlFor={`check-${c.id}`}>{plain(c.text)}</label>
                  {canEdit && c.own && (
                    <button type="button" className="text-xs text-nq-bad hover:underline" onClick={() => update((d) => ({ ...d, checklist: d.checklist.filter((x) => x.id !== c.id) }))}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {canEdit && (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCheck.trim()) return;
                  update((d) => ({ ...d, checklist: [...d.checklist, { id: newRowId(), text: newCheck.trim(), on: true, own: true }] }));
                  setNewCheck("");
                }}
              >
                <Input value={newCheck} onChange={(e) => setNewCheck(e.target.value)} placeholder="Add something to the list" aria-label="Add something to the list" maxLength={200} className="w-full sm:w-[340px]" />
                <Button type="submit" variant="outline">
                  Add
                </Button>
              </form>
            )}
            {draft.goNoGo.length > 0 && (
              <div className="rounded-lg border border-nq-warn/40 bg-nq-warnbg px-4 py-3">
                <p className="text-sm font-medium">Do not go if</p>
                <ul className="mt-1 list-disc pl-5 text-[13px]">
                  {draft.goNoGo.map((g) => (
                    <li key={g}>{plain(g)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      case "authority":
        return <p className="text-[13px] text-nq-ink2">The form the families sign is not built yet.</p>;
      case "signatures":
        return <RaSignatures file={file} blockers={blockers} dirty={dirty} dateFormat={dateFormat} timeZone={timeZone} onShow={setTab} />;
    }
  };

  return (
    <div>
      <BackLink href="/safety/risk-assessments" label="Risk assessments" />
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-4 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1 basis-[320px]">
          <p className="text-xs text-nq-ink3">
            {type.name}
            {template?.regs ? ` · ${template.regs}` : ""} · {file.educatorName}
          </p>
          {canEdit ? (
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} aria-label="Name" className="mt-1 h-11 max-w-[640px] bg-white text-xl font-medium" />
          ) : (
            <h1 className="mt-1 text-2xl font-medium">{file.title}</h1>
          )}
          {template && <p className="mt-1 text-[13px] text-nq-ink2">{template.summary}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-nq-ink2">
            <Pill tone={PILL[state.tone]}>{state.word}</Pill>
            <span>{state.note}</span>
            {file.status === "active" && file.expiresOn && <span>· Valid until {day(file.expiresOn)}</span>}
            {file.status === "draft" && type.reviewMonths > 0 && file.expiresOn && <span>· Review every 12 months, made on {day(file.startsOn)}</span>}
          </p>
        </div>
        {gauge && (
          <button type="button" onClick={() => setModal("missing")} className="flex items-center gap-3 rounded-xl border border-nq-line bg-white px-4 py-2 text-left hover:bg-nq-hover" title="See what is missing">
            <Gauge percent={gauge.percent} label={`${gauge.percent}% personalised`} fill="stroke-nq-ink2" />
            <span className="whitespace-nowrap">
              <span className="block text-2xl font-medium leading-none">{gauge.percent}%</span>
              <span className="mt-1 block text-xs text-nq-ink2">personalised</span>
              <span className="block text-xs text-nq-ink3">
                Details {gauge.data.filter((d) => d.done).length} of {gauge.data.length} · Lines {gauge.lines.mine} of {gauge.lines.total}
              </span>
            </span>
          </button>
        )}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {saveButton}
        {file.canChange && file.status !== "draft" && (
          <Button type="button" variant="outline" onClick={copy} disabled={pending}>
            Make a new copy
          </Button>
        )}
        {file.canChange && file.status !== "archived" && (
          <Button type="button" variant="outline" onClick={() => setModal("archive")} disabled={pending}>
            Archive
          </Button>
        )}
        {dirty && <span className="text-[13px] text-nq-warn">Not saved yet</span>}
        {canEdit && file.signatures.length > 0 && <span className="text-[13px] text-nq-ink3">A change removes the signature already given.</span>}
      </div>
      <div className="mb-3">
        <FormError message={error} />
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Sections">
        {type.sections.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={tab === s}
            onClick={() => setTab(s)}
            className={cn("inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-sm", tab === s ? "border-nq-ink bg-nq-ink font-medium text-white" : "border-nq-line2 bg-white text-nq-ink2 hover:bg-nq-page")}
          >
            {SECTION_LABELS[s]}
            {blocked.has(s) && <span className="size-2 rounded-full bg-nq-bad" aria-label="Something is missing" />}
          </button>
        ))}
      </div>
      <Panel>{section()}</Panel>
      <div className="mt-3 flex justify-end">{saveButton}</div>
      {file.events.length > 0 && (
        <details className="mt-4 text-[13px] text-nq-ink2">
          <summary className="cursor-pointer">History</summary>
          <ul className="mt-2 space-y-1">
            {file.events.map((e) => (
              <li key={`${e.at}${e.text}`}>
                <span className="text-nq-ink3">{formatDate(new Date(e.at), dateFormat, timeZone)}</span> · {e.byName}: {e.text}
              </li>
            ))}
          </ul>
        </details>
      )}

      <Modal open={modal === "missing"} onClose={() => setModal(null)} title="How much of it is yours">
        {gauge && (
          <div className="space-y-3 text-sm">
            <p className="text-[13px] text-nq-ink2">Half is what you tell about your place, half the lines you made your own (not counting the required ones).</p>
            <ul className="space-y-1.5">
              {gauge.data.map((d) => (
                <li key={d.label} className="flex items-center gap-2">
                  {d.done ? <Check className="size-4 text-nq-ok" /> : <Circle className="size-4 text-nq-ink3" />}
                  <span className="flex-1">{d.label}</span>
                  {!d.done && (
                    <button
                      type="button"
                      className="text-[13px] text-nq-acc hover:underline"
                      onClick={() => {
                        setTab(d.section);
                        setModal(null);
                      }}
                    >
                      Go
                    </button>
                  )}
                </li>
              ))}
              <li className="flex items-center gap-2">
                {gauge.lines.mine === gauge.lines.total ? <Check className="size-4 text-nq-ok" /> : <Circle className="size-4 text-nq-ink3" />}
                <span className="flex-1">
                  Lines of yours: {gauge.lines.mine} of {gauge.lines.total}
                </span>
                <button
                  type="button"
                  className="text-[13px] text-nq-acc hover:underline"
                  onClick={() => {
                    setTab("risk");
                    setModal(null);
                  }}
                >
                  Go
                </button>
              </li>
            </ul>
          </div>
        )}
      </Modal>
      <Modal open={modal === "archive"} onClose={() => setModal(null)} title="Archive this assessment">
        <div className="space-y-3">
          <p className="text-sm">It stays in Archived and no longer counts.</p>
          <label className="block space-y-1.5">
            <span className="nq-label">Why (optional)</span>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={archive} disabled={pending}>
              Archive
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
