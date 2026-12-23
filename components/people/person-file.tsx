import { notFound } from "next/navigation";
import { AUTH } from "@/lib/auth/codes";
import { hasAuth, initialsOf, timeZoneOf, type CurrentUser } from "@/lib/auth/current-user";
import { groupCodes } from "@/lib/auth/catalogue";
import { readCatalogue } from "@/lib/auth/read-catalogue";
import { formatDate, formatDateTime, type DateFormat } from "@/lib/date-format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isTeamRole, STATUS, type UserStatus } from "@/lib/people/types";
import { BackLink, Panel, Pill, SectionLabel } from "@/components/app-shell/page-parts";
import { ChangeHistory } from "@/components/auth/change-history";
import { ChangeEmail } from "@/components/people/change-email";
import { InvitationButton } from "@/components/people/invitation-button";
import { EducatorButtons, type HomeButton } from "@/components/people/educator-buttons";
import { FileSection } from "@/components/people/file-section";
import { FileNotices, type FileNotice } from "@/components/people/file-notices";
import { canSeeFollowUp, FollowUpSection, readFollowUp } from "@/components/educator-log/follow-up";
import { SituationBanner } from "@/components/educator-log/situation-banner";
import { todayIn } from "@/lib/time-zones";
import { PersonDetails, PersonStatus } from "@/components/people/person-details";
import { PersonExceptions, type ExceptionRow } from "@/components/people/person-exceptions";
import { readList, readRecord, type ListView, type RecordView } from "@/lib/forms/records";
import { expiryOf, expiryState } from "@/lib/forms/dates";
import type { AnswerValue } from "@/lib/forms/types";
import { FormSheet } from "@/components/forms/form-sheet";
import { printInputOf, printInputsOfList, printListOf, sheetProps } from "@/components/forms/record-sheet";
import { PrintChoice, type PrintOption } from "@/components/forms/print-choice";
import { CoordinatorDuties } from "@/components/team/duties";
import { TeamLinks } from "@/components/team/her-team";
import { PersonDocumentsSection, readPersonDocuments } from "@/components/documents/person-section";
import { AiCreditSection } from "@/components/ai-credit/ai-credit-section";
import { readAiCredit } from "@/lib/ai-credit/read";
import { dutiesOff } from "@/lib/team/duties";
import { DUTIES } from "@/lib/team/duty-types";
import { linksOf, peopleForLinks } from "@/lib/team/links";
import type { LinkKind, PersonOption, TeamLink } from "@/lib/team/types";

type Profile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  status: UserStatus;
  service_id: string | null;
  created_at: string;
  services: { name: string } | null;
};

const BACK = {
  platform: { href: "/platform/users", label: "Users" },
  team: { href: "/master-data/the-team", label: "The Team" },
} as const;

/**
 * The file of a person, the same for both places (docs/base-usuarios-autorizaciones.md):
 *   - platform (Platform -> Users, Irene): details with the service, roles, exceptions, what they can open today and the
 *     history of authorizations.
 *   - team (Master Data -> The Team, a service): only people of the service; details, team roles and status. Without
 *     THE_TEAM.MANAGE, only shown. Exceptions and the packages of the roles stay with the platform.
 * The page checks the code that opens it (requireAuth) before calling this.
 */
export async function PersonFile({ id, me, mode }: { id: string; me: CurrentUser; mode: "platform" | "team" }) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const profile = await supabase
    .from("app_users")
    .select("id, email, full_name, phone, status, service_id, created_at, services(name)")
    .eq("id", id)
    .maybeSingle();
  if (profile.error) throw new Error(`Could not read the person: ${profile.error.message}`);
  const p = profile.data as unknown as Profile | null;
  if (!p || (mode === "team" && (!me.service || p.service_id !== me.service.id))) notFound();

  const platform = mode === "platform";
  const isMe = me.id === id;
  const canManage = platform || hasAuth(me, AUTH.MASTER_DATA_THE_TEAM_MANAGE);
  const canRoles = platform ? hasAuth(me, AUTH.PLATFORM_AUTHORIZATIONS_MANAGE) : canManage;
  const scope = p.service_id ? "service" : "platform";

  const [services, roles, userRoles, login] = await Promise.all([
    platform ? supabase.from("services").select("id, name").eq("status", "active").order("name") : null,
    supabase.from("roles").select("code, name, scope").order("sort_order"),
    supabase.from("user_roles").select("role_code").eq("user_id", id),
    createAdminClient().auth.admin.getUserById(id),
  ]);
  const timeZone = timeZoneOf(me);
  const format = me.profile?.dateFormat ?? "dd/mm/yyyy";
  const lastLogin = login.data.user?.last_sign_in_at;
  const roleOptions = (roles.data ?? [])
    .filter((r) => r.scope === scope && (platform || isTeamRole(r)))
    .map((r) => ({ value: r.code, label: r.name }));
  const rolesNote = isMe
    ? "Your own roles can't be changed here."
    : !canRoles
      ? "You can't change roles."
      : undefined;
  const roleCodes = (userRoles.data ?? []).map((r) => r.role_code);
  const team = platform ? null : await teamRecords(p.id, p.full_name, me, roleCodes, canManage);
  // Money: only NQSphere, with the same code as the invoices (docs/base-ai-credit.md).
  const showAiCredit = platform && hasAuth(me, AUTH.PLATFORM_BILLING_MANAGE);
  const aiCredit = showAiCredit ? await readAiCredit(p.id, me) : null;

  // What asks for something, and Follow-up (notes, contacts and to dos about an educator: docs/base-notas-educadora.md).
  // The automatic to dos of Follow-up are the same notices that show above the sections.
  const notices = team?.visible ? await noticesOf(p.id, me, team) : [];
  // What her To do already says (expired documents, expired Transport dates) is not repeated from the notices.
  const followNotices = notices.filter((n) => !n.inTodo);
  const followUp = team?.visible && team.isEducator && !isMe && canSeeFollowUp(me) ? await readFollowUp({ id: p.id, name: p.full_name }, me, followNotices) : null;

  const details = (
    <PersonDetails
      userId={p.id}
      initial={{ fullName: p.full_name, phone: p.phone ?? "", serviceId: p.service_id }}
      services={services ? (services.data ?? []).map((s) => ({ value: s.id, label: s.name })) : null}
      readOnly={!canManage}
      roles={{ options: roleOptions, current: roleCodes, readOnly: !canRoles || isMe, note: rolesNote }}
    />
  );

  return (
    <>
      <BackLink href={BACK[mode].href} label={BACK[mode].label} />
      <div className="mb-[26px] flex flex-wrap items-center gap-4 sm:pr-28">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-nq-accbg text-base font-medium text-nq-acc">
          {initialsOf(p.full_name)}
        </span>
        <div className="min-w-0">
          <h1 className="flex items-center gap-2.5 text-2xl font-medium">
            {p.full_name}
            <Pill tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Pill>
          </h1>
          <p className="mt-0.5 text-nq-ink2">
            {p.email}
            {platform && ` · ${p.services?.name ?? "Platform"}`}
            {/* Who manages the people, or the person themself: the email is also the login (Irene, 19/12/2026). */}
            {(canManage || isMe) && p.status !== "archived" && (
              <>
                {" · "}
                <ChangeEmail
                  target={{ userId: p.id }}
                  current={p.email}
                  entered={Boolean(login.data.user?.last_sign_in_at || login.data.user?.email_confirmed_at)}
                  self={isMe}
                />
              </>
            )}
          </p>
          <p className="mt-0.5 text-xs text-nq-ink3">
            Created {formatDateTime(p.created_at, format, timeZone)} ·{" "}
            {lastLogin ? `Last login ${formatDateTime(lastLogin, format, timeZone)}` : "Never logged in"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {team && <PrintChoice options={team.prints} documentTitle={p.full_name} />}
          {canManage && (p.status === "invited" || p.status === "not_invited") && (
            <InvitationButton userId={p.id} status={p.status} />
          )}
        </div>
      </div>

      {/* All that is hers, one click away (Irene, 16/12/2026): her home, her children's care and Safety. Only for who
          works with her. */}
      {team?.visible && (team.isEducator || team.isAssistant) && (
        <EducatorButtons me={me} educatorId={p.id} home={homeButtons(p.id, team)} care={team.isEducator} />
      )}
      {followUp && (
        <SituationBanner
          entries={followUp.entries}
          today={todayIn(timeZone)}
          format={format}
          zone={timeZone}
          counts={followUp.counts}
        />
      )}
      {team?.visible && <FileNotices notices={notices} />}
      {followUp && me.service && <FollowUpSection educatorId={p.id} educatorName={p.full_name} serviceId={me.service.id} followUp={followUp} />}

      {/* In The Team the file folds; on Platform -> Users it stays as it was (name and roles are most of it). */}
      {platform ? (
        details
      ) : (
        <FileSection
          id="contact"
          title="Contact and roles"
          summary={[roleOptions.filter((r) => roleCodes.includes(r.value)).map((r) => r.label).join(", "), p.phone]
            .filter(Boolean)
            .join(" · ")}
        >
          {details}
        </FileSection>
      )}

      {team && <TeamExtras id={p.id} name={p.full_name} me={me} team={team} />}

      {showAiCredit && (
        <>
          <SectionLabel label="AI credit" className="mt-7" />
          <AiCreditSection credit={aiCredit} addFor={{ userId: p.id, name: p.full_name }} />
        </>
      )}

      {platform && (
        <PlatformAuthorizations
          id={p.id}
          scope={scope}
          status={p.status}
          readOnly={!canRoles || isMe}
          timeZone={timeZone}
        />
      )}

      {canManage &&
        !isMe &&
        (platform ? (
          <>
            <SectionLabel label="Status" className="mt-7" />
            <PersonStatus userId={p.id} status={p.status} />
          </>
        ) : (
          <FileSection id="status" title="Status" summary={STATUS[p.status].label}>
            <PersonStatus userId={p.id} status={p.status} />
          </FileSection>
        ))}
    </>
  );
}

type TeamRecords = {
  profile: RecordView | null;
  home: RecordView | null;
  /** Her animals (a list; docs/base-animals.md). null: no home of her own, or not an educator. */
  animals: ListView | null;
  /** Her digital devices (a list with approval; docs/base-digital-devices.md). An educator, a relief or an assistant. */
  devices: ListView | null;
  /** The people at her home (Other Adults: docs/base-other-adults.md); a summary for who only sees them. */
  adults: ListView | null;
  /** Her vehicles and car seats (Transport: docs/base-transport.md). An educator, a relief too. */
  transport: { vehicles: ListView; seats: ListView } | null;
  /** May the person logged in see her records? No: she does not work with her (team_links). */
  visible: boolean;
  isEducator: boolean;
  /** An assistant has coordinators too (Irene, 05/12/2026), so her file shows "Her team" with them. */
  isAssistant: boolean;
  /** The kinds of link in which she works with educators: coordinator, assistant, relief (empty: none). */
  memberKinds: LinkKind[];
  relief: boolean;
  prints: PrintOption[];
  links: { withHer: TeamLink[]; sheWorksWith: TeamLink[] };
  /** Who can be added to her team, per kind, and the educators (only for who manages the team). */
  options: ({ educators: PersonOption[] } & Record<LinkKind, PersonOption[]>) | null;
  canManage: boolean;
  /** A coordinator: the kinds of work she is NOT responsible for (null: she is not a coordinator). */
  dutiesOff: string[] | null;
  dates: { dateFormat: DateFormat; timeZone: string; today: string };
};

/**
 * Only on The Team: the professional details (the form of the service, lib/forms) and the records of an educator
 * ("Her records": Home, Animals, Transport, Other Adults and Digital Devices). Irene (platform)
 * never sees these answers: they are data of the service. The same records feed "Print / Download PDF", where the
 * person chooses what goes on paper (Irene, 04/12/2026).
 */
async function teamRecords(
  id: string,
  name: string,
  me: CurrentUser,
  roleCodes: string[],
  canManage: boolean,
): Promise<TeamRecords> {
  const [profile, links, options, off] = await Promise.all([
    readRecord("team_member", id, me),
    linksOf(id),
    canManage && me.service ? peopleForLinks(me.service.id) : null,
    roleCodes.includes("COORDINATOR") ? dutiesOff(id) : null,
  ]);
  const timeZone = timeZoneOf(me);
  const dateFormat = me.profile?.dateFormat ?? "dd/mm/yyyy";
  // Irene, 04/12/2026: an educator has a home by default; a relief educator ("una educadora sin casa") has none.
  const isEducator = roleCodes.includes("EDUCATOR");
  const relief = profile?.answers.relief_only === "yes";
  const hasHome = isEducator && !relief;
  const isAssistant = roleCodes.includes("ASSISTANT");
  const [home, animals, devices, adults, vehicles, seats] = await Promise.all([
    hasHome ? readRecord("home", id, me) : null,
    hasHome ? readList("animals", id, me) : null,
    isEducator || isAssistant ? readList("digital_devices", id, me) : null,
    hasHome ? readList("other_adults", id, me) : null,
    isEducator ? readList("vehicles", id, me) : null,
    isEducator ? readList("car_seats", id, me) : null,
  ]);
  const transport = vehicles && seats ? { vehicles, seats } : null;
  const about: [string, string] = [isEducator ? "Educator" : "Assistant", name];
  const prints: PrintOption[] = [];
  if (profile) prints.push({ key: "team_member", label: "Professional details", sheets: [printInputOf(profile, me, ["Team member", name])] });
  if (home) prints.push({ key: "home", label: "Home", sheets: [printInputOf(home, me, ["Educator", name])] });
  const animalSheets = animals ? printInputsOfList(animals, me, ["Educator", name], "Animal") : [];
  if (animalSheets.length) prints.push({ key: "animals", label: `Animals (${animalSheets.length})`, sheets: animalSheets });
  // Transport: every active sheet, vehicles first (docs/base-transport.md, point 7).
  if (transport) {
    const v = printInputsOfList(transport.vehicles, me, ["Educator", name], "Vehicle");
    const s = printInputsOfList(transport.seats, me, ["Educator", name], "Car seat");
    if (v.length + s.length) {
      prints.push({ key: "transport", label: `Transport (${v.length} ${v.length === 1 ? "vehicle" : "vehicles"} and ${s.length} ${s.length === 1 ? "car seat" : "car seats"})`, sheets: [...v, ...s] });
    }
  }
  const deviceSheets = devices ? printInputsOfList(devices, me, about, "Device") : [];
  if (deviceSheets.length) {
    prints.push({ key: "digital_devices", label: `Digital Devices (${deviceSheets.length})`, sheets: deviceSheets });
  }
  // Other Adults: the list on one page (ticked) and each person's sheet (not ticked): Irene, 05/12/2026. Not for who
  // only sees the summary.
  const adultSheets = adults && !adults.summaryKeys ? printInputsOfList(adults, me, ["Educator", name], "Person") : [];
  if (adults && adultSheets.length) {
    prints.push({ key: "other_adults_list", label: `Other Adults: the list, on one page (${adultSheets.length})`, sheets: [printListOf(adults, me, ["Educator", name], "Other Adults")] });
    prints.push({ key: "other_adults", label: `Other Adults: each person's sheet (${adultSheets.length})`, sheets: adultSheets, off: true });
  }
  return {
    profile,
    home,
    animals,
    devices,
    adults,
    transport,
    // Same service, and no access: she does not work with this person (Irene, 04/12/2026: each one sees by their links).
    visible: profile !== null,
    isEducator,
    isAssistant,
    memberKinds: [
      ...(roleCodes.includes("COORDINATOR") ? (["coordinator"] as const) : []),
      ...(roleCodes.includes("ASSISTANT") ? (["assistant"] as const) : []),
      // An educator who relieves others: a relief (no home of her own), or one already covering somebody.
      ...((isEducator && relief) || links.sheWorksWith.some((l) => l.kind === "relief") ? (["relief"] as const) : []),
    ],
    relief,
    prints,
    links,
    options,
    canManage,
    dutiesOff: off ? [...off] : null,
    dates: { dateFormat, timeZone, today: formatDate(new Date(), "yyyy-mm-dd", timeZone) },
  };
}

function TeamExtras({ id, name, me, team }: { id: string; name: string; me: CurrentUser; team: TeamRecords }) {
  const none = { coordinator: [], assistant: [], relief: [] };
  const educators = team.options?.educators ?? [];
  // A coordinator coordinates educators and assistants (Irene, 05/12/2026).
  const coordinated = [...educators, ...(team.options?.assistant ?? [])].sort((a, b) => a.label.localeCompare(b.label));
  return (
    <>
      {!team.visible && (
        <p className="mb-2.5 rounded-lg bg-nq-page px-3.5 py-2.5 text-sm text-nq-ink2">
          You don&apos;t work with this person, so their details and records are not shown.
        </p>
      )}
      {team.profile && (
        <FileSection id="professional" title="Professional details" summary={profileText(team.profile, team.dates)}>
          {/* Printed from "Print / Download PDF" at the top, choosing "Professional details" (Irene, 05/12/2026). */}
          <FormSheet {...sheetProps("team_member", id, team.profile, me, ["Team member", name])} noPrint />
        </FileSection>
      )}
      {(team.isEducator || team.isAssistant) && (
        <FileSection id="team" title="Her team" summary={teamText(team)}>
          <TeamLinks
            side="educator"
            personId={id}
            kinds={team.isEducator ? ["coordinator", "assistant", "relief"] : ["coordinator"]}
            links={team.links.withHer}
            options={team.options ?? none}
            canManage={team.canManage}
            dates={team.dates}
          />
        </FileSection>
      )}
      {team.memberKinds.length > 0 && (
        <FileSection
          id="works-with"
          title="Works with"
          summary={[...new Set(team.links.sheWorksWith.map((l) => l.educatorName))].join(", ") || "Nobody yet"}
        >
          <TeamLinks
            side="member"
            personId={id}
            kinds={team.memberKinds}
            links={team.links.sheWorksWith}
            options={{ coordinator: coordinated, assistant: educators, relief: educators }}
            canManage={team.canManage}
            dates={team.dates}
          />
        </FileSection>
      )}
      {/* What the coordinator is responsible for (Irene, 21/12/2026): whose To do gets the notices of each kind of work. */}
      {team.dutiesOff && (
        <FileSection id="duties" title="Responsible for" summary={dutiesText(team.dutiesOff)}>
          <CoordinatorDuties personId={id} off={team.dutiesOff} canManage={team.canManage} />
        </FileSection>
      )}
      {/* Documents thread (05/12/2026): only for herself and who can check her documents. */}
      <PersonDocumentsSection personId={id} me={me} />
    </>
  );
}

/** The line of "Professional details": her qualification and when she started. */
function profileText(profile: RecordView, dates: TeamRecords["dates"]): string {
  if (!profile.exists) return "Not filled in yet";
  const fields = profile.form.content.sections.flatMap((s) => s.fields);
  const qualification = fields.find((f) => f.key === "qualification");
  const chosen = qualification?.options?.find((o) => o.key === profile.answers.qualification);
  const started: AnswerValue | undefined = profile.answers.start_date;
  // The question is in the section Care of this sheet; it is also said here so nobody has to open it (Irene, 19/12/2026).
  return [
    profile.answers.relief_only === "yes" ? "Relief educator" : null,
    chosen?.label,
    typeof started === "string" && started ? `started ${formatDate(started, dates.dateFormat, dates.timeZone)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The line of "Responsible for": all of them, or which ones she does not receive. */
function dutiesText(off: string[]): string {
  const no = DUTIES.filter((d) => off.includes(d.key)).map((d) => d.label);
  return no.length === 0 ? "All kinds of work" : `Not: ${no.join(", ")}`;
}

/** The line of "Her team": who works with her, by kind. */
function teamText(team: TeamRecords): string {
  const names = (kind: LinkKind) => team.links.withHer.filter((l) => l.kind === kind).map((l) => l.memberName);
  const part = (kind: LinkKind, none: string) => names(kind).join(", ") || none;
  const coordinators = part("coordinator", "No coordinator yet");
  if (!team.isEducator) return coordinators;
  return [coordinators, part("assistant", "no assistant"), part("relief", "no relief")].join(" · ");
}

const activeOf = (list: ListView) => list.items.filter((i) => !i.archived);
const waitingOf = (list: ListView) => activeOf(list).filter((i) => i.approval?.status === "waiting").length;

/**
 * How many dates of the active vehicles and car seats have expired, and how many of the car seats expire soon
 * (docs/base-transport.md, point 6; Irene, 23/12/2026: a car seat that is due warns everywhere).
 */
function dueOf(t: { vehicles: ListView; seats: ListView }, today: string): { expired: number; soon: number } {
  const states = (l: ListView) => {
    const dates = l.form.content.sections.flatMap((s) => s.fields).filter((f) => f.type === "date" && f.expires);
    return activeOf(l).flatMap((i) =>
      dates.flatMap((f) => {
        const at = expiryOf(f, i.answers[f.key]);
        return at === null ? [] : [expiryState(at, today).state];
      }),
    );
  };
  const seats = states(t.seats);
  return {
    expired: [...states(t.vehicles), ...seats].filter((s) => s === "expired").length,
    soon: seats.filter((s) => s === "soon").length,
  };
}

/**
 * "Her home" among her buttons (Irene, 04/12/2026: the masters of the educator are seen from her file, not from the menu
 * of the admin and the coordinator). The number: how many there are; in colour, how many ask for something. A relief
 * educator has no home of her own; an assistant only has her Digital Devices (Irene, 05/12/2026: "no, en su lista").
 */
function homeButtons(id: string, team: TeamRecords): HomeButton[] {
  const base = `/master-data/the-team/${id}`;
  const buttons: HomeButton[] = [];
  const listed = (key: string, label: string, icon: HomeButton["icon"], page: string, list: ListView | null) => {
    if (!list) return;
    const waiting = waitingOf(list);
    buttons.push({ key, label, icon, href: `${base}/${page}`, count: waiting || activeOf(list).length, tone: waiting ? "warn" : undefined });
  };
  if (team.home) buttons.push({ key: "home", label: "Home", icon: "home", href: `${base}/home` });
  listed("animals", "Animals", "paw", "animals", team.animals);
  listed("other-adults", "Other Adults", "user-plus", "other-adults", team.adults);
  if (team.transport) {
    const due = dueOf(team.transport, team.dates.today);
    const total = activeOf(team.transport.vehicles).length + activeOf(team.transport.seats).length;
    const tone = due.expired ? "bad" : due.soon ? "warn" : undefined;
    buttons.push({ key: "transport", label: "Transport", icon: "car", href: `${base}/transport`, count: due.expired || due.soon || total, tone });
  }
  listed("digital-devices", "Digital Devices", "smartphone", "digital-devices", team.devices);
  return buttons;
}

/** What asks for something, above the sections, so nobody has to open them to find out. */
async function noticesOf(personId: string, me: CurrentUser, team: TeamRecords): Promise<FileNotice[]> {
  const notices: FileNotice[] = [];
  const documents = await readPersonDocuments(personId, me);
  if (documents) {
    const expired = documents.items.filter((i) => !i.standing.waiting && i.standing.state === "expired");
    const toCheck = documents.items.filter((i) => i.standing.waiting);
    const names = (list: typeof expired) => list.map((i) => i.rule.name).join(", ");
    if (expired.length) {
      notices.push({ tone: "bad", text: `${expired.length === 1 ? "1 document" : `${expired.length} documents`} expired: ${names(expired)}`, inTodo: true });
    }
    if (toCheck.length && !documents.forMe) {
      notices.push({ tone: "warn", text: `${toCheck.length === 1 ? "1 document" : `${toCheck.length} documents`} to check: ${names(toCheck)}` });
    }
  }
  const base = `/master-data/the-team/${personId}`;
  if (team.transport) {
    const { expired, soon } = dueOf(team.transport, team.dates.today);
    const link = { href: `${base}/transport`, link: "Transport", inTodo: true };
    if (expired) {
      notices.push({ tone: "bad", text: `Transport: ${expired === 1 ? "1 date has" : `${expired} dates have`} expired`, ...link });
    }
    if (soon) {
      notices.push({ tone: "warn", text: `Transport: ${soon === 1 ? "1 car seat expires" : `${soon} car seats expire`} soon`, ...link });
    }
  }
  const waiting = [
    { list: team.adults, label: "Other Adults", page: "other-adults" },
    { list: team.devices, label: "Digital Devices", page: "digital-devices" },
    { list: team.animals, label: "Animals", page: "animals" },
  ];
  for (const w of waiting) {
    const n = w.list ? waitingOf(w.list) : 0;
    if (n) notices.push({ tone: "warn", text: `${w.label}: ${n} waiting for approval`, href: `${base}/${w.page}`, link: w.label });
  }
  if (team.home && !team.home.exists) {
    notices.push({ tone: "warn", text: "Home Registration Form not filled in yet", href: `${base}/home`, link: "Home" });
  }
  return notices;
}

/** Only on Platform -> Users: exceptions, what they can open today and the history of authorizations. */
async function PlatformAuthorizations({
  id,
  scope,
  status,
  readOnly,
  timeZone,
}: {
  id: string;
  scope: "service" | "platform";
  status: UserStatus;
  readOnly: boolean;
  timeZone: string;
}) {
  const supabase = await createClient();
  const [exceptions, effective, catalogue] = await Promise.all([
    supabase
      .from("user_authorization_exceptions")
      .select("id, authorization_code, effect, valid_from, valid_to, reason")
      .eq("user_id", id)
      .order("authorization_code"),
    supabase.rpc("authorizations_of_user", { p_user_id: id }),
    readCatalogue(),
  ]);
  const scopeCatalogue = catalogue.filter((c) => c.scope === scope);
  const effectiveCodes = new Set(
    Array.isArray(effective.data) ? effective.data.filter((c): c is string => typeof c === "string") : [],
  );
  const effectiveGroups = groupCodes(scopeCatalogue.filter((c) => effectiveCodes.has(c.code)));
  const exceptionRows: ExceptionRow[] = (exceptions.data ?? []).map((e) => ({
    id: e.id,
    code: e.authorization_code,
    effect: e.effect,
    validFrom: e.valid_from,
    validTo: e.valid_to,
    reason: e.reason,
  }));

  return (
    <>
      <SectionLabel label="Exceptions" note="One code given or taken away, only for this person" className="mt-7" />
      <PersonExceptions userId={id} rows={exceptionRows} groups={groupCodes(scopeCatalogue)} readOnly={readOnly} />

      <SectionLabel label="What they can open today" note={`${effectiveCodes.size} codes`} className="mt-7" />
      <Panel>
        {effective.error && <p className="text-sm text-nq-bad">Could not work it out: {effective.error.message}</p>}
        {!effective.error && effectiveCodes.size === 0 && (
          <p className="text-sm text-nq-ink3">
            Nothing{status !== "active" ? ` (the person is ${STATUS[status].label.toLowerCase()})` : ""}.
          </p>
        )}
        <div className="space-y-3">
          {effectiveGroups.map((g) => (
            <div key={g.key}>
              <p className="mb-1.5 text-xs text-nq-ink3">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.codes.map((c) => (
                  <span key={c.code} title={c.code}>
                    <Pill tone="accent">{c.label}</Pill>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <ChangeHistory userId={id} timeZone={timeZone} />
    </>
  );
}
