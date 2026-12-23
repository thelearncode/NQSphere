import { SegmentedLinks } from "@/components/app-shell/segmented-links";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth, timeZoneOf } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { readChildren } from "@/lib/children/read";
import { fullName, type ChildAccess } from "@/lib/children/types";
import { fileLinks } from "@/lib/forms/read";
import { planKind } from "@/lib/care-plans/kinds";
import { isDue, readsOnly, STATE_LABELS, STATE_TONES } from "@/lib/care-plans/model";
import { childrenNeedingPlan, frameFor, NOT_SET_UP, readEvents, readPlans, readRevisions, readSignatureImages, UUID, type CarePlan } from "@/lib/care-plans/read";
import { changedFields, daysBetween, nextSigner, REQUIREMENT_KIND, STATE_ORDER } from "@/lib/care-plans/requirement";
import { requirementChildren } from "@/lib/care-plans/requirement-people";
import { rulesFor } from "@/lib/care-plans/rules-read";
import { todayIn } from "@/lib/time-zones";
import { PageTitle, Panel, Pill } from "@/components/app-shell/page-parts";
import { ChildButtons } from "@/components/children/child-buttons";
import { RemindButton, RequirementHelp } from "@/components/care-plans/requirement-buttons";
import { RequirementNewForm } from "@/components/care-plans/requirement-new";
import { RequirementView } from "@/components/care-plans/requirement-view";
import { EducatorTop } from "@/components/people/educator-top";
import { childrenOfEducator } from "@/lib/children/of-educator";
import { DataList, type ListColumn, type ListRow } from "@/components/list/data-list";
import { Button } from "@/components/ui/button";

// The pages of Parent Requirements (docs/base-parent-requirements.md, "NQSphere"; mockup
// nqsphere-care-parent-requirements.html; Irene, 16/12/2026: boceto aprobado). The same list for the educator, the
// coordinator, the parent and the child's page; one sheet to write, read, sign and print.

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

const theKind = () => planKind(REQUIREMENT_KIND) ?? notFound();

// ?educator=<id> comes from the file of an educator: only the children she cares for (Irene, 16/12/2026).
export async function RequirementList({ searchParams }: { searchParams: Promise<{ child?: string; view?: string; educator?: string }> }) {
  const kind = theKind();
  const me = await requireAuth(kind.auth);
  const params = await searchParams;
  const childFilter = params.child && UUID.test(params.child) ? params.child : undefined;

  let data;
  try {
    data = await Promise.all([readPlans(me, kind), readChildren(me)]);
  } catch (error) {
    if (!(error instanceof Error) || error.message !== NOT_SET_UP) throw error;
    return notSetUp(kind.label);
  }
  const [everyPlan, allChildren] = data;
  const educator = params.educator && UUID.test(params.educator) ? params.educator : undefined;
  const hers = educator
    ? await childrenOfEducator([...everyPlan.map((p) => p.childId), ...allChildren.map((c) => c.id)], educator, todayIn(timeZoneOf(me)))
    : null;
  const read = hers ? everyPlan.filter((p) => hers.has(p.childId)) : everyPlan;
  const everyChild = hers ? allChildren.filter((c) => hers.has(c.id)) : allChildren;
  const staff = everyChild.filter((c) => (c.access === "edit" || c.access === "view") && c.status !== "left");
  const family = everyChild.filter((c) => c.access === "parent" && c.status !== "left");
  // The educator starts one only if the service says so (Plan rules); the coordinator and the parent always can.
  const educatorStarts = (await rulesFor(kind, me.service?.id ?? "")).educatorStarts;
  const canStart = staff.some((c) => c.access === "edit" || educatorStarts);
  // A parent only sees the current ones (as in the old app); the staff also see the archived.
  const all = read.filter((p) => p.access !== "parent" || p.status !== "archived");
  const parentOnly = staff.length === 0 && all.every((p) => p.access === "parent") && (family.length > 0 || all.length > 0);
  const archived = !parentOnly && params.view === "archived";
  const inFilter = (childId: string) => !childFilter || childId === childFilter;
  const plans = all.filter((p) => inFilter(p.childId) && (p.status === "archived") === archived);
  const missing = archived ? [] : (await childrenNeedingPlan(kind, staff, all)).filter((c) => inFilter(c.id));
  const coordinates = staff.some((c) => c.access === "edit") || all.some((p) => p.access === "edit");

  const timeZone = timeZoneOf(me);
  const today = todayIn(timeZone);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const day = (iso: string) => formatDate(iso, fmt, timeZone);
  const href = (id: string) => `${kind.href}/${id}`;
  const link = (to: string, text: React.ReactNode, strong?: boolean) => (
    <Link href={to} className={strong ? "font-medium" : undefined}>
      {text}
    </Link>
  );
  const who = (name: string, line: string, bad?: boolean) => ({
    value: name,
    also: line,
    show: (
      <span className="flex flex-col">
        {name && <span className={name === "You" ? "font-medium text-nq-warn" : undefined}>{name}</span>}
        {line && <span className={bad ? "text-xs text-nq-bad" : "text-xs text-nq-ink3"}>{line}</span>}
      </span>
    ),
  });
  const action = (to: string, label: string, primary?: boolean) => ({
    value: "",
    show: (
      <Button asChild size="sm" variant={primary ? "default" : "outline"}>
        <Link href={to}>{label}</Link>
      </Button>
    ),
  });
  const nothing = { value: "" };

  const row = (p: CarePlan): ListRow => {
    const parent = p.access === "parent";
    const mine = p.access === "view" ? "educator" : p.access === "edit" ? "service" : parent && p.isParent ? "parent" : null;
    const next = nextSigner(p);
    const signed = p.signatures.filter((s) => s.revision === p.revision);
    const last = signed.at(-1);
    const late = isDue(p.state) && p.reviewOn ? daysBetween(p.reviewOn, today) : 0;
    // Nobody has to do anything = no name and no dash, only the line (Irene, 22/12/2026).
    let name = "";
    let line = "";
    if (p.status === "waiting" && next) {
      const names = { parent: p.parentName ?? "The parent", educator: p.educatorName ?? "The educator", service: "The coordinator" };
      name = next === mine ? "You" : names[next];
      const sent = p.updatedAt.slice(0, 10);
      const ago = daysBetween(sent, today);
      line = `Pending signature · ${next === mine && last ? `${last.name} signed on ${day(last.at)}` : `sent ${day(sent)}${ago > 0 ? ` · ${ago} day${ago === 1 ? "" : "s"} ago` : ""}`}`;
    } else if (isDue(p.state)) {
      name = parent || p.renewalId ? "" : p.access === "view" ? "You" : (p.educatorName ?? "");
      line = p.renewalId ? "A new copy is open" : late > 0 ? `Overdue by ${late} day${late === 1 ? "" : "s"}` : `Renewal on ${day(p.reviewOn!)}`;
    } else if (p.status === "signed") {
      line = last ? `Signed on ${day(last.at)}` : "";
    } else if (p.status === "archived") {
      line = `${day(p.updatedAt)}${p.archivedReason ? ` · ${p.archivedReason}` : ""}`;
    }
    const writes = p.access === "edit" || p.access === "view";
    const button =
      p.status === "waiting" && next && next === mine
        ? action(href(p.id), parent ? "Read and sign" : "Sign", true)
        : (next === "parent" && writes) || (next === "educator" && p.access === "edit")
          ? { value: "", show: <RemindButton planId={p.id} /> }
          : isDue(p.state) && writes && !p.renewalId
            ? action(`${kind.href}/new?renew=${p.id}`, "Renew (new copy)")
            : nothing;
    return {
      id: p.id,
      cells: {
        child: { value: p.childName, show: link(href(p.id), p.childName, true) },
        requirement: { value: p.title, show: link(href(p.id), p.title) },
        educator: { value: p.educatorName ?? "—" },
        state: { value: STATE_LABELS[p.state], show: <Pill tone={STATE_TONES[p.state]}>{STATE_LABELS[p.state]}</Pill> },
        with: who(name, line, late > 0 && !p.renewalId),
        renewal:
          p.reviewOn && p.status !== "archived"
            ? { value: p.reviewOn, text: day(p.reviewOn), show: day(p.reviewOn) }
            : { value: "", show: "—" },
        act: button,
      },
    };
  };

  const rows: ListRow[] = [
    ...missing.map((c): ListRow => {
      const since = c.needs.find((n) => n.need === kind.need)?.since;
      const educator = c.care[0]?.educatorName ?? "—";
      const start = `${kind.href}/new?child=${c.id}`;
      return {
        id: `needed-${c.id}`,
        cells: {
          child: { value: fullName(c), show: link(start, fullName(c), true) },
          requirement: { value: "No acknowledgement yet", show: <span className="text-nq-ink3">No acknowledgement yet</span> },
          educator: { value: educator },
          state: { value: "Needed", show: <Pill tone="bad">Needed</Pill> },
          with: who(c.access === "view" ? "You" : educator, since ? `Ticked on their file on ${day(since)}` : "", true),
          renewal: { value: "", show: "—" },
          act: action(start, "Start it"),
        },
      };
    }),
    ...[...plans].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || (a.reviewOn ?? "").localeCompare(b.reviewOn ?? "")).map(row),
  ];

  const columns: ListColumn[] = [
    { key: "child", label: "Child" },
    { key: "requirement", label: "Requirement" },
    ...(coordinates ? [{ key: "educator", label: "Educator" }] : []),
    { key: "state", label: "State" },
    { key: "with", label: "With" },
    { key: "renewal", label: "Renewal", type: "date" },
    { key: "act", label: "" },
  ];

  const filtered = childFilter ? everyChild.find((c) => c.id === childFilter) : undefined;
  const base = childFilter ? `?child=${childFilter}` : educator ? `?educator=${educator}` : "";

  return (
    <>
      {educator && <EducatorTop me={me} educatorId={educator} current={kind.entryKey} />}
      <div className="flex items-start gap-3 pr-28">
        <PageTitle
          title={filtered ? `${kind.label} · ${fullName(filtered)}` : kind.label}
          subtitle={parentOnly ? "What you have asked for in the care of your children, signed by you and the educator." : kind.subtitle}
        />
        <RequirementHelp parent={parentOnly} />
      </div>
      {filtered && !parentOnly && (
        <ChildButtons childId={filtered.id} firstName={filtered.firstName} access={filtered.access as ChildAccess} current="parent-requirements" />
      )}
      <DataList
        id={archived ? `${kind.key}-archived` : kind.key}
        noun={["requirement", "requirements"]}
        empty={archived ? "Nothing archived." : "No requirements yet."}
        actions={
          <>
            {!parentOnly && (
              <SegmentedLinks
                options={[
                  { href: `${kind.href}${base}`, label: "Active", on: !archived },
                  {
                    href: `${kind.href}${base ? `${base}&` : "?"}view=archived`,
                    label: "Archived",
                    count: all.filter((p) => p.status === "archived" && inFilter(p.childId)).length,
                    on: archived,
                  },
                ]}
              />
            )}
            {(canStart || family.length > 0) && (
              <Button asChild size="sm">
                <Link href={`${kind.href}/new${base}`}>New requirement</Link>
              </Button>
            )}
          </>
        }
        columns={columns}
        rows={rows}
      />
    </>
  );
}

export async function RequirementNew({ searchParams }: { searchParams: Promise<{ child?: string; renew?: string }> }) {
  const kind = theKind();
  const me = await requireAuth(kind.auth);
  const params = await searchParams;
  let data;
  try {
    const renewing = params.renew && UUID.test(params.renew) ? (await readPlans(me, kind, { id: params.renew }))[0] : undefined;
    const design = await frameFor(kind, me.service?.id ?? "");
    const rules = await rulesFor(kind, me.service?.id ?? "", design);
    // The sheet shows who signs: the coordinator's signature follows the Plan rules of the service.
    data = { renewing, children: await requirementChildren(me), frame: { ...design, plan: { ...design.plan!, serviceSigns: rules.sign.service } }, educatorStarts: rules.educatorStarts };
  } catch (error) {
    if (!(error instanceof Error) || error.message !== NOT_SET_UP) throw error;
    return notSetUp(kind.label);
  }
  const { renewing, frame } = data;
  if (params.renew && (!renewing || renewing.status !== "signed" || renewing.access === "parent")) notFound();
  // Where only the coordinator starts it, the educator does not get to write one (the parent and the coordinator do).
  const startable = data.children.filter((c) => c.access !== "view" || data.educatorStarts);
  const children = renewing ? startable.filter((c) => c.id === renewing.childId) : startable;
  const wanted = renewing?.childId ?? (params.child && children.some((c) => c.id === params.child) ? params.child : "");
  const timeZone = timeZoneOf(me);
  const fmt = me.profile?.dateFormat ?? "dd/mm/yyyy";
  return (
    <RequirementNewForm
      href={kind.href}
      frameKind={kind.frameKind}
      frame={frame}
      childList={children.map((c) => ({ ...c, born: c.dateOfBirth ? formatDate(c.dateOfBirth, fmt, timeZone) : null }))}
      childId={wanted || (children.length === 1 ? children[0].id : "")}
      renewing={renewing ? { id: renewing.id, answers: renewing.answers, parentContactId: renewing.parentContactId, educatorId: renewing.educatorId } : null}
      me={{ id: me.id, name: me.profile?.fullName ?? "You" }}
      sheet={{ serviceId: me.service?.id ?? "", serviceName: me.service?.name ?? "", dateFormat: fmt, timeZone, today: todayIn(timeZone) }}
    />
  );
}

export async function RequirementDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string }> }) {
  const kind = theKind();
  const me = await requireAuth(kind.auth);
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  let plan;
  try {
    plan = (await readPlans(me, kind, { id }))[0];
  } catch (error) {
    if (!(error instanceof Error) || error.message !== NOT_SET_UP) throw error;
    return notSetUp(kind.label);
  }
  // A parent does not see the archived ones.
  if (!plan || (plan.access === "parent" && plan.status === "archived")) notFound();
  const staff = plan.access === "edit" || plan.access === "view";
  const [revisions, events, images, sameChild] = await Promise.all([
    readRevisions(plan.id, kind),
    staff ? readEvents(plan.id) : [],
    readSignatureImages(plan.id),
    staff ? readPlans(me, kind, { childId: plan.childId }) : [],
  ]);
  const wanted = query.v && /^\d{1,4}$/.test(query.v) ? Number(query.v) : null;
  const old = wanted !== null && wanted !== plan.revision ? revisions.find((r) => r.revision === wanted) : undefined;
  const revision = old?.revision ?? plan.revision;
  const frame = old?.frame ?? plan.frame;
  const answers = old?.answers ?? plan.answers;
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const day = (iso: string) => formatDate(iso, dateFormat, timeZone);
  return (
    <RequirementView
      // Another version of the same one is another sheet.
      key={`${plan.id}:${revision}:${plan.updatedAt}:${plan.signatures.length}`}
      href={kind.href}
      kindKey={kind.key}
      frameKind={kind.frameKind}
      plan={{
        id: plan.id,
        childId: plan.childId,
        childName: plan.childName,
        born: plan.dateOfBirth ? day(plan.dateOfBirth) : null,
        title: plan.title,
        status: plan.status,
        state: plan.state,
        revision,
        currentRevision: plan.revision,
        access: plan.access,
        isParent: plan.isParent,
        readOnly: readsOnly(plan),
        parentName: plan.parentName,
        educatorName: plan.educatorName,
        createdByName: plan.createdByName,
        created: day(plan.startedOn),
        sent: day(plan.updatedAt),
        renewal: plan.reviewOn ? day(plan.reviewOn) : null,
        archivedReason: plan.archivedReason,
        renewalId: plan.renewalId,
        changedByName: plan.changedByName,
        changeReason: plan.changeReason,
        next: nextSigner(plan),
      }}
      reading={old ? old.revision : null}
      frame={frame}
      answers={answers}
      links={await fileLinks(frame, [answers])}
      changes={!old && plan.status === "waiting" && plan.changedFrom ? changedFields(frame, plan.changedFrom, answers) : []}
      signers={frame.plan?.signers ?? ["parent", "educator"]}
      signatures={plan.signatures
        .filter((s) => s.revision === revision)
        .map((s) => ({ role: s.role, name: s.name, date: day(s.at), image: images[s.id] ?? null }))}
      events={events.map((e) => ({ id: e.id, at: e.at.slice(0, 10), when: formatDateTime(e.at, dateFormat, timeZone), revision: e.revision, who: e.byName, what: e.text }))}
      versions={revisions.map((r) => ({ revision: r.revision, saved: day(r.savedAt) }))}
      // The last one of the child: archiving it can also untick the box of the child's file.
      lastOfChild={sameChild.filter((p) => p.status !== "archived" && p.id !== plan.id).length === 0}
      sheet={{ serviceId: me.service?.id ?? "", serviceName: me.service?.name ?? "", dateFormat, timeZone, today: todayIn(timeZone) }}
    />
  );
}
