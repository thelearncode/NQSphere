import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Lightbulb } from "lucide-react";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { COPIES_FIELD, peopleProblem, readOpened } from "@/lib/care-plans/court-order-server";
import type { StoredFile } from "@/lib/files/upload";
import { fileLinks } from "@/lib/forms/read";
import { fullName } from "@/lib/children/types";
import { planKind, type PlanKind, type PlanKindKey } from "@/lib/care-plans/kinds";
import { newMedicationHref, PlanTasks, planTasks } from "@/components/care-plans/plan-tasks";
import { changesBetween, pendingFor, readsOnly, roleOfAccess, takesMedication } from "@/lib/care-plans/model";
import { rowsOf } from "@/lib/forms/table";
import { childrenNeedingPlan, frameFor, NOT_SET_UP, readEvents, readParentEvents, readPlanChildren, readPlans, readRevisions, readSignatureImages, readSuggestions, UUID } from "@/lib/care-plans/read";
import { templatesFor } from "@/lib/care-plans/templates";
import { frameWithRules } from "@/lib/care-plans/rules";
import { rulesFor } from "@/lib/care-plans/rules-read";
import { todayIn } from "@/lib/time-zones";
import { readContent } from "@/lib/forms/content";
import { formKind } from "@/lib/forms/kinds";
import type { FormContent } from "@/lib/forms/types";
import { PageTitle, Panel } from "@/components/app-shell/page-parts";
import { EducatorTop } from "@/components/people/educator-top";
import { childrenOfEducator } from "@/lib/children/of-educator";
import { NewPlanButton, type TemplateOption } from "@/components/care-plans/new-plan-window";
import { PlanCards, planColumns, planRows } from "@/components/care-plans/plan-list";
import { PlanView } from "@/components/care-plans/plan-view";
import { DataList } from "@/components/list/data-list";

// The two pages of every kind of plan (the list and one plan), in one place so the four menus of Care that are a plan
// use the same screens (Irene, 16/12/2026: "construye para los cuatro con kind"). The page of a menu is one line.

// ?educator=<id> comes from the file of an educator: only the children she cares for (Irene, 16/12/2026).
type Search = { child?: string; view?: string; educator?: string; here?: string };

function notSetUp(title: string) {
  return (
    <>
      <PageTitle title={title} />
      <Panel>
        <p className="text-[13px] text-nq-ink2">{NOT_SET_UP}</p>
      </Panel>
    </>
  );
}

export async function PlansList({ kindKey, searchParams }: { kindKey: PlanKindKey; searchParams: Promise<Search> }) {
  const kind = planKind(kindKey);
  if (!kind) notFound();
  const me = await requireAuth(kind.auth);
  const params = await searchParams;
  const childFilter = params.child && UUID.test(params.child) ? params.child : undefined;
  const archived = params.view === "archived";
  const educator = params.educator && UUID.test(params.educator) ? params.educator : undefined;

  let data;
  try {
    data = await Promise.all([readPlans(me, kind), readPlanChildren(me), templatesFor(kind.key, me.service?.id ?? "")]);
  } catch (error) {
    if (!(error instanceof Error) || error.message !== NOT_SET_UP) throw error;
    return notSetUp(kind.label);
  }
  const [everyPlan, everyChild, templates] = data;
  const hers = educator
    ? await childrenOfEducator([...everyPlan.map((p) => p.childId), ...everyChild.map((c) => c.id)], educator, todayIn(timeZoneOf(me)))
    : null;
  const all = hers ? everyPlan.filter((p) => hers.has(p.childId)) : everyPlan;
  const children = hers ? everyChild.filter((c) => hers.has(c.id)) : everyChild;
  const here = params.here === "today";
  const listed = all.filter((p) => (!childFilter || p.childId === childFilter) && (p.status === "archived") === archived);
  const archivedCount = all.filter((p) => p.status === "archived").length;
  // The educator (only "view" of her children) sees cards; the coordinator and the admin, the list.
  // A parent has no children to start plans for: cards of their plans, with what is their turn.
  const parentOnly = children.length === 0 && all.length > 0 && all.every((p) => p.access === "parent");
  // Staff see the same list, whatever their role: search, filters and Active / Archived at the right of the search
  // (Irene, 22/12/2026: "siempre el mismo diseño en el mismo lugar"; docs/base-listas.md). Only a parent has cards.
  // "Here today" is for who only looks after children (the educator, the assistant, the relief).
  const looksAfter = !parentOnly && (all.some((p) => p.access === "care") || children.length > 0) && all.every((p) => p.access !== "edit") && children.every((c) => c.access === "view");
  const onlyHere = looksAfter && here && !archived;
  const plans = onlyHere ? listed.filter((p) => p.hereToday) : listed;
  // What this person has to do, on top of the list (the same lines as To do; suggestions have their own notice). A
  // parent's cards carry their own.
  const needs = !parentOnly && !archived
    ? listed.flatMap((p) => {
        const role = roleOfAccess(p.access);
        if (!role || role === "parent") return [];
        const mine = p.createdByName === me.profile?.fullName;
        const pending = pendingFor(role, p).filter((n) => n.key !== "suggestion" && (role !== "service" || mine || !["send", "returned", "waiting"].includes(n.key)));
        return pending.length
          ? planTasks(kind, p, role, pending)
              .filter((t) => !t.done)
              .map((t) => ({ ...t, why: `${p.childName} · ${p.title}` }))
          : [];
      })
    : [];
  const suggested = !parentOnly && !archived ? all.filter((p) => p.access === "edit" && p.pendingSuggestions > 0 && p.status !== "archived") : [];
  const missing = archived ? [] : await childrenNeedingPlan(kind, children, all);
  // Who can start a plan for each child: the coordinator always; the educator if the service says so (Plan rules; Court Order starts as "only the coordinator").
  const rules = await rulesFor(kind, me.service?.id ?? "");
  const starts = rules.educatorStarts ? children : children.filter((c) => c.access === "edit");
  const options = starts.map((c) => ({ id: c.id, name: fullName(c) }));
  const templateOptions: TemplateOption[] = templates.map((t) => ({
    key: t.key,
    name: t.name,
    description: t.description,
    comm: t.comm.length,
    risks: t.risks.length,
  }));
  const newButton = (extra: { childId?: string; label?: string; variant?: "outline" } = {}) => (
    <NewPlanButton
      kindKey={kind.key}
      href={kind.href}
      noun={kind.noun}
      titleLabel={kind.titleLabel}
      childrenList={options}
      templates={templateOptions}
      rowsTitle={kind.rowsTitle}
      {...extra}
    />
  );

  const base = childFilter ? `?child=${childFilter}` : educator ? `?educator=${educator}` : "";

  const views = (
    <SegmentedLinks
      options={[
        { href: `${kind.href}${base}`, label: "Active", on: !archived && !onlyHere },
        { href: `${kind.href}${base ? `${base}&` : "?"}view=archived`, label: "Archived", count: archivedCount, on: archived },
        ...(looksAfter && !archived ? [{ href: `${kind.href}${base ? `${base}&` : "?"}here=today`, label: "Here today", on: here }] : []),
      ]}
    />
  );

  return (
    <>
      {educator && <EducatorTop me={me} educatorId={educator} current={kind.entryKey} />}
      <PageTitle title={kind.label} subtitle={parentOnly ? "What the service will do for your child, and what we need from you." : kind.subtitle} />
      {missing.map((c) => (
        <div key={c.id} className="mb-3 flex flex-wrap items-center gap-3 rounded-[14px] border border-nq-bad/30 bg-nq-badbg px-5 py-3 text-[13px] text-nq-bad">
          <AlertTriangle className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="flex-1">
            <span className="font-medium">{fullName(c)}</span> needs a {kind.noun.toLowerCase()} and has none.
            {!starts.includes(c) && " Ask your coordinator to start it."}
          </span>
          {starts.includes(c) && newButton({ childId: c.id, label: "Start the plan", variant: "outline" })}
        </div>
      ))}
      {suggested.map((p) => (
        <div key={p.id} className="mb-3 flex flex-wrap items-center gap-3 rounded-[14px] border border-nq-acc bg-nq-accbg px-5 py-3 text-[13px]">
          <Lightbulb className="size-4 shrink-0 text-nq-acc" strokeWidth={1.75} />
          <span className="flex-1">
            An educator suggested a change in <span className="font-medium">{p.childName}</span>&apos;s plan ({p.title}).
          </span>
          <Link href={`${kind.href}/${p.id}`} className="font-medium text-nq-acc">
            Review it
          </Link>
        </div>
      ))}
      {needs.length > 0 && (
        <div className="mb-4">
          <PlanTasks tasks={needs} />
        </div>
      )}
      {parentOnly ? (
        <>
          {/* A parent with nothing archived has no views to choose from. */}
          {(archived || archivedCount > 0) && <div className="mb-3">{views}</div>}
          <PlanCards me={me} kind={kind} plans={plans} parent />
        </>
      ) : (
        <DataList
          id={archived ? `${kind.key}-archived` : kind.key}
          noun={["plan", "plans"]}
          empty={archived ? "Nothing archived." : "No plans yet."}
          columns={planColumns(kind)}
          rows={planRows(me, kind, plans)}
          actions={
            <>
              {views}
              {options.length > 0 && newButton({ childId: childFilter })}
            </>
          }
        />
      )}
    </>
  );
}

/** Both read the same way and with their keys in order (the database reorders them, and the code seed is not normalised). */
/** The frame a new plan would start with now: the design of the service with its Plan rules (the signers). */
async function currentFrame(kind: PlanKind, serviceId: string): Promise<FormContent> {
  const design = await frameFor(kind, serviceId);
  return frameWithRules(kind, design, await rulesFor(kind, serviceId, design));
}

function sameDesign(kind: PlanKind, current: FormContent, kept: FormContent): boolean {
  const form = formKind(kind.frameKind);
  // Who signs and whether it needs approval are the Plan rules of the day the plan started, not the design.
  const text = (c: FormContent) =>
    JSON.stringify(form ? readContent(form, { ...c, plan: c.plan && { ...c.plan, signers: undefined, approval: undefined } } as FormContent) : c, (_, v) =>
      v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v,
    );
  return text(current) === text(kept);
}

export async function PlanDetail({
  kindKey,
  params,
  searchParams,
}: {
  kindKey: PlanKindKey;
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ v?: string }>;
}) {
  const kind = planKind(kindKey);
  if (!kind) notFound();
  const me = await requireAuth(kind.auth);
  const [{ id }, query] = await Promise.all([params, searchParams ?? Promise.resolve<{ v?: string }>({})]);
  if (!UUID.test(id)) notFound();
  let plan;
  try {
    plan = (await readPlans(me, kind, { id }))[0];
  } catch (error) {
    if (!(error instanceof Error) || error.message !== NOT_SET_UP) throw error;
    return notSetUp(kind.label);
  }
  if (!plan) notFound();
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const staff = plan.access === "edit" || plan.access === "view";
  const [revisions, events, images, suggestions] = await Promise.all([
    readRevisions(plan.id, kind),
    staff ? readEvents(plan.id) : plan.access === "parent" && plan.isParent ? readParentEvents(plan.id) : [],
    readSignatureImages(plan.id),
    staff ? readSuggestions(plan.id) : [],
  ]);
  // The rows an educator can suggest a change in: the column the frame marks with "suggest".
  const targets = plan.frame.sections.flatMap((s) => s.fields).flatMap((f) => {
    const column = f.type === "table" ? f.table?.suggest : undefined;
    if (!f.table || !column) return [];
    const first = f.table.columns[0]?.key;
    const rows = Array.isArray(plan.answers[f.key]) ? (plan.answers[f.key] as Record<string, string>[]) : [];
    return rows.map((r) => ({ fieldKey: f.key, rowId: r._id, label: first ? (r[first] ?? "") : "", current: r[column] ?? "" }));
  });
  // An old version (?v=2): the plan as it was signed, to read.
  const wanted = query.v && /^\d{1,4}$/.test(query.v) ? Number(query.v) : null;
  const old = wanted !== null ? revisions.find((r) => r.revision === wanted) : undefined;
  const frame = old?.frame ?? plan.frame;
  const answers = old?.answers ?? plan.answers;
  // What changed since the last signed version, while the next one is not signed.
  const last = revisions[0];
  // A plan taken back after somebody had signed: what changed since then (Irene, 23/12/2026).
  const since = !old && plan.status !== "signed" ? plan.changedFrom : null;
  const base = since ?? (!old && last && last.revision < plan.revision ? last.answers : null);
  const changes = base ? changesBetween(plan.frame, base, plan.answers) : [];
  // The rows that are new or changed since then, to show them in yellow.
  const freshRows: string[] = [];
  if (base && changes.length > 0) {
    for (const f of plan.frame.sections.flatMap((s) => s.fields)) {
      if (f.type !== "table") continue;
      const was = new Map(rowsOf(base[f.key]).map((r) => [r._id, JSON.stringify(r)]));
      for (const r of rowsOf(plan.answers[f.key])) if (was.get(r._id) !== JSON.stringify(r)) freshRows.push(r._id);
    }
  }
  const newDesign = staff && plan.status === "draft" && !old && !sameDesign(kind, await currentFrame(kind, me.service?.id ?? ""), plan.frame);
  // Each saved version: what it changed from the one before, and who signed it.
  const versions = revisions.map((r, i) => {
    const before = revisions[i + 1];
    return {
      revision: r.revision,
      savedAt: r.savedAt,
      savedBy: r.savedBy,
      changed: before ? changesBetween(r.frame, before.answers, r.answers).join("; ") || "No changes" : "First version",
      signedBy: plan.signatures.filter((x) => x.revision === r.revision).map((x) => x.name).join(", "),
    };
  });
  // Who reads the plan reads its files.
  const links = await fileLinks(frame, [answers]);
  // Court Order: what does not agree with the child's People, who opened it and the copies of the order.
  const warning = kind.confidential && staff && plan.status !== "archived" ? await peopleProblem(plan) : null;
  const opened =
    kind.confidential && plan.access === "edit"
      ? (await readOpened(plan.id)).map((o) => ({ ...o, when: formatDateTime(o.at, dateFormat, timeZone) }))
      : null;
  const copies = plan.answers[COPIES_FIELD];
  const orderFiles = kind.confidential && staff ? { folder: `${me.service?.id ?? ""}/${kind.frameKind}/`, files: Array.isArray(copies) ? (copies as StoredFile[]) : [] } : null;
  return (
    <PlanView
      kindKey={kind.key}
      frameKind={kind.frameKind}
      backHref={kind.href}
      backLabel={kind.label}
      planId={plan.id}
      childName={plan.childName}
      born={plan.dateOfBirth ? formatDate(plan.dateOfBirth, dateFormat, timeZone) : null}
      title={plan.title}
      templateName={plan.templateName}
      status={plan.status}
      state={plan.state}
      revision={plan.revision}
      renewalId={plan.renewalId}
      frame={frame}
      answers={answers}
      parentReturn={plan.parentReturn}
      parentChanged={plan.parentChanged}
      steps={plan.steps}
      links={links}
      sheet={{ serviceId: me.service?.id ?? "", dateFormat, timeZone, today: todayIn(timeZone), serviceName: me.service?.name ?? "" }}
      access={plan.access}
      isParent={plan.isParent}
      myRole={plan.notMySignature ? null : roleOfAccess(plan.access)}
      warning={warning}
      opened={opened}
      orderFiles={orderFiles}
      signatures={plan.signatures.map((x) => ({ ...x, image: images[x.id] }))}
      events={events}
      versions={versions}
      freshRows={freshRows}
      newDesign={newDesign}
      approval={plan.approval}
      readOnly={readsOnly(plan)}
      changes={changes}
      changedNote={since ? [plan.changedByName, plan.changeReason].filter(Boolean).join(": ") : null}
      reading={old ? old.revision : null}
      confidential={Boolean(kind.confidential)}
      updatedAt={plan.updatedAt}
      createdByName={plan.createdByName}
      created={formatDate(plan.startedOn, dateFormat, timeZone)}
      dates={[
        `Created ${formatDate(plan.startedOn, dateFormat, timeZone)}`,
        ...(plan.reviewOn && plan.status !== "archived" && !kind.confidential ? [`Renewal ${formatDate(plan.reviewOn, dateFormat, timeZone)}`] : []),
        // The dates of the plan that expire (the doctor's plan) are up here with the others too (Irene, 22/12/2026).
        // "renew_on" is not repeated: it is the Renewal date itself.
        ...(plan.status !== "archived" && !kind.confidential
          ? frame.sections
              .flatMap((s) => s.fields)
              .filter((f) => f.type === "date" && f.expires && f.key !== "renew_on" && typeof answers[f.key] === "string" && answers[f.key])
              .map((f) => `${f.label} ${formatDate(answers[f.key] as string, dateFormat, timeZone)}`)
          : []),
      ].join(" · ")}
      archivedReason={plan.archivedReason}
      parentName={plan.parentName}
      medication={takesMedication(answers) ? plan.medication : null}
      suggestions={suggestions}
      targets={targets}
      medicationHref={newMedicationHref(plan)}
      mayMedicate={plan.mayCreateMedication !== false}
    />
  );
}
