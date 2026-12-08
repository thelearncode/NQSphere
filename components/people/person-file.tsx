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
import { ResendButton } from "@/components/people/resend-button";
import { PersonDetails, PersonStatus } from "@/components/people/person-details";
import { PersonExceptions, type ExceptionRow } from "@/components/people/person-exceptions";
import Link from "next/link";
import { Car, ChevronRight, House, PawPrint, Smartphone, UserPlus, type LucideIcon } from "lucide-react";
import { readList, readRecord, type ListView, type RecordView } from "@/lib/forms/records";
import { expiryOf, expiryState } from "@/lib/forms/dates";
import { FormSheet } from "@/components/forms/form-sheet";
import { printInputOf, printInputsOfList, printListOf, sheetProps } from "@/components/forms/record-sheet";
import { PrintChoice, type PrintOption } from "@/components/forms/print-choice";
import { TeamLinks } from "@/components/team/her-team";
import { PersonDocumentsSection } from "@/components/documents/person-section";
import { AiCreditSection } from "@/components/ai-credit/ai-credit-section";
import { readAiCredit } from "@/lib/ai-credit/read";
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

  return (
    <>
      <BackLink href={BACK[mode].href} label={BACK[mode].label} />
      <div className="mb-[26px] flex items-center gap-4 pr-28">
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
          </p>
          <p className="mt-0.5 text-xs text-nq-ink3">
            Created {formatDateTime(p.created_at, format, timeZone)} ·{" "}
            {lastLogin ? `Last login ${formatDateTime(lastLogin, format, timeZone)}` : "Never logged in"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {team && <PrintChoice options={team.prints} documentTitle={p.full_name} />}
          {canManage && p.status === "invited" && <ResendButton userId={p.id} />}
        </div>
      </div>

      <PersonDetails
        userId={p.id}
        initial={{ fullName: p.full_name, phone: p.phone ?? "", serviceId: p.service_id }}
        services={services ? (services.data ?? []).map((s) => ({ value: s.id, label: s.name })) : null}
        readOnly={!canManage}
        roles={{ options: roleOptions, current: roleCodes, readOnly: !canRoles || isMe, note: rolesNote }}
      />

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

      {canManage && !isMe && (
        <>
          <SectionLabel label="Status" className="mt-7" />
          <PersonStatus userId={p.id} status={p.status} />
        </>
      )}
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
  dates: { dateFormat: DateFormat; timeZone: string; today: string };
};

/**
 * "Her records" of an educator, in this order (Irene, 04/12/2026: the masters of the educator are seen from her file,
 * not from the menu of the admin and the coordinator). Each one opens when its master is built; until then it shows,
 * without a link, so the file already has its place. homeOnly: not for a relief educator (no home of her own).
 */
const HER_RECORDS: { key: string; label: string; describes: string; icon: LucideIcon; homeOnly: boolean }[] = [
  { key: "home", label: "Home Registration Form", describes: "The address, the emergency things and the floor plan.", icon: House, homeOnly: true },
  { key: "animals", label: "Animals", describes: "The animals at the home.", icon: PawPrint, homeOnly: true },
  { key: "transport", label: "Transport", describes: "Vehicles and car seats used to take children.", icon: Car, homeOnly: false },
  { key: "other_adults", label: "Other Adults", describes: "Adults who live at or visit the home.", icon: UserPlus, homeOnly: true },
  { key: "digital_devices", label: "Digital Devices", describes: "Devices for photos and videos of the children.", icon: Smartphone, homeOnly: false },
];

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
  const [profile, links, options] = await Promise.all([
    readRecord("team_member", id, me),
    linksOf(id),
    canManage && me.service ? peopleForLinks(me.service.id) : null,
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
        <p className="mt-7 rounded-lg bg-nq-page px-3.5 py-2.5 text-sm text-nq-ink2">
          You don&apos;t work with this person, so their details and records are not shown.
        </p>
      )}
      {team.profile && (
        <>
          <SectionLabel label="Professional details" className="mt-7" />
          {/* Printed from "Print / Download PDF" at the top, choosing "Professional details" (Irene, 05/12/2026). */}
          <FormSheet {...sheetProps("team_member", id, team.profile, me, ["Team member", name])} noPrint />
        </>
      )}
      {(team.isEducator || team.isAssistant) && (
        <>
          <SectionLabel label="Her team" note={team.isEducator ? "Who works with her" : "Her coordinators"} className="mt-7" />
          <TeamLinks
            side="educator"
            personId={id}
            kinds={team.isEducator ? ["coordinator", "assistant", "relief"] : ["coordinator"]}
            links={team.links.withHer}
            options={team.options ?? none}
            canManage={team.canManage}
            dates={team.dates}
          />
        </>
      )}
      {team.memberKinds.length > 0 && (
        <>
          <SectionLabel
            label="Works with"
            note={team.memberKinds.includes("coordinator") ? "Her educators and assistants" : "Her educators"}
            className="mt-7"
          />
          <TeamLinks
            side="member"
            personId={id}
            kinds={team.memberKinds}
            links={team.links.sheWorksWith}
            options={{ coordinator: coordinated, assistant: educators, relief: educators }}
            canManage={team.canManage}
            dates={team.dates}
          />
        </>
      )}
      {(team.isEducator || team.isAssistant) && team.visible && (
        <>
          <SectionLabel label="Her records" className="mt-7" />
          <Panel className="divide-y divide-nq-line px-0 py-0">
            {/* An assistant has only her Digital Devices (Irene, 05/12/2026: "no, en su lista"). */}
            {HER_RECORDS.filter((r) =>
              team.isEducator ? !(r.homeOnly && team.relief) : r.key === "digital_devices",
            ).map((r) => {
              const Icon = r.icon;
              const href =
                r.key === "home" && team.home
                  ? `/master-data/the-team/${id}/home`
                  : r.key === "animals" && team.animals
                    ? `/master-data/the-team/${id}/animals`
                    : r.key === "digital_devices" && team.devices
                      ? `/master-data/the-team/${id}/digital-devices`
                      : r.key === "other_adults" && team.adults
                        ? `/master-data/the-team/${id}/other-adults`
                        : r.key === "transport" && team.transport
                          ? `/master-data/the-team/${id}/transport`
                          : null;
              const inner = (
                <>
                  <Icon className="size-5 shrink-0 text-nq-ink3" strokeWidth={1.75} />
                  <span className="flex-1">
                    <span className="font-medium">{r.label}</span>
                    <span className="block text-[13px] text-nq-ink3">
                      {r.key === "home" && team.home && !team.home.exists
                        ? "Not filled in yet."
                        : r.key === "animals" && team.animals
                          ? countText(team.animals)
                          : r.key === "digital_devices" && team.devices
                            ? countText(team.devices, waitingOf(team.devices))
                            : r.key === "other_adults" && team.adults
                              ? countText(team.adults, waitingOf(team.adults))
                              : r.key === "transport" && team.transport
                                ? transportText(team.transport, team.dates.today)
                                : r.describes}
                    </span>
                  </span>
                </>
              );
              return href ? (
                <Link
                  key={r.key}
                  href={href}
                  className="flex items-center gap-3 px-5 py-3.5 first:rounded-t-[14px] last:rounded-b-[14px] hover:bg-nq-page"
                >
                  {inner}
                  <ChevronRight className="size-4 text-nq-ink3" strokeWidth={1.75} />
                </Link>
              ) : (
                <div key={r.key} className="flex items-center gap-3 px-5 py-3.5 opacity-70">
                  {inner}
                  <Pill>Not built yet</Pill>
                </div>
              );
            })}
          </Panel>
          {team.relief && (
            <p className="mt-2 text-xs text-nq-ink3">Relief educator: no home of her own, so no Home, Animals or Other Adults.</p>
          )}
        </>
      )}
      {/* Documents thread (05/12/2026): only for herself and who can check her documents. */}
      <PersonDocumentsSection personId={id} me={me} />
    </>
  );
}

/** "3 animals · 1 archived" (Her records); with approval, "· 1 waiting for approval". */
function countText(list: ListView, waiting = 0): string {
  const archived = list.items.filter((i) => i.archived).length;
  const active = list.items.length - archived;
  const [one, many] = list.shape.noun;
  const main = active === 0 ? `No ${many} yet` : `${active} ${active === 1 ? one : many}`;
  return [main, waiting ? `${waiting} waiting for approval` : "", archived ? `${archived} archived` : ""]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Transport in "Her records": "2 vehicles · 4 car seats", and a red "1 expired" when a date of an active one has
 * expired (docs/base-transport.md, point 6).
 */
function transportText(t: { vehicles: ListView; seats: ListView }, today: string): React.ReactNode {
  const count = (l: ListView) => {
    const n = l.items.filter((i) => !i.archived).length;
    return `${n} ${n === 1 ? l.shape.noun[0] : l.shape.noun[1]}`;
  };
  const expired = [t.vehicles, t.seats].reduce((sum, l) => {
    const dates = l.form.content.sections.flatMap((s) => s.fields).filter((f) => f.type === "date" && f.expires);
    return (
      sum +
      l.items
        .filter((i) => !i.archived)
        .reduce((n, i) => {
          return n + dates.filter((f) => {
            const at = expiryOf(f, i.answers[f.key]);
            return at !== null && expiryState(at, today).state === "expired";
          }).length;
        }, 0)
    );
  }, 0);
  return (
    <>
      {count(t.vehicles)} · {count(t.seats)}
      {expired > 0 && (
        <span className="ml-2 inline-block rounded-full bg-nq-badbg px-2 py-0.5 text-xs font-medium text-nq-bad">
          {expired} expired
        </span>
      )}
    </>
  );
}

const waitingOf = (list: ListView) => list.items.filter((i) => !i.archived && i.approval?.status === "waiting").length;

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
