"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, GitBranch, Lock, Palette, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/app-shell/page-parts";
import { FormError, Notice, selectClass, textareaClass } from "@/components/app-shell/form-parts";
import { Modal } from "@/components/app-shell/modal";
import { useAction } from "@/components/app-shell/use-action";
import { FormSheet } from "@/components/forms/form-sheet";
import { RoutineIcon, tones } from "@/components/daily-routine/icons";
import { BoardPreview } from "@/components/daily-routine/design-preview";
import type { BoardRules } from "@/lib/forms/kinds";
import { cn } from "@/lib/utils";
import type { DateFormat } from "@/lib/date-format";
import { conditionAnswers } from "@/lib/forms/dates";
import { discardDraft, publishDraft, saveDraft } from "@/lib/forms/design-actions";
import {
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  canBeCondition,
  hasOptions,
  QUALITY_AREAS,
  type FieldDef,
  type FieldType,
  type FormContent,
  type PlanSigner,
  type SectionLook,
  type TableColumn,
} from "@/lib/forms/types";

// The designer of a form: the same for Irene (the base, the copies before they are published) and for a service (its
// own copy). Changes stay in a draft until "Publish". The rules are checked on the server (lib/forms/content.ts); here
// only what helps: system questions can't be removed or change type, published questions can't change type.

type Option = { value: string; label: string };
type Sel = { s: number; f: number } | null;

const newKey = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
const clone = (c: FormContent): FormContent => JSON.parse(JSON.stringify(c));

export function FormDesigner({
  id,
  initial,
  publishedContent,
  hasDraft,
  systemKeys,
  alwaysRequired,
  linked = {},
  lockedTypes,
  sectionsByRole,
  roles,
  sheetTitle,
  serviceId,
  dateFormat,
  timeZone,
  intro,
  fieldTypes,
  fixedSections,
  board,
  moments,
  plan,
}: {
  id: string;
  /** The draft if there is one, else what is published. */
  initial: FormContent;
  /** What is published now; null = never published. */
  publishedContent: FormContent | null;
  hasDraft: boolean;
  systemKeys: string[];
  alwaysRequired: string[];
  /** System questions whose answers are other records of the owner: key -> kind (Car seat -> "Used in": vehicles). */
  linked?: Record<string, string>;
  /** Questions already published: their type can't change. */
  lockedTypes: string[];
  sectionsByRole: boolean;
  /** The roles a section can be limited to (only if sectionsByRole). */
  roles: Option[];
  sheetTitle: string;
  serviceId: string;
  dateFormat: DateFormat;
  timeZone: string;
  intro: string;
  /** The types the kind offers, when not all (Family feedback). A question that already has another type keeps it. */
  fieldTypes?: FieldType[];
  /** The sections are fixed (Weekly Menu: lib/forms/kinds.ts, FixedSection): no section is added, moved or removed, and
   *  each one has its own types of question. */
  fixedSections?: { key: string; help: string; fieldTypes: FieldType[]; plain?: boolean }[];
  /** Each section is a button of a board (Daily Routine, lib/forms/kinds.ts BoardRules): icon, colour, way of adding. */
  board?: BoardRules;
  /** Each section says when it is asked (Medication, lib/forms/kinds.ts moments). */
  moments?: { key: string; label: string }[];
  /** A plan of the child (Medical Conditions...): who fills each part, the signers, the review. locked = only Irene changes them. */
  plan?: { locked: boolean };
}) {
  const [content, setContent] = useState<FormContent>(() => clone(initial));
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [sel, setSel] = useState<Sel>(null);
  const [renaming, setRenaming] = useState<number | null>(null);
  const [lookOpen, setLookOpen] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewRoles, setPreviewRoles] = useState<string[]>(roles.map((r) => r.value));
  const { pending, error, setError, run } = useAction();

  const published = publishedContent !== null;
  const dirty = JSON.stringify(content) !== saved;
  // Publish only what changes something: publishing the same design again only adds a version (Irene, 06/12/2026, the
  // Other Adults base published twice by mistake). The server checks it too (publishDraft).
  const unchanged = published && JSON.stringify(content) === JSON.stringify(publishedContent);
  const system = new Set(systemKeys);
  const locked = new Set(lockedTypes);
  const all = content.sections.flatMap((s) => s.fields);
  const field = sel ? content.sections[sel.s]?.fields[sel.f] : undefined;
  const fixedOf = (s: number) => fixedSections?.find((f) => f.key === content.sections[s]?.key);
  const selFixed = sel ? fixedOf(sel.s) : undefined;
  // The types a question can have here: its fixed section's, else the kind's.
  const allowedTypes = selFixed?.fieldTypes ?? fieldTypes;

  /** Change the design: a copy, changed, put back. */
  const change = (fn: (c: FormContent) => void) =>
    setContent((c) => {
      const next = clone(c);
      fn(next);
      return next;
    });
  const changeField = (fn: (f: FieldDef) => void) =>
    sel && change((c) => fn(c.sections[sel.s].fields[sel.f]));

  const lockedOf = (s: number) => board?.locked.find((l) => l.key === content.sections[s]?.key);
  const changeLook = (si: number, fn: (l: SectionLook) => void) => change((c) => c.sections[si].look && fn(c.sections[si].look));

  function addSection() {
    // On a board: a colour not used yet, the first way that is not only for the app's sections.
    const used = new Set(content.sections.map((s) => s.look?.colour));
    const look: SectionLook | undefined = board && {
      icon: "sun",
      colour: board.colours.find((c) => !used.has(c)) ?? board.colours[0],
      how: board.ways.find((w) => !w.lockedOnly)?.key ?? "tick",
    };
    const moment = moments?.[0]?.key;
    change((c) =>
      c.sections.push({ key: newKey("s"), title: "New section", ...(look ? { look } : {}), ...(moment ? { moment } : {}), fields: [] }),
    );
    setRenaming(content.sections.length);
  }
  function moveSection(i: number, by: -1 | 1) {
    const j = i + by;
    if (j < 0 || j >= content.sections.length) return;
    change((c) => ([c.sections[i], c.sections[j]] = [c.sections[j], c.sections[i]]));
    setSel(null);
  }
  function removeSection(i: number) {
    const s = content.sections[i];
    if (lockedOf(i)) {
      setError(`"${s.title}" can't be removed: the app needs it. Turn it off instead.`);
      return;
    }
    if (s.fields.some((f) => system.has(f.key))) {
      setError(`"${s.title}" has questions the app needs: move them to another section first.`);
      return;
    }
    if (content.sections.length === 1) {
      setError("The form needs at least one section.");
      return;
    }
    change((c) => c.sections.splice(i, 1));
    setSel(null);
  }
  function addField(s: number) {
    const type = fixedOf(s)?.fieldTypes[0] ?? "short_text";
    change((c) => c.sections[s].fields.push({ key: newKey("q"), label: "New question", type }));
    setSel({ s, f: content.sections[s].fields.length });
  }
  function moveField(by: -1 | 1) {
    if (!sel) return;
    const fields = content.sections[sel.s].fields;
    const j = sel.f + by;
    if (j < 0 || j >= fields.length) return;
    change((c) => {
      const list = c.sections[sel.s].fields;
      [list[sel.f], list[j]] = [list[j], list[sel.f]];
    });
    setSel({ s: sel.s, f: j });
  }
  function moveFieldTo(s: number) {
    if (!sel || s === sel.s) return;
    change((c) => {
      const [f] = c.sections[sel.s].fields.splice(sel.f, 1);
      c.sections[s].fields.push(f);
    });
    setSel({ s, f: content.sections[s].fields.length });
  }
  function removeField() {
    if (!sel || !field || system.has(field.key)) return;
    change((c) => {
      c.sections[sel.s].fields.splice(sel.f, 1);
      // A question that depended on it shows always from now on.
      for (const sec of c.sections) for (const f of sec.fields) if (f.showIf?.field === field.key) delete f.showIf;
    });
    setSel(null);
  }
  function setType(type: FieldType) {
    changeField((f) => {
      f.type = type;
      if (hasOptions(type) && !f.options?.length) {
        f.options = [
          { key: newKey("o"), label: "Option 1" },
          { key: newKey("o"), label: "Option 2" },
        ];
      }
      if (!hasOptions(type)) delete f.options;
      if (type === "table" && !f.table) f.table = { columns: [{ key: newKey("c"), label: "Column 1", type: "short_text" }] };
      if (type !== "table") delete f.table;
      if (type !== "date") delete f.expires;
      if (type !== "rating") {
        delete f.qa;
        delete f.offerGoal;
      }
      if (type !== "short_text" && type !== "long_text") delete f.inPlan;
      if (type === "info") {
        delete f.required;
        delete f.inList;
        delete f.help;
      }
    });
  }

  function save() {
    run(
      () => saveDraft(id, content),
      (m) => {
        setSaved(JSON.stringify(content));
        setNotice(m);
      },
    );
  }
  function publish() {
    run(
      () => publishDraft(id, content),
      (m) => {
        setConfirmPublish(false);
        setSaved(JSON.stringify(content));
        setNotice(m);
      },
    );
  }
  function discard() {
    run(
      () => discardDraft(id),
      (m) => {
        if (publishedContent) {
          setContent(clone(publishedContent));
          setSaved(JSON.stringify(publishedContent));
        }
        setSel(null);
        setNotice(m);
      },
    );
  }

  const conditions = all.filter((f) => f.key !== field?.key && canBeCondition(f.type));
  const condTarget = field?.showIf ? all.find((f) => f.key === field.showIf?.field) : undefined;
  const condAnswers = condTarget ? conditionAnswers(condTarget) : [];

  if (preview) {
    return (
      <>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={() => setPreview(false)}>
            Back to the design
          </Button>
          {sectionsByRole && (
            <span className="ml-2 flex flex-wrap items-center gap-1.5 text-[13px] text-nq-ink2">
              As a person with the roles:
              {roles.map((r) => {
                const on = previewRoles.includes(r.value);
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setPreviewRoles(on ? previewRoles.filter((x) => x !== r.value) : [...previewRoles, r.value])}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs",
                      on ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line text-nq-ink2",
                    )}
                  >
                    {r.label}
                  </button>
                );
              })}
            </span>
          )}
        </div>
        {board ? (
          <BoardPreview content={content} />
        ) : (
        <FormSheet
          kindKey=""
          title={sheetTitle}
          subtitle="Preview: fill it in to try it. Nothing is saved."
          content={content}
          answers={{}}
          links={{}}
          ctx={{ roles: previewRoles }}
          serviceId={serviceId}
          canEdit={false}
          preview
          startEditing
          dateFormat={dateFormat}
          timeZone={timeZone}
        />
        )}
      </>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <p className="mr-auto max-w-2xl text-[13px] text-nq-ink2">{intro}</p>
        <Button type="button" variant="outline" onClick={() => setPreview(true)}>
          <Eye className="size-4" strokeWidth={1.75} /> Preview
        </Button>
        {published && hasDraft && !dirty && (
          <Button type="button" variant="outline" disabled={pending} onClick={discard}>
            Discard draft
          </Button>
        )}
        <Button type="button" variant="outline" disabled={pending || !dirty} onClick={save}>
          Save draft
        </Button>
        <Button
          type="button"
          disabled={pending || unchanged}
          title={unchanged ? "Nothing to publish: it is the same as what is published." : undefined}
          onClick={() => setConfirmPublish(true)}
        >
          Publish
        </Button>
      </div>
      <Notice message={notice} onClose={() => setNotice(null)} />
      <div className="mb-3">
        <FormError message={error} />
      </div>

      {plan && content.plan && (
        <PlanSettingsPanel
          settings={content.plan}
          locked={plan.locked}
          onChange={(fn) => change((c) => c.plan && fn(c.plan))}
        />
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel className="px-0 py-2">
          {content.sections.map((section, si) => (
            <div key={section.key} className="border-b border-nq-line last:border-b-0">
              <div className="flex items-center gap-2 bg-nq-page px-5 py-2">
                {board && section.look ? (
                  <span
                    className="flex size-6 items-center justify-center rounded-full"
                    style={{ background: tones(section.look.colour).bg, color: tones(section.look.colour).fg }}
                  >
                    <RoutineIcon name={section.look.icon} />
                  </span>
                ) : (
                  <span className="flex size-5 items-center justify-center rounded-full bg-white text-xs text-nq-ink2">{si + 1}</span>
                )}
                {renaming === si ? (
                  <Input
                    autoFocus
                    value={section.title}
                    onChange={(e) => change((c) => (c.sections[si].title = e.target.value))}
                    onBlur={() => setRenaming(null)}
                    onKeyDown={(e) => e.key === "Enter" && setRenaming(null)}
                    className="h-7 max-w-xs bg-white"
                    aria-label="Section title"
                  />
                ) : (
                  <span className="font-medium">{section.title || "Untitled section"}</span>
                )}
                {(fixedSections || lockedOf(si)) && (
                  <Lock className="size-3.5 text-nq-ink3" strokeWidth={1.75} aria-label="The app needs this section" />
                )}
                {board && section.look && (
                  <span className="text-xs text-nq-ink3">
                    {section.look.off ? "Not used" : board.ways.find((w) => w.key === section.look?.how)?.label}
                  </span>
                )}
                <span className="ml-auto flex items-center gap-0.5">
                  {board && section.look && (
                    <IconButton label="How it looks and works" onClick={() => setLookOpen(lookOpen === si ? null : si)} icon={Palette} />
                  )}
                  <IconButton label="Rename section" onClick={() => setRenaming(si)} icon={Pencil} />
                  {!fixedSections && (
                    <>
                      <IconButton label="Move section up" onClick={() => moveSection(si, -1)} icon={ArrowUp} disabled={si === 0} />
                      <IconButton
                        label="Move section down"
                        onClick={() => moveSection(si, 1)}
                        icon={ArrowDown}
                        disabled={si === content.sections.length - 1}
                      />
                      <IconButton label="Remove section" onClick={() => removeSection(si)} icon={Trash2} />
                    </>
                  )}
                </span>
              </div>
              {fixedOf(si) && <p className="px-5 pt-2 text-xs text-nq-ink3">{fixedOf(si)?.help}</p>}
              {moments && (
                <label className="flex items-center gap-2 px-5 pt-2 text-xs text-nq-ink3">
                  Asked:
                  <select
                    className="rounded-md border border-nq-line bg-white px-2 py-1 text-xs text-nq-ink2"
                    value={section.moment ?? moments[0].key}
                    // The app's questions stay where they are asked.
                    disabled={section.fields.some((f) => system.has(f.key))}
                    onChange={(e) => change((c) => (c.sections[si].moment = e.target.value))}
                  >
                    {moments.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {board && section.look && lockedOf(si) && lookOpen !== si && (
                <p className="px-5 pt-2 text-xs text-nq-ink3">{lockedOf(si)?.help}</p>
              )}
              {board && section.look && lookOpen === si && (
                <LookEditor
                  board={board}
                  look={section.look}
                  locked={lockedOf(si)}
                  onChange={(fn) => changeLook(si, fn)}
                />
              )}
              {plan && section.key !== "signatures" && content.plan?.serviceSigns === undefined && (
                <label className="flex items-center gap-2 px-5 pt-2 text-xs text-nq-ink3">
                  Filled in by:
                  <select
                    className="rounded-md border border-nq-line bg-white px-2 py-1 text-xs text-nq-ink2 disabled:opacity-60"
                    value={section.who ?? "staff"}
                    disabled={plan.locked}
                    onChange={(e) =>
                      change((c) => {
                        if (e.target.value === "parent") c.sections[si].who = "parent";
                        else delete c.sections[si].who;
                      })
                    }
                  >
                    <option value="staff">The staff</option>
                    <option value="parent">The parent (their turn)</option>
                  </select>
                  {plan.locked && <Lock className="size-3.5" strokeWidth={1.75} aria-label="Only the platform team changes this" />}
                </label>
              )}
              {sectionsByRole && (
                <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2 text-xs text-nq-ink3">
                  Only for:
                  {roles.map((r) => {
                    const on = section.roles?.includes(r.value) ?? false;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() =>
                          change((c) => {
                            const list = c.sections[si].roles ?? [];
                            const next = on ? list.filter((x) => x !== r.value) : [...list, r.value];
                            if (next.length) c.sections[si].roles = next;
                            else delete c.sections[si].roles;
                          })
                        }
                        className={cn(
                          "rounded-full border px-2 py-0.5",
                          on ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line text-nq-ink2 hover:bg-nq-hover",
                        )}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                  {!section.roles?.length && <span>everybody</span>}
                </div>
              )}
              <ul className="py-1">
                {section.fields.map((f, fi) => {
                  const on = sel?.s === si && sel.f === fi;
                  return (
                    <li key={f.key}>
                      <button
                        type="button"
                        onClick={() => setSel({ s: si, f: fi })}
                        className={cn(
                          "grid w-full grid-cols-[minmax(0,1fr)_130px_70px] items-center gap-3 px-5 py-2 text-left hover:bg-nq-hover",
                          on && "bg-nq-accbg hover:bg-nq-accbg",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate">{f.label || "Untitled question"}</span>
                          {system.has(f.key) && (
                            <Lock className="size-3.5 shrink-0 text-nq-ink3" strokeWidth={1.75} aria-label="The app needs this question" />
                          )}
                          {f.showIf && <GitBranch className="size-3.5 shrink-0 text-nq-ink3" strokeWidth={1.75} aria-label="Shows only if" />}
                        </span>
                        <span className="text-[13px] text-nq-ink3">{FIELD_TYPE_LABELS[f.type]}</span>
                        <span className="text-xs text-nq-ink3">{f.required ? "Required" : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="px-5 pb-3">
                <Button type="button" variant="outline" size="sm" onClick={() => addField(si)}>
                  <Plus className="size-4" strokeWidth={1.75} /> Add a question
                </Button>
              </div>
            </div>
          ))}
          {!fixedSections && (
            <div className="px-5 py-3">
              <Button type="button" variant="outline" onClick={addSection}>
                <Plus className="size-4" strokeWidth={1.75} /> Add a section
              </Button>
            </div>
          )}
        </Panel>

        <Panel className="space-y-4 lg:sticky lg:top-5">
          {!field || !sel ? (
            <p className="text-[13px] text-nq-ink3">Choose a question to change it.</p>
          ) : (
            <>
              <div className="flex items-center gap-1">
                <p className="mr-auto font-medium">Question</p>
                <IconButton label="Move up" onClick={() => moveField(-1)} icon={ArrowUp} disabled={sel.f === 0} />
                <IconButton
                  label="Move down"
                  onClick={() => moveField(1)}
                  icon={ArrowDown}
                  disabled={sel.f === content.sections[sel.s].fields.length - 1}
                />
                {!system.has(field.key) && <IconButton label="Remove question" onClick={removeField} icon={Trash2} />}
                <IconButton label="Close" onClick={() => setSel(null)} icon={X} />
              </div>
              {system.has(field.key) && (
                <p className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
                  The app needs this question: it can be renamed and moved, not removed, and its type can&apos;t change.
                </p>
              )}
              <Row label={field.type === "info" ? "Text to read" : "Question"} htmlFor="d-label">
                {field.type === "info" ? (
                  <textarea id="d-label" value={field.label} onChange={(e) => changeField((f) => (f.label = e.target.value))} className={textareaClass} />
                ) : (
                  <Input id="d-label" value={field.label} onChange={(e) => changeField((f) => (f.label = e.target.value))} />
                )}
              </Row>
              {field.type !== "info" && (
                <Row label="Help text (optional)" htmlFor="d-help">
                  <Input
                    id="d-help"
                    value={field.help ?? ""}
                    onChange={(e) => changeField((f) => (e.target.value ? (f.help = e.target.value) : delete f.help))}
                  />
                </Row>
              )}
              <Row label="Type" htmlFor="d-type">
                <select
                  id="d-type"
                  value={field.type}
                  disabled={system.has(field.key) || locked.has(field.key)}
                  onChange={(e) => setType(e.target.value as FieldType)}
                  className={selectClass}
                >
                  {FIELD_TYPES.filter((t) => !allowedTypes || allowedTypes.includes(t) || t === field.type).map((t) => (
                    <option key={t} value={t}>
                      {FIELD_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                {locked.has(field.key) && !system.has(field.key) && (
                  <p className="text-xs text-nq-ink3">Already published: its type can&apos;t change. Add a new question instead.</p>
                )}
              </Row>
              {field.type !== "info" && (
                <>
                  <Toggle
                    label="Required"
                    on={Boolean(field.required) || alwaysRequired.includes(field.key)}
                    disabled={alwaysRequired.includes(field.key)}
                    onChange={(v) => changeField((f) => (v ? (f.required = true) : delete f.required))}
                  />
                  {selFixed?.plain && (
                    <p className="-mt-2 text-xs text-nq-ink3">Required: it must be written on every day of care to publish.</p>
                  )}
                  {plan && content.plan?.serviceSigns === undefined && field.type !== "table" && field.type !== "files" && (
                    <Toggle
                      label="Quick guide"
                      on={Boolean(field.quick)}
                      onChange={(v) => changeField((f) => (v ? (f.quick = true) : delete f.quick))}
                    />
                  )}
                  {!fixedSections && !board && (
                    <Toggle
                      label="Show in the list"
                      on={Boolean(field.inList)}
                      onChange={(v) => changeField((f) => (v ? (f.inList = true) : delete f.inList))}
                    />
                  )}
                </>
              )}
              {field.type === "table" && field.table && !system.has(field.key) && (
                <TableEditor
                  columns={field.table.columns}
                  suggest={field.table.suggest}
                  onChange={(fn) => changeField((f) => f.table && fn(f.table))}
                />
              )}
              {field.type === "table" && system.has(field.key) && (
                <p className="text-xs text-nq-ink3">The app needs this table: its columns can&apos;t change.</p>
              )}
              {field.type === "rating" && (
                // Growth Plan (docs/base-growth-plan.md, point 2): the area, and "Improving" offers a goal.
                <>
                  <Row label="Quality area" htmlFor="d-qa">
                    <select
                      id="d-qa"
                      value={field.qa ?? ""}
                      onChange={(e) => changeField((f) => (e.target.value ? (f.qa = e.target.value) : delete f.qa))}
                      className={selectClass}
                    >
                      <option value="">None</option>
                      {QUALITY_AREAS.map((a) => (
                        <option key={a.key} value={a.key}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Toggle
                    label="Offer a goal when the answer is Improving"
                    on={Boolean(field.offerGoal)}
                    onChange={(v) => changeField((f) => (v ? (f.offerGoal = true) : delete f.offerGoal))}
                  />
                </>
              )}
              {(field.type === "short_text" || field.type === "long_text") && (
                <Toggle
                  label="Let the person take the answer into their plan (In my plan)"
                  on={Boolean(field.inPlan)}
                  onChange={(v) => changeField((f) => (v ? (f.inPlan = true) : delete f.inPlan))}
                />
              )}
              {field.type === "date" && (
                // docs/base-transport.md point 4 (Irene, 05/12/2026): the list, the sheet, the paper and To do warn.
                <Row label="Does it expire?" htmlFor="d-expires">
                  <select
                    id="d-expires"
                    value={!field.expires ? "no" : field.expires.after ? "after" : "on"}
                    onChange={(e) =>
                      changeField((f) => {
                        if (e.target.value === "no") delete f.expires;
                        else if (e.target.value === "on") f.expires = {};
                        else f.expires = { after: { n: 12, unit: "months" } };
                      })
                    }
                    className={selectClass}
                  >
                    <option value="no">No</option>
                    <option value="on">Yes, on this date</option>
                    <option value="after">Yes, a time after this date</option>
                  </select>
                  {field.expires?.after && (
                    <div className="flex items-center gap-1.5">
                      <Input
                        aria-label="How long"
                        type="number"
                        min={1}
                        value={field.expires.after.n}
                        onChange={(e) => changeField((f) => f.expires?.after && (f.expires.after.n = Number(e.target.value)))}
                        className="h-8 w-20"
                      />
                      <select
                        aria-label="Months or years"
                        value={field.expires.after.unit}
                        onChange={(e) =>
                          changeField((f) => f.expires?.after && (f.expires.after.unit = e.target.value as "months" | "years"))
                        }
                        className={cn(selectClass, "w-32")}
                      >
                        <option value="months">months</option>
                        <option value="years">years</option>
                      </select>
                      <span className="text-xs text-nq-ink3">after the date answered</span>
                    </div>
                  )}
                  {field.expires && (
                    <p className="text-xs text-nq-ink3">Orange 30 days before it expires, red once expired, and a row in To do.</p>
                  )}
                </Row>
              )}
              {hasOptions(field.type) && linked[field.key] && (
                <Row label="Answers to choose from" htmlFor="d-linked">
                  <p id="d-linked" className="text-xs text-nq-ink3">
                    The app fills them: the {linked[field.key] === "vehicles" ? "active vehicles" : "active records"} of the
                    same person.
                  </p>
                </Row>
              )}
              {hasOptions(field.type) && !linked[field.key] && (
                <Row label="Answers to choose from" htmlFor="d-opt-0">
                  <div className="space-y-1.5">
                    {(field.options ?? []).map((o, oi) => (
                      <div key={o.key} className="flex items-center gap-1">
                        {board && (
                          <select
                            aria-label="Icon of the answer"
                            value={o.icon ?? ""}
                            onChange={(e) =>
                              changeField((f) => (e.target.value ? (f.options![oi].icon = e.target.value) : delete f.options![oi].icon))
                            }
                            className={cn(selectClass, "h-8 w-[92px] shrink-0 text-xs")}
                          >
                            <option value="">No icon</option>
                            {board.icons.map((i) => (
                              <option key={i} value={i}>
                                {i}
                              </option>
                            ))}
                          </select>
                        )}
                        {board && <RoutineIcon name={o.icon} className="text-nq-ink2" />}
                        <Input
                          id={`d-opt-${oi}`}
                          value={o.label}
                          onChange={(e) => changeField((f) => (f.options![oi].label = e.target.value))}
                          className="h-8"
                        />
                        <IconButton
                          label="Remove answer"
                          icon={X}
                          onClick={() => changeField((f) => f.options!.splice(oi, 1))}
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => changeField((f) => (f.options = [...(f.options ?? []), { key: newKey("o"), label: "" }]))}
                    >
                      <Plus className="size-4" strokeWidth={1.75} /> Add an answer
                    </Button>
                  </div>
                </Row>
              )}
              {conditions.length > 0 && !selFixed?.plain ? (
                <Row label="Show only if" htmlFor="d-cond">
                  <div className="flex gap-1.5">
                    <select
                      id="d-cond"
                      value={field.showIf?.field ?? ""}
                      onChange={(e) =>
                        changeField((f) => {
                          const target = all.find((x) => x.key === e.target.value);
                          if (!target) delete f.showIf;
                          else f.showIf = { field: target.key, equals: conditionAnswers(target)[0]?.key ?? "" };
                        })
                      }
                      className={selectClass}
                    >
                      <option value="">Always show</option>
                      {conditions.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    {field.showIf && (
                      <select
                        aria-label="Answer"
                        value={field.showIf.equals}
                        onChange={(e) => changeField((f) => f.showIf && (f.showIf.equals = e.target.value))}
                        className={cn(selectClass, "w-32")}
                      >
                        {condAnswers.map((a) => (
                          <option key={a.key} value={a.key}>
                            is {a.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </Row>
              ) : null}
              {content.sections.length > 1 && !fixedSections && (
                <Row label="Section" htmlFor="d-section">
                  <select id="d-section" value={sel.s} onChange={(e) => moveFieldTo(Number(e.target.value))} className={selectClass}>
                    {content.sections.map((s, i) => (
                      <option key={s.key} value={i}>
                        {i + 1}. {s.title}
                      </option>
                    ))}
                  </select>
                </Row>
              )}
              <p className="rounded-lg bg-nq-page px-3 py-2 text-xs text-nq-ink2">
                Removing a question never deletes answers: they stay saved and stop showing.
              </p>
            </>
          )}
        </Panel>
      </div>

      <Modal open={confirmPublish} onClose={() => setConfirmPublish(false)} title="Publish this form?">
        <div className="space-y-3">
          <p className="text-sm text-nq-ink2">
            {published
              ? "The new version is used from now on. The answers already saved stay."
              : "It is used from now on."}{" "}
            Once a question is published, its type can&apos;t change.
          </p>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmPublish(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={pending} onClick={publish}>
              {pending ? "Publishing..." : "Publish"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** How a section of a board looks and works (Daily Routine): short name, icon, colour, way of adding, checks, used. */
function LookEditor({
  board,
  look,
  locked,
  onChange,
}: {
  board: BoardRules;
  look: SectionLook;
  locked: { help: string } | undefined;
  onChange: (fn: (l: SectionLook) => void) => void;
}) {
  return (
    <div className="mx-5 mt-2 space-y-3 rounded-lg border border-nq-line bg-white px-4 py-3 text-[13px]">
      {locked && <p className="text-xs text-nq-ink3">{locked.help}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Row label="Short name (on the board and the parents' tags)" htmlFor="d-short">
          <Input
            id="d-short"
            value={look.short ?? ""}
            onChange={(e) => onChange((l) => (e.target.value ? (l.short = e.target.value) : delete l.short))}
            className="h-8"
          />
        </Row>
        <Row label="How entries are added" htmlFor="d-how">
          <select
            id="d-how"
            value={look.how}
            disabled={Boolean(locked)}
            onChange={(e) => onChange((l) => (l.how = e.target.value))}
            className={selectClass}
          >
            {board.ways
              .filter((w) => !w.lockedOnly || w.key === look.how)
              .map((w) => (
                <option key={w.key} value={w.key}>
                  {w.label}
                </option>
              ))}
          </select>
          <p className="text-xs text-nq-ink3">{board.ways.find((w) => w.key === look.how)?.help}</p>
        </Row>
      </div>
      <div>
        <p className="mb-1.5 text-[13px] text-nq-ink2">Icon</p>
        <div className="flex flex-wrap gap-1">
          {board.icons.map((i) => (
            <button
              key={i}
              type="button"
              title={i}
              aria-label={`Icon ${i}`}
              onClick={() => onChange((l) => (l.icon = i))}
              className={cn(
                "flex size-8 items-center justify-center rounded-md border text-nq-ink2",
                look.icon === i ? "border-nq-acc bg-nq-accbg text-nq-acc" : "border-nq-line hover:bg-nq-hover",
              )}
            >
              <RoutineIcon name={i} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-[13px] text-nq-ink2">Colour</p>
        <div className="flex flex-wrap gap-1.5">
          {board.colours.map((c) => (
            <button
              key={c}
              type="button"
              title={c}
              aria-label={`Colour ${c}`}
              onClick={() => onChange((l) => (l.colour = c))}
              className={cn("size-7 rounded-full border-2 border-white", look.colour === c ? "ring-2 ring-nq-ink" : "ring-1 ring-nq-line")}
              style={{ background: tones(c).fg }}
            />
          ))}
        </div>
      </div>
      {look.how === board.every.way && (
        <Row label="Sleep check every (minutes)" htmlFor="d-every">
          <Input
            id="d-every"
            type="number"
            min={board.every.min}
            max={board.every.max}
            value={look.every ?? board.every.base}
            onChange={(e) => onChange((l) => (l.every = Number(e.target.value)))}
            className="h-8 w-24"
          />
        </Row>
      )}
      {look.how !== "check" && (
        <Toggle
          label="Used by this service"
          on={!look.off}
          onChange={(v) => onChange((l) => (v ? delete l.off : (l.off = true)))}
        />
      )}
    </div>
  );
}

function IconButton({
  label,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: typeof Pencil;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded p-1 text-nq-ink3 hover:bg-white hover:text-nq-ink2 disabled:opacity-30"
    >
      <Icon className="size-4" strokeWidth={1.75} />
    </button>
  );
}

function Row({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] text-nq-ink2">
        {label}
      </label>
      {children}
    </div>
  );
}

function Toggle({
  label,
  on,
  disabled,
  onChange,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className={cn("flex items-center justify-between text-[13px]", disabled && "opacity-60")}>
      {label}
      <input
        type="checkbox"
        checked={on}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-nq-acc"
      />
    </label>
  );
}


const SIGNER_LABELS: Record<PlanSigner, string> = { parent: "Parent", educator: "Educator", service: "Service" };

/** The settings of a plan: the order of the signatures, the months of the review and the title of the quick guide. */
function PlanSettingsPanel({
  settings,
  locked,
  onChange,
}: {
  settings: NonNullable<FormContent["plan"]>;
  locked: boolean;
  onChange: (fn: (p: NonNullable<FormContent["plan"]>) => void) => void;
}) {
  const move = (i: number, d: -1 | 1) =>
    onChange((p) => {
      const j = i + d;
      if (j < 0 || j >= p.signers.length) return;
      [p.signers[i], p.signers[j]] = [p.signers[j], p.signers[i]];
    });
  return (
    <Panel className="mb-4 space-y-3 text-[13px]">
      <p className="flex items-center gap-1.5 font-medium">
        Who does what {locked && <Lock className="size-3.5 text-nq-ink3" strokeWidth={1.75} aria-label="Only the platform team changes this" />}
      </p>
      {locked && <p className="text-xs text-nq-ink3">The platform team sets who fills each part, the signatures and the review. You change the questions.</p>}
      {settings.serviceSigns !== undefined && (
        <div className="space-y-1">
          <p className="text-nq-ink2">Signatures: whoever writes it signs when sending it, then the other one (parent or educator).</p>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.serviceSigns}
              disabled={locked}
              onChange={(e) => onChange((p) => (p.serviceSigns = e.target.checked))}
              className="size-4 accent-nq-acc"
            />
            The coordinator signs too, last
          </label>
        </div>
      )}
      <div className={settings.serviceSigns !== undefined ? "hidden" : undefined}>
        <p className="mb-1 text-nq-ink2">Order of the signatures</p>
        <ol className="space-y-1">
          {settings.signers.map((r, i) => (
            <li key={r} className="flex items-center gap-2">
              <span className="w-5 text-nq-ink3">{i + 1}</span>
              <span className="w-24">{SIGNER_LABELS[r]}</span>
              <IconButton label="Move up" onClick={() => move(i, -1)} icon={ArrowUp} disabled={locked || i === 0} />
              <IconButton label="Move down" onClick={() => move(i, 1)} icon={ArrowDown} disabled={locked || i === settings.signers.length - 1} />
            </li>
          ))}
        </ol>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Row label={settings.serviceSigns !== undefined ? "Renewal every (months)" : "Review the plan every (months)"} htmlFor="p-months">
          <Input
            id="p-months"
            type="number"
            min={1}
            max={60}
            value={settings.reviewMonths}
            disabled={locked}
            onChange={(e) => onChange((p) => (p.reviewMonths = Number(e.target.value)))}
          />
        </Row>
        {settings.serviceSigns === undefined && (
          <Row label="Title of the quick guide (the red box)" htmlFor="p-quick">
            <Input id="p-quick" value={settings.quickTitle} disabled={locked} maxLength={60} onChange={(e) => onChange((p) => (p.quickTitle = e.target.value))} />
          </Row>
        )}
      </div>
    </Panel>
  );
}

const COLUMN_TYPES: { key: TableColumn["type"]; label: string }[] = [
  { key: "short_text", label: "Short text" },
  { key: "long_text", label: "Long text" },
  { key: "choice", label: "Choose one" },
  { key: "date", label: "Date" },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "risk", label: "Risk level" },
];

/** The columns of a Table question: label, type and, for "Choose one", its answers. */
function TableEditor({
  columns,
  suggest,
  onChange,
}: {
  columns: TableColumn[];
  suggest?: string;
  onChange: (fn: (t: { columns: TableColumn[]; suggest?: string }) => void) => void;
}) {
  return (
    <div className="space-y-2 text-[13px]">
      <p className="text-nq-ink2">Columns</p>
      {columns.map((c, i) => (
        <div key={c.key} className="space-y-1 rounded-md border border-nq-line p-2">
          <div className="flex items-center gap-1.5">
            <Input
              value={c.label}
              maxLength={60}
              aria-label={`Column ${i + 1} name`}
              onChange={(e) => onChange((t) => (t.columns[i].label = e.target.value))}
            />
            <IconButton
              label="Remove column"
              icon={Trash2}
              disabled={columns.length <= 1}
              onClick={() => onChange((t) => t.columns.splice(i, 1))}
            />
          </div>
          <select
            className={selectClass}
            value={c.type}
            aria-label={`Column ${i + 1} type`}
            onChange={(e) =>
              onChange((t) => {
                const col = t.columns[i];
                col.type = e.target.value as TableColumn["type"];
                if (col.type === "choice" && !col.options?.length) col.options = [{ key: newKey("o"), label: "Option 1" }, { key: newKey("o"), label: "Option 2" }];
                if (col.type !== "choice") delete col.options;
              })
            }
          >
            {COLUMN_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
          {c.type === "choice" && (
            <textarea
              className={textareaClass}
              aria-label={`Column ${i + 1} answers`}
              placeholder="One answer per line"
              value={(c.options ?? []).map((o) => o.label).join("\n")}
              onChange={(e) =>
                onChange((t) => {
                  const labels = e.target.value.split("\n");
                  const old = t.columns[i].options ?? [];
                  t.columns[i].options = labels.map((label, k) => ({ key: old[k]?.key ?? newKey("o"), label }));
                })
              }
            />
          )}
        </div>
      ))}
      {columns.length < 10 && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange((t) => t.columns.push({ key: newKey("c"), label: `Column ${t.columns.length + 1}`, type: "short_text" }))}
        >
          <Plus className="size-4" strokeWidth={1.75} /> Add a column
        </Button>
      )}
      <Row label="The educator can suggest a change in" htmlFor="t-suggest">
        <select
          id="t-suggest"
          className={selectClass}
          value={suggest ?? ""}
          onChange={(e) => onChange((t) => (e.target.value ? (t.suggest = e.target.value) : delete t.suggest))}
        >
          <option value="">No column</option>
          {columns.filter((c) => c.type === "short_text" || c.type === "long_text").map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
      </Row>
    </div>
  );
}
